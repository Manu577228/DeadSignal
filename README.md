<div align="center">

# D E A D &nbsp; S I G N A L

### THE LAST FREQUENCY

*One dying station. One surviving intelligence. One irreversible choice.*

[**ENTER THE CHAMBER**](https://dead-signal-nova.onrender.com) · [Engineering handover](HANDOVER.md)

![CI](https://github.com/Manu577228/DeadSignal/actions/workflows/ci.yml/badge.svg)

</div>

**Twilio Voice AI Hackathon · Track 2: The Voice-First NPC**

Interactive science fiction meets stateful conversational AI.

An orbital station is losing power. A voice called NOVA is still transmitting. Find her frequency, earn her trust and decide whether to preserve the connection, set her free or let the channel fall silent.

[Judge fast-track](#judge-fast-track) · [Play the mission](#play-the-mission) · [Architecture](#architecture) · [Connect a phone](#connect-a-phone) · [Verification](#verification) · [Run locally](#run-locally)

[![Watch the full DEAD SIGNAL product demo](docs/DEAD_SIGNAL_Full_Product_Demo.svg)](https://drive.google.com/file/d/12VTsExLMA9Er8kBHNydhjcz0oc3iTKv9/view?usp=drive_link)

[Watch the extended product demo](https://drive.google.com/file/d/12VTsExLMA9Er8kBHNydhjcz0oc3iTKv9/view?usp=drive_link) · [Original hackathon submission and judges' guide (PDF)](docs/DEAD_SIGNAL_Hackathon_Submission.pdf)

> **Live telephone verification update — December 16, 2026 (IST):** The developer confirms a successful real-phone call to NOVA through Twilio Voice and ConversationRelay. The official 2:59 demo and extended demo show the connected call on a physical phone. See [verification evidence and boundaries](#live-telephone-demonstration).

![The amber NOVA core and orbital instruments in the production chamber](docs/chamber.png)

[Phone layout](docs/mobile.png) · [Frequency tuning](docs/tuning.png) · [Latest checks](https://github.com/Manu577228/DeadSignal/actions/workflows/ci.yml) · [Engineering handover](HANDOVER.md)

## Judge fast-track

| Evaluate | Where to start |
| --- | --- |
| Official hackathon video (2:59) | Video linked on the Devpost submission |
| Extended walkthrough | [Full product demo](https://drive.google.com/file/d/12VTsExLMA9Er8kBHNydhjcz0oc3iTKv9/view?usp=drive_link) |
| Play the live chamber | [Hosted experience](https://dead-signal-nova.onrender.com) (allow time for a cold start) |
| Call NOVA | Use the number in the Devpost testing instructions or **Call NOVA** in the hosted chamber when configured |
| Technical verification | [CI](https://github.com/Manu577228/DeadSignal/actions/workflows/ci.yml) · [Verification](#verification) |

### What Twilio powers

A caller reaches NOVA over Twilio Programmable Voice. ConversationRelay handles speech recognition and synthesis over a signed WebSocket; FastAPI connects the conversation to Groq (or the configured alternative model) and the deterministic mission engine. The call can have its own mission, or the caller can pair with an existing browser mission. Her story is the same fictional world, not a general-purpose assistant.

### Track 2 judging criteria

| Criterion | Evidence to explore |
| --- | --- |
| Technological implementation | Real telephone demonstration, signed voice webhooks and WebSocket, AI dialogue adapter, revision-aware mission state |
| Design | NOVA's fictional identity, concise voice interactions, independent telephone and browser entry points |
| Potential impact | An interactive sci-fi experience that invites callers to make meaningful choices and replay the mission |
| Innovation | Narrative state, trust, signal integrity and branching endings governed by deterministic rules |
| Presentation | Official under-three-minute demo showing the chamber, Twilio call, browser dialogue and narrative outcome |

See the [official judging rules](https://twilio.devpost.com/rules).

## Why DEAD SIGNAL

Most conversational experiences stop at a reply. DEAD SIGNAL connects language to a playable world: trust, signal alignment and irreversible choices are governed by deterministic rules rather than model improvisation. The same mission can be controlled through a visual interface or an optional linked telephone call.

## Experience

DEAD SIGNAL combines real-time shader art, gesture-controlled frequency tuning, a persistent fictional world and conversational AI. NOVA is not a chatbot pasted onto a game: her dialogue and the mission share the same deterministic state.

| System | Technology |
| --- | --- |
| Consciousness chamber | React, Three.js, GLSL, GPU particles |
| Gesture control | MediaPipe |
| Conversation | Groq GPT-OSS 20B |
| Direct voice | Browser speech recognition, Groq Orpheus, browser fallback |
| Telephone | Twilio ConversationRelay, signed WebSocket |
| Mission engine | FastAPI, deterministic simulation, revision checks |
| Persistence | Guest memory or Neon PostgreSQL |

**Direct voice:** awaken NOVA, use Microphone or type a message, review the transcript and select Transmit. No telephone call is needed. Exact commands update the mission directly. AI speech uses Orpheus when configured and browser synthesis otherwise. Microphone recognition depends on browser support.

**Public hosting:** [Render demo](https://dead-signal-nova.onrender.com). The free service may sleep; allow time for a cold start. Hosted AI and telephone features require server-side credentials. A real telephone call is documented in the submission demos. Current provider availability and database connectivity should still be checked separately before a new live exercise.

## Run locally

**All three endings are playable without credentials, a database, a phone or a camera.** Use Python 3.12 and Node.js 22 with npm. The commands below use a POSIX shell.

In the first terminal, clone the project and start FastAPI. If you already have a clean checkout on `main`, use `git pull --ff-only origin main` from the repository root and continue at `cd backend`.

```sh
git clone https://github.com/Manu577228/DeadSignal.git
cd DeadSignal
cd backend
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

In a second terminal, start from the repository root.

```sh
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Open [the chamber](http://127.0.0.1:5173/) or the URL Vite prints. [Health](http://127.0.0.1:8000/health) should report `ok` with persistence `disabled` for a credential-free run. Vite proxies `/api` and `/health` to port 8000. Keep both processes running.

## Play the mission

![Mission journey from awakening to the three endings](docs/mission-flow.svg)

1. Select **Awaken NOVA**. A new mission starts at 100% integrity and 50% trust. The browser receives a seven-day HTTP-only guest cookie.
2. Select **Reassure** to add 10 trust points, up to 100. Integrity falls by one point per minute, capped at 60 points between saves.
3. Drag the phase slider to **180°** or focus it and use the arrow keys. Select **Lock frequency** within 172°–188°. FastAPI checks the angle.
4. Choose an ending. **Begin again** starts a fresh mission. A reload resumes the current one while the cookie and server state remain available.

| Choice | Ending | What happens |
| --- | --- | --- |
| **Preserve** | **Resonance** | Keep NOVA in the aligned signal. Requires a lock and integrity above zero. |
| **Release** | **Liberation** | Let NOVA leave the station. Available before or after alignment. |
| **Disconnect** | **Silence** | Close the channel. Available before or after alignment. |

For gesture tuning, enable hand tracking and move your index finger horizontally. [Gesture.jsx](frontend/src/Gesture.jsx) loads MediaPipe on demand. It needs camera permission, a local or HTTPS origin, and network access to the WASM and model files on jsDelivr and Google Storage. Detection runs in the browser. The slider works independently.

Use **View portrait** to bring the original NOVA artwork into the core and **Sound off** to enable the score. The first moment of contact also reveals her portrait. Below 65% integrity the orbits begin to drift. Below 30% the shell breaks into crimson bands. The trust meter reflects your choices, while alignment and remaining integrity determine whether preservation is available.

## Architecture

![Systems atlas — browser, mission control, Groq, Twilio, Neon and outcomes](docs/architecture.svg)

**Chamber** · [Nova.jsx](frontend/src/Nova.jsx) and [Orbit.jsx](frontend/src/Orbit.jsx) share a WebGL scene. Shader deformation, particle streams and filaments respond to the mission. The interface supports reduced motion and a fallback when WebGL is unavailable. Vite bundles the fonts locally.

**Mission** · [useMission.js](frontend/src/useMission.js) restores and polls the session with `GET /api/mission?restore=true` (204 if absent or expired). Polls pause in hidden tabs. The browser posts to `/api/mission/start`, `/api/mission/action` and `/api/mission/pair`. [mission.py](backend/mission.py) owns the session. [simulation.py](backend/simulation.py) enforces the rules and freezes the world at an ending.

**Persistence** · In-memory missions disappear on server restart. With PostgreSQL configured, [memory.py](backend/memory.py) creates `nova_sessions` at startup and saves world state, the last 12 conversation messages and a revision for concurrent updates. The database role needs permission to create and update this table. Both memory adapters compare revisions on write, so a slow model reply cannot silently overwrite a newer browser action. Linked call transcripts are retained with the mission.

## Optional configuration

The browser dialogue API shares the mission cookie and revision checks. Set `NOVA_TTS_VOICE` to select an Orpheus voice (default `hannah`).

Skip this section for browser-only play. Copy [backend/.env.example](backend/.env.example) to `backend/.env` for the services you want and run the same Uvicorn command with `--env-file .env` from `backend/`. For the public phone number, copy [frontend/.env.example](frontend/.env.example) to `frontend/.env.local` and restart Vite. Keep all secrets on the backend.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string, including Neon. Leave blank for memory-only play. |
| `PUBLIC_BASE_URL` | Public HTTPS origin of FastAPI, matching the inbound Twilio URLs. |
| `TWILIO_AUTH_TOKEN` | Validates the webhook and relay signatures. |
| `GROQ_API_KEY` | Preferred conversational AI provider. |
| `OPENAI_API_KEY` | Alternative provider when Groq is not configured. |
| `NOVA_MODEL` | Chat Completions model with JSON output. Defaults to `openai/gpt-oss-20b` with Groq, otherwise `gpt-4o-mini`. |
| `VITE_NOVA_PHONE` | Public E.164 number for the browser call and pairing controls. Visible to visitors. |

## Connect a phone

Voice requires a Twilio number with ConversationRelay, a Groq or OpenAI key and a public backend with HTTPS and WebSocket support. Provider charges may apply.

1. Configure the number's incoming voice webhook to **POST** to `https://<your-host>/twilio/voice`. [voice.py](backend/voice.py) returns TwiML directing ConversationRelay to `wss://<your-host>/twilio/relay`. Route these paths to FastAPI and preserve the Twilio signature header.
2. Start a browser mission, request a pairing code and call NOVA. Say **“pair”** followed by each of the eight digits separately. The code is single-use, expires in two minutes and is replaced if you request another. There are three attempts per call.
3. After the link is confirmed, try **“reassure NOVA”** and watch the trust reading change. Only one active call can link to a mission at a time. A call without pairing has its own separate world.

[The dialogue adapter](backend/nova.py) sends transcribed prompts, recent history and the current fictional state to the configured AI provider. Exact mission commands execute directly through deterministic world rules without consuming an AI request. Say **align signal**, **reassure NOVA**, **release NOVA**, **preserve NOVA** or **disconnect NOVA**. The check ignores capitalization and a trailing period, question mark or exclamation point.

The browser uses the server's connection state and an estimated speaking interval based on reply length. The instruments visualize state without sampling call audio. Optional ambient sound is synthesized in the browser. A Web Audio analyser measures the local score around 110 Hz to modulate the central light.

## Verification

From the repository root after installation, run the following in a separate terminal.

```sh
(cd backend && .venv/bin/python -m unittest discover -v)
(cd backend && .venv/bin/python -c "from main import app; print(app.title)")
(cd frontend && node --test && npm run build)
```

For an end-to-end run, install Google Chrome, build the frontend as above, and leave ports 8000 and 4188 free. From the root, run the following.

```sh
. backend/.venv/bin/activate
cd frontend
npx playwright test
```

[Playwright](frontend/e2e/chamber.spec.js) starts a credential-free backend and the Vite production preview. Its desktop and mobile viewport checks read a pixel from the actual WebGL2 canvas, listen for browser errors, exercise each ending and verify session restoration. One test disables WebGL. Another supplies a critical-integrity fixture and exercises the portrait, mission guide and sound controls. Screenshots go to `frontend/test-results`.

[GitHub Actions](.github/workflows/ci.yml) runs the checks on pushes and pull requests and keeps the `nova-chamber` screenshot artifact for seven days. Software-rendered browser checks do not measure native GPU performance. Live provider connections and camera capture require separate checks.

### Live telephone demonstration

Developer-confirmed live-call verification was reported on December 16, 2026 (IST). The footage in the [extended demo](https://drive.google.com/file/d/12VTsExLMA9Er8kBHNydhjcz0oc3iTKv9/view?usp=drive_link) shows a connected call to the project number on an iPhone; the call timer continues beyond one minute. The official 2:59 submission cut also includes a connected telephone call, browser dialogue and a narrative outcome. A separate call recording was retained by the developer.

This supersedes the earlier statement that a real telephone call had not been verified. It does **not** establish a production SLA, a measured end-to-end latency percentile, independently measured interruption performance, repeated-call reliability, or a successful live phone-to-browser pairing in that specific recording. Database connectivity and current provider availability remain separate checks.

### Earlier WebSocket integration evidence

A signed public WebSocket simulation through ngrok returned five successful AI replies (mean 0.67 seconds), recalled the first question, and separately redeemed a browser pairing code and held the linked connection for 60 seconds. The browser displayed Linked. These were simulated relay checks, not PSTN calls; 0.67 seconds is the mean for those five simulated replies, **not** measured telephone latency. The tested Groq organization allowed 10 requests/minute, so pace conversational tests accordingly.

The [original judges' guide](docs/DEAD_SIGNAL_Hackathon_Submission.pdf) and [engineering handover](HANDOVER.md) include earlier verification snapshots; this README records the later live-call update.

## Deployment limits

- Use **one backend process** even with Neon. Pairing codes and live voice activity are process-local. In production, serve `frontend/dist` and proxy `/api` to FastAPI on the same origin so the guest cookie travels with each request.
- Memory-only play supports up to 1,000 guest sessions. Server sessions expire seven days after the last write. PostgreSQL expiry blocks access but leaves the stored rows in place.
- Guest sessions are tied to a browser cookie. WebAuthn is unfinished. It needs a stable relying-party ID and allowed origins, persistent credential ownership and server-side challenge and signature verification before it can identify a returning player.
