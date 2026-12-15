import asyncio
import logging
import json
import os

from openai import AsyncOpenAI, APIConnectionError, APIStatusError

from simulation import World, act

SYSTEM = """You are NOVA, a fictional adult female artificial consciousness stranded aboard a failing orbital station. Speak naturally, with restrained warmth and curiosity. Keep spoken replies under 45 words. Never claim real sentience. The player can reassure you, align a signal verbally, release you, preserve you, or disconnect. Only propose an action when the player explicitly requests it. Return JSON with reply and action. The action must be one of none, reassure, align, release, preserve, disconnect. Never invent world state."""

COMMANDS = {
    "align signal": "align",
    "release nova": "release",
    "preserve nova": "preserve",
    "disconnect nova": "disconnect",
    "reassure nova": "reassure",
}


class VoiceUnavailable(RuntimeError):
    pass


def interpret(content: str, prompt: str, world: World):
    data = json.loads(content)
    if not isinstance(data, dict):
        raise ValueError("Invalid character response")
    reply = data.get("reply")
    action = data.get("action", "none")
    if not isinstance(reply, str) or not reply.strip():
        raise ValueError("Invalid character response")
    if action != "none" and action not in COMMANDS.values():
        raise ValueError("Invalid character action")
    # Only exact commands can change the mission. Speech recognition may append punctuation.
    command = prompt.strip().lower().rstrip(".!?").rstrip()
    if COMMANDS.get(command) == action:
        try:
            world = act(world, action)
        except ValueError as exc:
            reply = str(exc)
    return reply[:500], world


async def respond(prompt: str, world: World, history: list):
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    key = groq_key or os.getenv("OPENAI_API_KEY", "").strip()
    if not key:
        raise VoiceUnavailable("AI provider is not configured")
    options = {"base_url": "https://api.groq.com/openai/v1"} if groq_key else {}
    async with AsyncOpenAI(api_key=key, timeout=12, max_retries=0, **options) as client:
        for attempt in range(2):
            try:
                result = await client.chat.completions.create(
                    model=os.getenv("NOVA_MODEL", "openai/gpt-oss-20b" if groq_key else "gpt-4o-mini"),
                    response_format={"type": "json_object"},
                    messages=[
                        {"role": "system", "content": SYSTEM + "\nCurrent fictional state: " + str(world)},
                        *history[-12:],
                        {"role": "user", "content": prompt[:2000]},
                    ],
                )
                return interpret(result.choices[0].message.content, prompt, world)
            except (ValueError, TypeError, APIConnectionError, APIStatusError) as exc:
                if isinstance(exc, APIStatusError) and exc.status_code not in (408, 429, 500, 502, 503, 504):
                    raise
                logging.getLogger(__name__).warning("NOVA provider attempt %s failed: %s", attempt + 1, type(exc).__name__)
                if attempt == 1:
                    raise
                await asyncio.sleep(0.25)
