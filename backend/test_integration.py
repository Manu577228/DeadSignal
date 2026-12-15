"""Offline HTTP/relay tests. No account credentials or network connections."""
import json
import os
import secrets
import unittest
from threading import Event
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch

import anyio
from fastapi import WebSocketDisconnect
from fastapi.testclient import TestClient
from twilio.request_validator import RequestValidator

from main import app
from memory import Guest, Memory, SESSION_SECONDS
from mission import links, pairings, redeem
from nova import VoiceUnavailable, interpret, respond
from simulation import World, act

MISSION = "/api/mission"
BASE = "https://test.invalid"
RELAY = "/twilio/relay"


def prompt(socket, words):
    socket.send_json({"type": "prompt", "voicePrompt": words, "last": True})
    return socket.receive_json()["token"]


class MissionTests(unittest.TestCase):
    def setUp(self):
        token = secrets.token_hex(16)
        self.validator = RequestValidator(token)
        self.enterContext(patch.dict(os.environ, {
            "DATABASE_URL": "", "TWILIO_AUTH_TOKEN": token, "PUBLIC_BASE_URL": BASE,
            "OPENAI_API_KEY": "",
        }))
        self.addCleanup(pairings.clear)
        self.addCleanup(links.clear)
        self.client = self.enterContext(TestClient(app))
        self.memory = app.state.memory
        self.respond = self.enterContext(patch("voice.respond"))

    def start(self):
        response = self.client.post(MISSION + "/start")
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()["linked"])
        self.assertIn("httponly", response.headers["set-cookie"].lower())
        return response.cookies["nova_session"]

    def pair(self):
        data = self.client.post(MISSION + "/pair").json()
        self.assertEqual(data["expires_in"], 120)
        self.assertRegex(data["code"], r"^[0-9]{8}$")
        return data["code"]

    def socket(self):
        signature = self.validator.compute_signature(BASE + RELAY, {})
        return self.client.websocket_connect(RELAY, headers={"x-twilio-signature": signature})

    def test_restore_is_opt_in_and_unknown_cookies_never_create_sessions(self):
        self.assertEqual(self.client.get(MISSION).status_code, 401)
        self.assertEqual(self.client.get(MISSION + "?restore=true").status_code, 204)
        self.client.cookies.set("nova_session", "a" * 43)
        self.assertEqual(self.client.get(MISSION).status_code, 401)
        self.assertEqual(self.memory.sessions, {})

    def test_boundaries_and_terminal_state(self):
        self.start()
        url = MISSION + "/action"
        for degrees in [171, 189]:
            response = self.client.post(url, json={"action": "align", "angle": degrees})
            self.assertEqual(response.status_code, 400)
        response = self.client.post(url, json={"action": "align", "angle": 188})
        self.assertTrue(response.json()["aligned"])
        code = self.pair()
        response = self.client.post(url, json={"action": "preserve"})
        self.assertEqual(response.json()["ending"], "RESONANCE")
        self.assertIsNone(redeem(code))
        self.assertEqual(self.client.post(MISSION + "/pair").status_code, 409)
        self.assertEqual(self.client.post(url, json={"action": "release"}).status_code, 409)

    def test_session_expiry_and_capacity_reclamation(self):
        key = self.start()
        self.memory.sessions[key].updated -= SESSION_SECONDS
        self.assertEqual(self.client.get(MISSION).status_code, 401)
        self.memory.sessions.update({str(i): Guest(World(), 0) for i in range(1000)})
        self.start()
        self.assertEqual(len(self.memory.sessions), 1)

    def test_restart_retires_previous_session_and_pairing(self):
        previous = self.start()
        code = self.pair()
        self.start()
        self.assertNotIn(previous, self.memory.sessions)
        self.assertIsNone(redeem(code))

    def test_pairing_replacement_expiry_and_replay(self):
        key = self.start()
        with patch("mission.secrets.randbelow", side_effect=[1, 2, 3]):
            old = self.pair()
            new = self.pair()
            self.assertIsNone(redeem(old))
            self.assertEqual(redeem(new), key)
            self.assertIsNone(redeem(new))
            with patch("mission.time", return_value=100):
                expired = self.pair()
            with patch("mission.time", return_value=220):
                self.assertIsNone(redeem(expired))

    def test_signed_twiml_and_unauthenticated_websocket(self):
        path = "/twilio/voice"
        self.assertEqual(self.client.post(path).status_code, 403)
        data = {"CallSid": "offline"}
        signature = self.validator.compute_signature(BASE + path, data)
        response = self.client.post(path, data=data, headers={"X-Twilio-Signature": signature})
        self.assertEqual(response.status_code, 200)
        self.assertIn("wss://test.invalid/twilio/relay", response.text)
        with self.assertRaises(WebSocketDisconnect):
            with self.client.websocket_connect(RELAY):
                self.fail("unsigned socket accepted")

    def test_relay_tracks_spoken_pairing_and_cleans_up(self):
        self.start()
        with patch("mission.secrets.randbelow", return_value=2345678):
            self.assertEqual(self.pair(), "12345678")
        with self.socket() as socket:
            self.assertIn("linked", prompt(socket, "Pair one two three four 5 6 7 8"))
            state = self.client.get(MISSION).json()
            self.assertTrue(state["linked"])
            self.assertTrue(state["speaking"])
            self.assertEqual(self.client.post(MISSION + "/pair").status_code, 409)
        state = self.client.get(MISSION).json()
        self.assertFalse(state["linked"])
        self.assertFalse(state["speaking"])
        self.respond.assert_not_awaited()

    def test_malformed_relay_closes_and_drops_link(self):
        self.start()
        with self.socket() as socket:
            prompt(socket, "Pair " + self.pair())
            socket.send_text("{")
            self.assertEqual(socket.receive()["code"], 1003)
        self.assertFalse(self.client.get(MISSION).json()["linked"])

    def test_relay_disconnect_cancels_model_and_interrupt_clears_speech(self):
        key = self.start()
        started, cancelled = Event(), Event()

        async def delayed(*args):
            started.set()
            try:
                await anyio.sleep_forever()
            finally:
                cancelled.set()

        self.respond.side_effect = delayed
        with self.socket() as socket:
            prompt(socket, "Pair " + self.pair())
            socket.send_json({"type": "interrupt"})
            socket.send_json({"type": "prompt", "voicePrompt": "Hello", "last": True})
            self.assertTrue(started.wait(timeout=2))
            self.assertFalse(self.client.get(MISSION).json()["speaking"])
            socket.close()
            self.assertTrue(cancelled.wait(timeout=2))
        self.assertFalse(self.client.get(MISSION).json()["linked"])
        self.assertEqual(self.memory.sessions[key].revision, 0)

    def test_pairing_attempt_limit_and_session_restart(self):
        self.start()
        code = self.pair()
        with self.socket() as socket:
            for _ in range(3):
                self.assertIn("failed", prompt(socket, "Pair 00000000"))
            self.assertIn("limit", prompt(socket, "Pair " + code))
        with self.socket() as socket:
            self.assertIn("linked", prompt(socket, "Pair " + code))
            self.start()
            self.assertIn("ended", prompt(socket, "Release NOVA"))
            self.assertEqual(socket.receive()["code"], 1000)
        self.respond.assert_not_awaited()
        self.assertIsNone(self.client.get(MISSION).json()["ending"])

    def test_relay_losing_concurrent_write_does_not_leak_history(self):
        key = self.start()

        async def race(words, world, history):
            await self.memory.save(key, act(world, "align"), history, 0)
            return "Stale reply", act(world, "release")

        self.respond.side_effect = race
        with self.socket() as socket:
            prompt(socket, "Pair " + self.pair())
            with self.assertLogs("voice", level="WARNING"):
                self.assertIn("unstable", prompt(socket, "Release NOVA"))
            state = self.client.get(MISSION).json()
            self.assertTrue(state["aligned"])
            self.assertIsNone(state["ending"])
            self.assertEqual(self.memory.sessions[key].history, [])
            self.respond.side_effect = None
            self.respond.return_value = ("A new turn", World(aligned=True))
            prompt(socket, "Do you hear me?")
            self.assertEqual(self.respond.await_args.args[2], [])
            self.assertEqual(len(self.memory.sessions[key].history), 2)


