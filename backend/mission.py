import secrets
from time import time
from dataclasses import asdict
from fastapi import APIRouter, Request, HTTPException, Response
from pydantic import BaseModel
from simulation import World, evolve, act

router = APIRouter(prefix="/api/mission")
sessions = {}

class Action(BaseModel):
    action: str
    angle: float = 0

async def load(request):
    key = request.cookies.get("nova_session")
    if not key or len(key) != 43:
        raise HTTPException(401, "Start a mission first")
    memory = request.app.state.memory
    if memory:
        # Only server-issued, unguessable bearer cookies identify guest missions.
        return key, await memory.load(key)
    if key not in sessions:
        raise HTTPException(401, "Session expired")
    world, updated = sessions[key]
    return key, (evolve(world, max(0, time()-updated)), [], 0)

@router.post("/start")
async def start(request: Request, response: Response):
    key = secrets.token_urlsafe(32)
    memory = request.app.state.memory
    if memory:
        await memory.load(key)
    else:
        if len(sessions) >= 1000:
            raise HTTPException(503, "Guest capacity reached")
        sessions[key] = (World(), time())
    response.set_cookie("nova_session", key, httponly=True, samesite="strict",
                        secure=request.url.scheme == "https", max_age=86400*7)
    return asdict(World())

@router.get("")
async def state(request: Request):
    _, (world, _, _) = await load(request)
    return asdict(world)

@router.post("/action")
async def action(request: Request, body: Action):
    key, (world, history, revision) = await load(request)
    if body.action == "align" and not 172 <= body.angle <= 188:
        raise HTTPException(400, "Frequency not aligned")
    try:
        world = act(world, body.action)
    except ValueError as exc:
        raise HTTPException(409, str(exc))
    memory = request.app.state.memory
    if memory:
        try:
            await memory.save(key, world, history, revision)
        except RuntimeError:
            raise HTTPException(409, "Concurrent update; retry")
    else:
        sessions[key] = (world, time())
    return asdict(world)
