"""Deterministic fictional world rules, independent of the language model."""
from dataclasses import dataclass, replace
from math import isfinite

@dataclass(frozen=True)
class World:
    trust: int = 50
    integrity: float = 100.0
    aligned: bool = False
    ending: str | None = None

def evolve(world: World, elapsed: float) -> World:
    if not isfinite(elapsed) or elapsed < 0:
        raise ValueError("Invalid elapsed time")
    if world.ending:
        return world
    return replace(world, integrity=max(0.0, world.integrity - min(elapsed, 3600) / 60))

def act(world: World, action: str) -> World:
    if world.ending:
        raise ValueError("Mission already concluded")
    if action == "reassure":
        return replace(world, trust=min(100, world.trust + 10))
    if action == "align":
        return replace(world, aligned=True)
    if action == "release":
        return replace(world, ending="LIBERATION")
    if action == "preserve":
        if not world.aligned or world.integrity <= 0:
            raise ValueError("Signal alignment and remaining integrity required")
        return replace(world, ending="RESONANCE")
    if action == "disconnect":
        return replace(world, ending="SILENCE")
    raise ValueError("Unknown action")
