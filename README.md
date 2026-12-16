<div align="center">

### LIVE TWILIO PHONE NUMBER

# **+1 (747) 966-3309**

**United States (+1) · Voice calls to NOVA**

**Shared Twilio number · SMS notifications are part of STERILE OS**

</div>

---

<div align="center">

<img src="docs/readme/hero.svg" width="100%" alt="DEAD SIGNAL, the last frequency. A voice-first NPC you can phone. The model can talk, only the rules can act.">

<br>

<img src="docs/readme/icons/play.svg" width="18" height="18" alt="" align="top"> **[Play live](https://dead-signal-nova.onrender.com)** &nbsp;&nbsp; <img src="docs/readme/icons/image.svg" width="18" height="18" alt="" align="top"> **[Watch demo](https://drive.google.com/file/d/12VTsExLMA9Er8kBHNydhjcz0oc3iTKv9/view?usp=drive_link)** &nbsp;&nbsp; <img src="docs/readme/icons/bolt.svg" width="18" height="18" alt="" align="top"> **[Judge fast-track](#judges)** &nbsp;&nbsp; <img src="docs/readme/icons/layers.svg" width="18" height="18" alt="" align="top"> **[Architecture](#architecture)** &nbsp;&nbsp; <img src="docs/readme/icons/terminal.svg" width="18" height="18" alt="" align="top"> **[Run it](#run)**

![Verification](https://github.com/Manu577228/DeadSignal/actions/workflows/ci.yml/badge.svg)

</div>

**DEAD SIGNAL is an interactive science fiction mission built around a phone call.** NOVA is a fictional AI stranded on a failing orbital station. Call her through Twilio or talk to her in the browser, find her frequency, then preserve the connection, set her free or let the channel fall silent.

| <img src="docs/readme/icons/phone.svg" width="22" height="22" alt="" align="top"> A real call | <img src="docs/readme/icons/shield.svg" width="22" height="22" alt="" align="top"> Rules in charge | <img src="docs/readme/icons/target.svg" width="22" height="22" alt="" align="top"> A choice that sticks |
| :--- | :--- | :--- |
| Twilio Voice and ConversationRelay carry the conversation to NOVA. | The language model writes dialogue. Only deterministic code changes the world. | Three endings. Once you choose, the world freezes. |

<a id="judges"></a>

## <img src="docs/readme/icons/bolt.svg" width="26" height="26" alt="" align="top"> Judge fast-track

**Three minutes, three steps**

1. **Watch** the [product demo](https://drive.google.com/file/d/12VTsExLMA9Er8kBHNydhjcz0oc3iTKv9/view?usp=drive_link): a connected phone call, browser dialogue and a narrative outcome.
2. **Call NOVA** using the number in the Devpost testing instructions, or **Call NOVA** in the hosted chamber when configured. Say **“reassure NOVA”**, **“align signal”**, then **“preserve NOVA”**.
3. **Play** the [hosted chamber](https://dead-signal-nova.onrender.com). The free host may sleep, so allow for a cold start.

**Where each judging criterion is answered** ([official rules](https://twilio.devpost.com/rules), equally weighted)

| Criterion | The judges’ question | Our answer | Evidence |
| :--- | :--- | :--- | :--- |
| **Technological implementation** | How well is ConversationRelay used? | Signed webhook and WebSocket, interrupt events, bounded prompt queue, revision-safe state | [`voice.py`](backend/voice.py) · [Voice loop](#voice) |
| **Design** | Does the call feel natural to a real caller? | In-character greeting, replies prompted to stay under 45 words, spoken commands in plain English | [`nova.py`](backend/nova.py) · [Talk to NOVA](#play) |
| **Potential impact** | Who is it for? | Players of interactive fiction who want a story they can speak to, with choices that have consequences | [Mission map](#play) |
| **Innovation** | How original is the concept? | One world shared by a phone call and a live 3D chamber, where the model has no power over the rules | [Guardrails](#guardrails) |
| **Presentation** | Does the video show a live call? | Yes. The demo shows a connected call on a physical iPhone | [Demo](https://drive.google.com/file/d/12VTsExLMA9Er8kBHNydhjcz0oc3iTKv9/view?usp=drive_link) · [Evidence](#evidence) |

<a id="voice"></a>

## <img src="docs/readme/icons/wave.svg" width="26" height="26" alt="" align="top"> How the call works

<img src="docs/readme/call-loop.svg" width="100%" alt="A caller speaks, Twilio ConversationRelay transcribes, FastAPI checks for an exact mission command, then deterministic rules or the language model produce the reply.">

The inbound webhook returns TwiML that connects the call to `/twilio/relay`. NOVA answers with **“This is NOVA. Can you hear me?”** Phone speech uses an ElevenLabs voice through ConversationRelay. When a caller interrupts, the relay receives the event and the server clears NOVA’s speaking state.

<a id="guardrails"></a>

## <img src="docs/readme/icons/shield.svg" width="26" height="26" alt="" align="top"> The model can talk. Only the rules can act.

A game breaks when a chatbot can be talked into anything. In DEAD SIGNAL, an exact command goes straight to [`simulation.py`](backend/simulation.py). Everything else goes to the model, and **its reply cannot change the world state**, however persuasive the caller is.

| <img src="docs/readme/icons/check.svg" width="18" height="18" alt="" align="top"> Safeguard | What it does |
| :--- | :--- |
| Signature validation | The voice webhook and the relay handshake reject requests Twilio did not sign |
| Revision checks | A slow model reply cannot overwrite a newer action |
| Single-use pairing | Eight digits, two-minute expiry, three attempts per call |
| Graceful failure | NOVA says she is busy or offline instead of leaving silence |
| Bounded input | Long prompts and a flooded queue close the connection |

<a id="play"></a>

## <img src="docs/readme/icons/map.svg" width="26" height="26" alt="" align="top"> Play the mission

<img src="docs/readme/mission.svg" width="100%" alt="Awaken, reassure, align and decide, leading to Resonance, Liberation or Silence.">

### <img src="docs/readme/icons/phone.svg" width="22" height="22" alt="" align="top"> Talk to NOVA

| Say this | What happens |
| :--- | :--- |
| `reassure NOVA` | Trust rises by 10, up to 100 |
| `align signal` | The frequency locks |
| `preserve NOVA` | **Resonance.** Needs alignment and remaining integrity |
| `release NOVA` | **Liberation** |
| `disconnect NOVA` | **Silence** |

Commands ignore capitalization and trailing punctuation. Anything else is ordinary conversation.

Signal integrity starts at 100% and falls by one point per minute. Trust starts at 50% and records how you treated her; it does not unlock or block an ending.

### <img src="docs/readme/icons/phone.svg" width="22" height="22" alt="" align="top"> Link your call to the screen

<img src="docs/readme/pairing.svg" width="100%" alt="The browser requests an eight digit code, the caller speaks it, and spoken commands then update the browser mission.">

Start a browser mission, request a code, call, and say **“pair”** followed by each digit. A call without pairing gets its own separate world.

<a id="chamber"></a>

## <img src="docs/readme/icons/image.svg" width="26" height="26" alt="" align="top"> The chamber

<img src="docs/readme/chamber.svg" width="100%" alt="The DEAD SIGNAL chamber with an amber NOVA core, orbital instruments and telemetry.">

<img src="docs/readme/gallery.svg" width="100%" alt="Frequency tuning on desktop and the phone layout.">

- **Living core:** WebGL shaders and GPU particles respond to the mission. Orbits drift below 65% integrity and the shell breaks into crimson bands below 30%.
- **Hands-on tuning:** drag the slider, use arrow keys, or move your index finger with optional MediaPipe hand tracking. Detection runs in the browser.
- **Voice without a phone:** use the microphone or type, review the transcript, then select **Transmit**.
- **Accessible fallbacks:** reduced motion is supported, and the mission still works without WebGL.

<a id="architecture"></a>

## <img src="docs/readme/icons/layers.svg" width="26" height="26" alt="" align="top"> Architecture

<img src="docs/readme/architecture.svg" width="100%" alt="Browser and telephone clients connect to FastAPI, which uses AI providers and a revision-checked memory store.">

| Layer | Technology |
| :--- | :--- |
| Telephone | Twilio Programmable Voice, ConversationRelay, signed WebSocket |
| Conversation | Groq `openai/gpt-oss-20b`, or OpenAI `gpt-4o-mini` when Groq is not configured |
| Browser voice | Browser speech recognition, Groq Orpheus, browser synthesis fallback |
| Mission engine | FastAPI, deterministic simulation |
| Chamber | React, Three.js, GLSL, MediaPipe, Vite |
| Persistence | Guest memory, or Neon PostgreSQL |

<a id="evidence"></a>

## <img src="docs/readme/icons/check.svg" width="26" height="26" alt="" align="top"> Verification

| Check | Coverage |
| :--- | :--- |
| Backend `unittest` | 21 tests: world rules and integration |
| Frontend `node --test` | Mission hook |
| Playwright | 4 end-to-end runs: desktop, mobile, no WebGL, low integrity |
| [GitHub Actions](.github/workflows/ci.yml) | Runs all of the above and the production build on pushes and pull requests |

<a id="live-telephone-demonstration"></a>

### <img src="docs/readme/icons/phone.svg" width="22" height="22" alt="" align="top"> Live telephone demonstration

The developer confirmed a successful real-phone call to NOVA through Twilio Voice and ConversationRelay on **December 16, 2026 (IST)**. The [demo](https://drive.google.com/file/d/12VTsExLMA9Er8kBHNydhjcz0oc3iTKv9/view?usp=drive_link) shows the connected call on an iPhone, running past one minute.

<details>
<summary><b>What this does and does not establish</b></summary>
<br>

- It does not establish a production SLA, measured end-to-end latency, independently measured interruption performance, repeated-call reliability, or phone-to-browser pairing in that recording.
- Database connectivity and provider availability are separate checks.
- Earlier, a signed public WebSocket **simulation** returned five of five AI replies (mean 0.67 s), recalled the first question, and held a paired browser mission for 60 seconds. That figure is not telephone latency.
- The tested Groq organization allowed 10 requests per minute.
- Older snapshots: [submission PDF](docs/DEAD_SIGNAL_Hackathon_Submission.pdf) · [engineering handover](HANDOVER.md). This README records the later live call.

</details>

<a id="run"></a>

## <img src="docs/readme/icons/terminal.svg" width="26" height="26" alt="" align="top"> Run it locally

**All three endings work with no credentials, database, phone or camera.** You need Python 3.12 and Node.js 22.

```sh
# Terminal 1: backend
git clone https://github.com/Manu577228/DeadSignal.git
cd DeadSignal/backend
python3.12 -m venv .venv && . .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

```sh
# Terminal 2: frontend, from the repository root
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Open <http://127.0.0.1:5173/>. [Health](http://127.0.0.1:8000/health) should report `ok`.

<details>
<summary><b><img src="docs/readme/icons/gear.svg" width="18" height="18" alt="" align="top"> Environment variables</b></summary>
<br>

Copy [`backend/.env.example`](backend/.env.example) to `backend/.env` and add `--env-file .env` to the Uvicorn command. For the phone button, copy [`frontend/.env.example`](frontend/.env.example) to `frontend/.env.local`. Keep secrets on the backend.

| Variable | Purpose |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string; blank means memory only |
| `PUBLIC_BASE_URL` | Public HTTPS origin of FastAPI, matching the Twilio URLs |
| `TWILIO_AUTH_TOKEN` | Validates webhook and relay signatures |
| `GROQ_API_KEY` | Preferred AI provider |
| `OPENAI_API_KEY` | Alternative provider |
| `NOVA_MODEL` | Chat Completions model with JSON output |
| `NOVA_TTS_VOICE` | Browser Orpheus voice, default `hannah` |
| `NOVA_PHONE_VOICE` | ElevenLabs voice used on calls |
| `VITE_NOVA_PHONE` | Public E.164 number shown to visitors |

</details>

<details>
<summary><b><img src="docs/readme/icons/phone.svg" width="18" height="18" alt="" align="top"> Connect a Twilio number</b></summary>
<br>

1. Get a Twilio number with ConversationRelay, an AI key and a public HTTPS backend with WebSocket support. Provider charges may apply.
2. Set the number’s incoming voice webhook to **POST** `https://<your-host>/twilio/voice`.
3. Route `/twilio/voice` and `/twilio/relay` to FastAPI and preserve the Twilio signature header.

</details>

<details>
<summary><b><img src="docs/readme/icons/check.svg" width="18" height="18" alt="" align="top"> Run the tests</b></summary>
<br>

```sh
(cd backend && .venv/bin/python -m unittest discover -v)
(cd frontend && node --test && npm run build)
# End to end: needs Google Chrome and free ports 8000 and 4188
. backend/.venv/bin/activate && cd frontend && npx playwright test
```

</details>

<a id="limits"></a>

## <img src="docs/readme/icons/alert.svg" width="26" height="26" alt="" align="top"> Deployment limits

- Run **one backend process**: pairing codes and live call state are held in process.
- Serve `frontend/dist` and `/api` from the same origin so the guest cookie travels.
- Memory-only mode holds up to 1,000 sessions. Sessions expire seven days after the last write; PostgreSQL rows remain stored.
- Sessions are tied to a browser cookie. WebAuthn is not finished.
- Linked call transcripts are kept with the mission (last 12 messages).

---

<div align="center">

<img src="docs/readme/icons/wave.svg" width="28" height="28" alt="" align="top">

**Find her frequency. Then decide what survives.**

[Call or play NOVA](https://dead-signal-nova.onrender.com)

</div>
