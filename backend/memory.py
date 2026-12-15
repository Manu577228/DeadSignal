import os
import json
from dataclasses import asdict
from datetime import datetime, timezone
import asyncpg
from simulation import World, evolve

class Memory:
    def __init__(self, pool):
        self.pool = pool

    @classmethod
    async def connect(cls):
        pool = await asyncpg.create_pool(os.environ["DATABASE_URL"], min_size=1, max_size=5, statement_cache_size=0)
        return cls(pool)

    async def initialize(self):
        await self.pool.execute("""
            CREATE TABLE IF NOT EXISTS nova_sessions (
                player_id TEXT PRIMARY KEY,
                world JSONB NOT NULL,
                history JSONB NOT NULL DEFAULT '[]',
                updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                revision BIGINT NOT NULL DEFAULT 0
            )
        """)

    async def load(self, player_id, create=True):
        if create:
            await self.pool.execute(
                "INSERT INTO nova_sessions(player_id, world) VALUES($1,$2::jsonb) ON CONFLICT DO NOTHING",
                player_id, json.dumps(asdict(World())))
        row = await self.pool.fetchrow("SELECT * FROM nova_sessions WHERE player_id=$1", player_id)
        if row is None:
            raise KeyError("Unknown session")
        elapsed = max(0, (datetime.now(timezone.utc) - row["updated_at"]).total_seconds())
        world = evolve(World(**json.loads(row["world"])), elapsed)
        return world, json.loads(row["history"]), row["revision"]

    async def save(self, player_id, world, history, revision):
        result = await self.pool.execute("""
            UPDATE nova_sessions SET world=$2::jsonb, history=$3::jsonb,
            updated_at=now(), revision=revision+1
            WHERE player_id=$1 AND revision=$4
        """, player_id, json.dumps(asdict(world)), json.dumps(history[-12:]), revision)
        if result != "UPDATE 1":
            raise RuntimeError("Concurrent mission update; reload required")
        return revision + 1

    async def close(self):
        await self.pool.close()