class AdapterTests(unittest.IsolatedAsyncioTestCase):
    async def test_no_model_request_without_api_key(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": ""}), patch("nova.AsyncOpenAI") as model:
            with self.assertRaises(VoiceUnavailable):
                await respond("Hello", World(), [])
            model.assert_not_called()

    async def test_expired_database_row_and_stale_revision_are_rejected(self):
        pool = AsyncMock()
        memory = Memory(pool)
        pool.fetchrow.return_value = {
            "updated_at": datetime.now(timezone.utc) - timedelta(seconds=SESSION_SECONDS)
        }
        with self.assertRaises(KeyError):
            await memory.load("existing", create=False)
        pool.execute.assert_not_awaited()
        pool.execute.return_value = "UPDATE 0"
        with self.assertRaises(RuntimeError):
            await memory.save("existing", World(), [], 4)


class ResponseTests(unittest.TestCase):
    def test_actions_require_matching_spoken_command(self):
        content = json.dumps({"reply": "Yes", "action": "release"})
        self.assertIsNone(interpret(content, "Don't release NOVA", World())[1].ending)
        self.assertEqual(interpret(content, "Release NOVA.", World())[1].ending, "LIBERATION")

    def test_invalid_model_responses(self):
        for content in ["[]", "{}", '{"reply": " "}', '{"reply":"x","action":null}']:
            with self.assertRaises(ValueError):
                interpret(content, "Release NOVA", World())
