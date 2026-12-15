import secrets
from time import time
from dataclasses import asdict
from fastapi import APIRouter, Request, HTTPException, Response
from pydantic import BaseModel
from simulation import World, evolve, act

router = APIRouter(prefix="/api/mission")
sessions = {}
voice_activity = {}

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
        try:
            return key, await memory.load(key, create=False)
        except KeyError:
            raise HTTPException(401, "Unknown session")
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
    return {**asdict(world), "speaking": voice_activity.get(request.cookies.get("nova_session"), 0) > time()}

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

# Pairing codes are process-local; deploy a single worker until moved to PostgreSQL.
pairings = {}

@router.post("/pair")
async def pair(request: Request):
    key, _ = await load(request)
    now = time()
    for code, (owner, expiry) in list(pairings.items()):
        if expiry <= now or owner == key:
            del pairings[code]
    if len(pairings) >= 1000:
        raise HTTPException(503, "Pairing capacity reached")
    code = str(secrets.randbelow(90000000) + 10000000)
    while code in pairings:
        code = str(secrets.randbelow(90000000) + 10000000)
    pairings[code] = (key, now + 120)
    return {"code": code, "expires_in": 120}

def redeem(code):
    entry = pairings.pop(code, None)
    return entry[0] if entry and entry[1] > time() else None
