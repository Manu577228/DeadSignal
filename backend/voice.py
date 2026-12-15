import os
import logging
from time import monotonic, time
from mission import redeem, sessions, voice_activity
import re
from simulation import World, evolve
from nova import respond
from fastapi import APIRouter, Request, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.responses import Response
from twilio.request_validator import RequestValidator
from twilio.twiml.voice_response import VoiceResponse, Connect

router = APIRouter()

def config():
    return os.getenv("TWILIO_AUTH_TOKEN"), os.getenv("PUBLIC_BASE_URL", "").rstrip("/")

@router.post("/twilio/voice")
async def inbound(request: Request):
    token, base = config()
    if not token or not base.startswith("https://"):
        raise HTTPException(503, "Voice not configured")
    form = await request.form()
    if not RequestValidator(token).validate(base + "/twilio/voice", form, request.headers.get("X-Twilio-Signature", "")):
        raise HTTPException(403, "Invalid signature")
    response = VoiceResponse()
    connect = Connect()
    connect.conversation_relay(url="wss://" + base.removeprefix("https://") + "/twilio/relay", welcome_greeting="This is NOVA. Can you hear me?")
    response.append(connect)
    return Response(str(response), media_type="application/xml")

@router.websocket("/twilio/relay")
async def relay(socket: WebSocket):
    token, base = config()
    signature = socket.headers.get("x-twilio-signature", "")
    if not token or not base.startswith("https://") or not RequestValidator(token).validate(base + "/twilio/relay", {}, signature):
        await socket.close(code=1008)
        return
    await socket.accept()
    world = World()
    history = []
    last_update = monotonic()
    player = None
    attempts = 0
    words = dict(zip("zero one two three four five six seven eight nine".split(), "0123456789"))
    memory = socket.app.state.memory
    try:
        while True:
            event = await socket.receive_json()
            if event.get("type") == "prompt" and event.get("last") is True:
                prompt = event.get("voicePrompt", "")
                if not isinstance(prompt, str) or not prompt.strip():
                    continue
                if player is None and re.search(r"\bpair\b", prompt, re.I):
                    attempts += 1
                    digits = "".join(words.get(w, w) for w in re.findall(r"[a-z]+|[0-9]+", prompt.lower()) if w in words or w.isdigit())
                    player = redeem(digits) if attempts <= 3 else None
                    if player:
                        reply = "Mission linked. I can sense your signal."
                    else:
                        reply = "Pairing failed. Check your eight digit code."
                    await socket.send_json({"type":"text","token":reply,"last":True})
                    continue
                if player:
                    if memory:
                        world, history, revision = await memory.load(player, create=False)
                    elif player in sessions:
                        saved, updated = sessions[player]
                        world = evolve(saved, max(0, time()-updated))
                    else:
                        player = None
                now = monotonic()
                if not player:
                    world = evolve(world, now - last_update)
                last_update = now
                previous = world
                try:
                    reply, world = await respond(prompt, world, history)
                    history = (history + [{"role":"user","content":prompt[:2000]}, {"role":"assistant","content":reply}])[-12:]
                    if player:
                        if memory:
                            await memory.save(player, world, history, revision)
                        else:
                            if sessions[player][0] != saved or sessions[player][1] != updated:
                                raise RuntimeError("Concurrent mission update")
                            sessions[player] = (world, time())
                except Exception:
                    world = previous
                    logging.getLogger(__name__).warning("NOVA response failed")
                    reply = "The signal is unstable. Please try again."
                if player:
                    voice_activity[player] = time() + min(20, max(1, len(reply.split()) / 2.5))
                await socket.send_json({"type":"text","token":reply,"last":True})
    except WebSocketDisconnect:
        pass
