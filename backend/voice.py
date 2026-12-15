import logging
import os
import re
from time import monotonic, time

import anyio
from fastapi import APIRouter, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import Response
from twilio.request_validator import RequestValidator
from twilio.twiml.voice_response import Connect, VoiceResponse

from mission import VoiceLink, links, redeem, save
from nova import VoiceRateLimited, VoiceUnavailable, respond
from simulation import World, evolve

router = APIRouter()
log = logging.getLogger(__name__)
DIGITS = dict(zip("zero one two three four five six seven eight nine".split(), "0123456789"))


def config():
    return os.getenv("TWILIO_AUTH_TOKEN"), os.getenv("PUBLIC_BASE_URL", "").rstrip("/")


@router.post("/twilio/voice")
async def inbound(request: Request):
    token, base = config()
    if not token or not base.startswith("https://"):
        raise HTTPException(503, "Voice not configured")
    form = await request.form()
    signature = request.headers.get("X-Twilio-Signature", "")
    if not RequestValidator(token).validate(base + "/twilio/voice", form, signature):
        raise HTTPException(403, "Invalid signature")
    response = VoiceResponse()
    connect = Connect()
    connect.conversation_relay(
        url="wss://" + base.removeprefix("https://") + "/twilio/relay",
        welcome_greeting="This is NOVA. Can you hear me?",
        tts_provider="ElevenLabs",
        voice=os.getenv("NOVA_PHONE_VOICE", "21m00Tcm4TlvDq8ikWAM-v4"),
    )
    response.append(connect)
    return Response(str(response), media_type="application/xml")


def pairing_digits(prompt):
    return "".join(
        DIGITS.get(word, word)
        for word in re.findall(r"[a-z]+|[0-9]+", prompt.lower())
        if word in DIGITS or word.isdigit()
    )


async def send(socket, reply, link=None):
    await socket.send_json({"type": "text", "token": reply, "last": True})
    if link:
        link.speaking_until = time() + min(20, max(1, len(reply.split()) / 2.5))


async def receive_prompts(socket, prompts, link):
    # Keep reading while the model is busy so disconnects cancel outstanding work.
    while True:
        try:
            event = await socket.receive_json()
        except (ValueError, KeyError):
            return 1003
        if not isinstance(event, dict):
            return 1003
        if event.get("type") == "setup":
            log.info("NOVA relay setup received")
        if event.get("type") == "error":
            code = event.get("code")
            log.warning("NOVA relay provider error (code=%s)", code if isinstance(code, int) else "unknown")
        if event.get("type") == "interrupt":
            link.speaking_until = 0
        if event.get("type") != "prompt" or event.get("last") is not True:
            continue
        prompt = event.get("voicePrompt")
        if not isinstance(prompt, str) or not prompt.strip():
            continue
        if len(prompt) > 4000:
            return 1009
        try:
            prompts.send_nowait(prompt)
        except anyio.WouldBlock:
            log.warning("NOVA relay prompt queue full")
            return 1008


async def try_pair(memory, prompt, link):
    candidate = redeem(pairing_digits(prompt))
    if not candidate or candidate in links:
        return None
    # Reserve the link before awaiting a potentially remote read.
    links[candidate] = link
    try:
        world, _, _ = await memory.load(candidate, create=False)
        if not world.ending and links.get(candidate) is link:
            link.active = True
            return candidate
    except KeyError:
        pass
    except Exception:
        log.warning("NOVA pairing read failed")
    finally:
        if not link.active and links.get(candidate) is link:
            del links[candidate]
    return None


async def converse(socket, prompts, link):
    memory = socket.app.state.memory
    world, history = World(), []
    last_update = monotonic()
    player = None
    attempts = 0
    try:
        while True:
            prompt = await prompts.receive()
            if player and links.get(player) is not link:
                break
            if re.search(r"\bpair\b", prompt, re.I):
                if player:
                    await send(socket, "Your mission is already linked.", link)
                    continue
                attempts += 1
                if attempts > 3:
                    await send(socket, "Pairing limit reached. Call back to retry.")
                    continue
                player = await try_pair(memory, prompt, link)
                if player:
                    await send(socket, "Mission linked. I can sense your signal.", link)
                else:
                    await send(socket, "Pairing failed. Check your eight digit code.")
                continue

            try:
                if player:
                    try:
                        world, history, revision = await memory.load(player, create=False)
                    except KeyError:
                        break
                    if world.ending or links.get(player) is not link:
                        break
                else:
                    now = monotonic()
                    world = evolve(world, now - last_update)
                    last_update = now
                started = monotonic()
                reply, proposed = await respond(prompt, world, history)
                updated = (history + [
                    {"role": "user", "content": prompt[:2000]},
                    {"role": "assistant", "content": reply},
                ])[-12:]
                if player:
                    if links.get(player) is not link:
                        break
                    proposed = evolve(proposed, monotonic() - started)
                    await save(memory, player, proposed, updated, revision)
                # A failed or stale turn must not leak into the next model context.
                world, history = proposed, updated
            except VoiceRateLimited:
                reply = "My voice service is temporarily busy. Please wait before trying again."
            except VoiceUnavailable:
                reply = "My voice service is offline. Continue in your browser."
            except Exception as exc:
                log.warning("NOVA response failed: %s", type(exc).__name__)
                reply = "The signal is unstable. Please try again."
            await send(socket, reply, link if player else None)

        await send(socket, "This mission has ended. Reconnect to begin again.")
        return 1000
    finally:
        if player and links.get(player) is link:
            del links[player]


@router.websocket("/twilio/relay")
async def relay(socket: WebSocket):
    token, base = config()
    signature = socket.headers.get("x-twilio-signature", "")
    # Twilio may sign the WSS handshake URL rather than its HTTPS equivalent.
    # Its security guidance also documents a trailing-slash variant.
    urls = [base + "/twilio/relay", "wss://" + base.removeprefix("https://") + "/twilio/relay"]
    if not token or not base.startswith("https://") or not signature or not any(
        RequestValidator(token).validate(url + suffix, {}, signature)
        for url in urls for suffix in ("", "/")
    ):
        log.warning("NOVA relay signature validation failed (signature present: %s)", bool(signature))
        await socket.close(code=1008)
        return
    await socket.accept()
    log.info("NOVA relay connected")
    link = VoiceLink()
    incoming, outgoing = anyio.create_memory_object_stream(4)
    close_code = None
    with incoming, outgoing:
        async with anyio.create_task_group() as group:
            async def run(worker, channel):
                nonlocal close_code
                try:
                    close_code = await worker(socket, channel, link)
                except WebSocketDisconnect as exc:
                    log.info("NOVA relay peer disconnected (code=%s)", exc.code)
                finally:
                    group.cancel_scope.cancel()

            group.start_soon(run, receive_prompts, incoming)
            group.start_soon(run, converse, outgoing)
    if close_code is not None:
        log.info("NOVA relay server closing (code=%s)", close_code)
        await socket.close(code=close_code)
