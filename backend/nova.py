import os
import json
from openai import AsyncOpenAI
from simulation import World, act

SYSTEM = """You are NOVA, a fictional adult female artificial consciousness stranded aboard a failing orbital station. Speak naturally, with restrained warmth and curiosity. Keep spoken replies under 45 words. Never claim real sentience. The player can reassure you, align a signal verbally, release you, preserve you, or disconnect. Only propose an action when the player explicitly requests it; otherwise use none. Return JSON with reply and action. Never invent world state."""

async def respond(prompt: str, world: World, history: list):
    client = AsyncOpenAI(api_key=os.environ["OPENAI_API_KEY"], timeout=12, max_retries=0)
    result = await client.chat.completions.create(
        model=os.getenv("NOVA_MODEL", "gpt-4o-mini"),
        response_format={"type":"json_object"},
        messages=[{"role":"system","content":SYSTEM + "\nCurrent fictional state: " + str(world)}, *history[-12:], {"role":"user","content":prompt[:2000]}],
    )
    data = json.loads(result.choices[0].message.content)
    reply = data.get("reply")
    action = data.get("action", "none")
    if not isinstance(reply, str) or not reply.strip():
        raise ValueError("Invalid character response")
    # Narrative mutations require a separate explicit command, not model output.
    commands = {"align signal":"align","release nova":"release","preserve nova":"preserve","disconnect nova":"disconnect","reassure nova":"reassure"}
    if commands.get(prompt.strip().lower()) == action and action != "none":
        try:
            world = act(world, action)
        except ValueError as exc:
            reply = str(exc)
    return reply[:500], world
