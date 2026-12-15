import secrets
import os
import base64
import logging
import httpx
from dataclasses import asdict, dataclass
from time import time

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field
from nova import respond, VoiceRateLimited, VoiceUnavailable

from memory import SESSION_SECONDS, GuestMemory
from simulation import act

router = APIRouter(prefix="/api/mission")
PAIR_SECONDS = 120


@dataclass
class VoiceLink:
    # Estimate from reply length only. There is no audio stream in the browser.
    active: bool = False
    speaking_until: float = 0


# Pairings and live sockets are process-local even when Neon is configured.
pairings: dict[str, tuple[str, float]] = {}
links: dict[str, VoiceLink] = {}


class Action(BaseModel):
    action: str
    angle: float = 0


def revoke_codes(key):
    now = time()
    for code, (owner, expiry) in list(pairings.items()):
        if expiry <= now or owner == key:
            del pairings[code]


def unlink(key):
    revoke_codes(key)
    links.pop(key, None)


def snapshot(key, world):
    link = links.get(key) if not world.ending else None
    return {
        **asdict(world),
        "linked": link is not None and link.active,
        "speaking": link is not None and link.speaking_until > time(),
    }


async def load(request):
    key = request.cookies.get("nova_session")
    if not key or len(key) != 43:
        raise HTTPException(401, "Start a mission first")
    try:
        return key, await request.app.state.memory.load(key, create=False)
    except KeyError:
        unlink(key)
        raise HTTPException(401, "Session expired")


async def save(memory, key, world, history, revision):
    # Both HTTP actions and relay turns use the revision observed before any I/O.
    await memory.save(key, world, history, revision)
    if world.ending:
        unlink(key)


@router.post("/start")
async def start(request: Request, response: Response):
    key = secrets.token_urlsafe(32)
    previous = request.cookies.get("nova_session")
    memory = request.app.state.memory
    if isinstance(memory, GuestMemory):
        # A fresh mission replaces the guest holding this cookie, even at capacity.
        for expired in memory.prune(previous):
            unlink(expired)
        if memory.full:
            raise HTTPException(503, "Guest capacity reached")
    world, _, _ = await memory.load(key)
    if previous and not isinstance(memory, GuestMemory):
        unlink(previous)
    response.set_cookie(
        "nova_session", key, httponly=True, samesite="strict",
        secure=request.url.scheme == "https", max_age=SESSION_SECONDS,
    )
    return snapshot(key, world)


@router.get("")
async def state(request: Request, response: Response, restore: bool = False):
    response.headers["Cache-Control"] = "no-store"
    try:
        key, (world, _, _) = await load(request)
    except HTTPException as exc:
        if restore and exc.status_code == 401:
            return Response(status_code=204, headers={"Cache-Control": "no-store"})
        raise
    return snapshot(key, world)


@router.post("/action")
async def action(request: Request, body: Action):
    key, (world, history, revision) = await load(request)
    if body.action == "align" and not 172 <= body.angle <= 188:
        raise HTTPException(400, "Frequency not aligned")
    try:
        world = act(world, body.action)
    except ValueError as exc:
        raise HTTPException(409, str(exc))
    try:
        await save(request.app.state.memory, key, world, history, revision)
    except RuntimeError:
        raise HTTPException(409, "Concurrent update; retry")
    return snapshot(key, world)


@router.post("/pair")
async def pair(request: Request):
    key, (world, _, _) = await load(request)
    if world.ending:
        raise HTTPException(409, "Mission already concluded")
    if key in links:
        raise HTTPException(409, "Telephone already linked")
    revoke_codes(key)
    if len(pairings) >= 1000:
        raise HTTPException(503, "Pairing capacity reached")
    code = str(secrets.randbelow(90000000) + 10000000)
    while code in pairings:
        code = str(secrets.randbelow(90000000) + 10000000)
    pairings[code] = (key, time() + PAIR_SECONDS)
    return {"code": code, "expires_in": PAIR_SECONDS}


def redeem(code):
    # Consume before any await. A second socket cannot redeem this code.
    entry = pairings.pop(code, None)
    return entry[0] if entry and entry[1] > time() else None


class Dialogue(BaseModel):
    prompt: str = Field(min_length=1, max_length=2000)


@router.post("/dialogue")
async def dialogue(request: Request, body: Dialogue):
    key, (world, history, revision) = await load(request)
    if world.ending or key in links:
        raise HTTPException(409, "Mission ended or telephone linked")
    if not body.prompt.strip():
        raise HTTPException(400, "Enter a message")
    try:
        reply, proposed = await respond(body.prompt, world, history)
    except VoiceRateLimited:
        raise HTTPException(429, "Voice service busy. Wait before retrying.")
    except VoiceUnavailable:
        raise HTTPException(503, "Voice service offline")
    except Exception:
        raise HTTPException(502, "Signal unstable. Try again.")
    if key in links:
        raise HTTPException(409, "Telephone linked during conversation")
    updated = (history + [{"role": "user", "content": body.prompt},
                          {"role": "assistant", "content": reply}])[-12:]
    try:
        await save(request.app.state.memory, key, proposed, updated, revision)
    except RuntimeError:
        raise HTTPException(409, "Mission changed; retry")
    audio = await synthesize(reply)
    return {"reply": reply, "world": snapshot(key, proposed), "audio": audio}


async def synthesize(reply):
    key = os.getenv("GROQ_API_KEY", "").strip()
    if not key:
        return None
    # Orpheus accepts at most 200 characters. Keep the full reply in the UI.
    spoken = reply.strip()
    if len(spoken) > 193:
        spoken = spoken[:192].rsplit(" ", 1)[0].rstrip(",;:") + "."
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            result = await client.post(
                "https://api.groq.com/openai/v1/audio/speech",
                headers={"Authorization": "Bearer " + key},
                json={"model": "canopylabs/orpheus-v1-english",
                      "voice": os.getenv("NOVA_TTS_VOICE", "hannah"),
                      "input": "[warm] " + spoken, "response_format": "wav"},
            )
            result.raise_for_status()
            if result.content[:4] != b"RIFF":
                return None
            return base64.b64encode(result.content).decode("ascii")
    except Exception as exc:
        logging.getLogger(__name__).warning("NOVA speech fallback: %s", type(exc).__name__)
        return None
