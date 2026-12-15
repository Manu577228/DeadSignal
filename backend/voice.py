import os
import logging
from time import monotonic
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
    try:
        while True:
            event = await socket.receive_json()
            if event.get("type") == "prompt" and event.get("last") is True:
                prompt = event.get("voicePrompt", "")
                if not isinstance(prompt, str) or not prompt.strip():
                    continue
                now = monotonic()
                world = evolve(world, now - last_update)
                last_update = now
                try:
                    reply, world = await respond(prompt, world, history)
                    history = (history + [{"role":"user","content":prompt[:2000]}, {"role":"assistant","content":reply}])[-12:]
                except Exception:
                    logging.getLogger(__name__).warning("NOVA response failed")
                    reply = "The signal is unstable. Please try again."
                await socket.send_json({"type":"text","token":reply,"last":True})
    except WebSocketDisconnect:
        pass
