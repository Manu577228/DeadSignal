import json
import os
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from time import time

import asyncpg

from simulation import World, evolve

SESSION_SECONDS = 7 * 86400


@dataclass
class Guest:
    world: World
    updated: float
    history: list = field(default_factory=list)
    revision: int = 0


class GuestMemory:
    """Bounded, single-worker equivalent of the database revision protocol."""

    def __init__(self):
        self.sessions: dict[str, Guest] = {}

    @property
    def full(self):
        return len(self.sessions) >= 1000

    def prune(self, previous):
        cutoff = time() - SESSION_SECONDS
        for key, entry in list(self.sessions.items()):
            if key == previous or entry.updated <= cutoff:
                del self.sessions[key]
                yield key

    async def load(self, player_id, create=True):
        now = time()
        if create and player_id not in self.sessions:
            self.sessions[player_id] = Guest(World(), now)
        entry = self.sessions[player_id]
        if now - entry.updated >= SESSION_SECONDS:
            del self.sessions[player_id]
            raise KeyError("Session expired")
        world = evolve(entry.world, max(0, now - entry.updated))
        return world, entry.history, entry.revision

    async def save(self, player_id, world, history, revision):
        entry = self.sessions.get(player_id)
        now = time()
        if not entry or entry.revision != revision or now - entry.updated >= SESSION_SECONDS:
            raise RuntimeError("Concurrent mission update; reload required")
        self.sessions[player_id] = Guest(world, now, history[-12:], revision + 1)
        return revision + 1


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
        if elapsed >= SESSION_SECONDS:
            raise KeyError("Session expired")
        world = evolve(World(**json.loads(row["world"])), elapsed)
        return world, json.loads(row["history"]), row["revision"]

    async def save(self, player_id, world, history, revision):
        result = await self.pool.execute("""
            UPDATE nova_sessions SET world=$2::jsonb, history=$3::jsonb,
            updated_at=now(), revision=revision+1
            WHERE player_id=$1 AND revision=$4
              AND updated_at > now() - $5::double precision * interval '1 second'
        """, player_id, json.dumps(asdict(world)), json.dumps(history[-12:]), revision, SESSION_SECONDS)
        if result != "UPDATE 1":
            raise RuntimeError("Concurrent mission update; reload required")
        return revision + 1

    async def close(self):
        await self.pool.close()
