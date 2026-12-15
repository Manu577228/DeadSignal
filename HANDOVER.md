# DEAD SIGNAL · NOVA V13 handover

This session continued the existing V12 project on `main`. The remote started at `d9c04839f1964de1487fa58a528551a27d893b46`. Its [Verification run](https://github.com/Manu577228/DeadSignal/actions/runs/49567470312) was green. A separate local checkout was behind that commit and contained untracked Finder metadata. Work took place in a clean clone. The older checkout and both original portraits were left intact.

## Revision ledger

The latest commit preceding this handover is `b8aec781fac9de160aa06a24ff0d0e76d29604b4`. The final handover commit contains this ledger itself, so use the immutable subject lookup below to resolve its own SHA and CI result even after later work on main.

- `425c0e40ac754f44068e153a019c3e0d9e82d360` fix: guard mission revisions, expire pairing codes and clean up voice relays
- `c1278162ddc41e85d1243b37b41fd9b8df5de6cb` fix: serialize browser missions and release camera resources on exit
- `2c9dcd5592109f647a5c7fd40407984a997ffc94` feat: bring NOVA to life in a mission-driven WebGL chamber
- `c3c468a851a0c2cb909e647403e95cbe70ed819e` test: exercise the production chamber and capture WebGL frames in Chrome
- `768fae0ecc4f31e772b6221d9f8a829266723b56` fix: composite light over orbital instruments and shape the liberation trails
- `b8aec781fac9de160aa06a24ff0d0e76d29604b4` docs: publish a credential-free walkthrough, architecture and browser captures
- `HEAD` at delivery · docs: record NOVA V13 verification and continuation steps

```sh
handover=$(git log -1 --format=%H --grep='^docs: record NOVA V13 verification and continuation steps$' -- HANDOVER.md)
git log --reverse --format='%H %s' d9c04839f1964de1487fa58a528551a27d893b46.."$handover"
gh run list --commit "$handover"
```

### Files touched

- `.github/workflows/ci.yml`
- `.gitignore`
- `HANDOVER.md`
- `README.md`
- `backend/main.py`
- `backend/memory.py`
- `backend/mission.py`
- `backend/nova.py`
- `backend/requirements.txt`
- `backend/test_integration.py`
- `backend/voice.py`
- `docs/chamber.png`
- `docs/mobile.png`
- `docs/tuning.png`
- `frontend/.env.example`
- `frontend/e2e/chamber.spec.js`
- `frontend/index.html`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/playwright.config.js`
- `frontend/public/dust.svg`
- `frontend/public/mark.svg`
- `frontend/src/Gesture.jsx`
- `frontend/src/Instruments.jsx`
- `frontend/src/Nova.jsx`
- `frontend/src/Orbit.jsx`
- `frontend/src/Sound.jsx`
- `frontend/src/main.jsx`
- `frontend/src/style.css`
- `frontend/src/useMission.js`
- `frontend/test/useMission.test.js`
- `frontend/vite.config.js`

## What changed

- **NOVA** uses one WebGL2 context and one render loop. A deformed mesh, Fresnel rim, layered shader fields, GPU particles, orbit threads, additive optical glow and pointer parallax share mission uniforms. The original portrait appears on awakening, during estimated speech, on request and in the WebGL fallback.
- **Chamber** adds phase tracking, a local mission guide, an optional synthesized score, an analyser for the score's bass, a phase control, trust and integrity meters and a state-driven carrier trace. The trace is independent of the score and telephone audio. The UI responds to paired calls and estimated speech, instability and critical integrity. Liberation disperses the core, Resonance aligns its orbits and Silence contracts them to a line.
- **Rendering** limits pixel density, caps frame rate, reduces counts on small or coarse-pointer devices, stops in background tabs and off screen, redraws on demand under reduced motion, and handles loss and restoration of a WebGL context. GPU resources are disposed at unmount. The halo is a shader approximation. Full-scene postprocessing bloom remains deferred.
- **Client** cancels stale polls, serializes writes, validates response shapes, times out requests and respects pairing expiry. A failed mutation triggers a read instead of an automatic repeat. MediaPipe loads on demand. Both development and preview proxy the API and health check to FastAPI.
- **API** retains the original routes. GET with optional `?restore=true` returns 204 for absent sessions. Regular GET still uses 401. Snapshots include `linked` and `speaking`. Guest and SQL adapters check revisions and expire inactive sessions. Guest memory is bounded and now keeps the last 12 dialogue messages. Code replacement, replay, restart, concurrent updates, invalid events and socket teardown have offline coverage. An active signed socket is required to show a linked call.
- **Reviewer path** uses local fonts and no paid services. The README covers the architecture, choices, optional integrations, test setup, and deployment boundaries.

## Pull and run

Start in a clean clone of `https://github.com/Manu577228/DeadSignal.git` on `main`. Use Python 3.12 and Node 22. If a checkout has work in progress, preserve it before switching branches. Run both terminals from the repository root. Keep backend service variables unset for the offline demo.

```sh
# Terminal 1
git status --short --branch
git pull --ff-only origin main
cd backend
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

```sh
# Terminal 2
cd frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Open the Vite URL. Awaken NOVA, reassure her, move to 180°, lock, then preserve. Replay and choose Release or Disconnect to see the other endings. Reload to restore a session. See [README](README.md) for the Twilio paths and all optional variables.

## Verification record

Commands from the repository root in a POSIX shell. The session used Python 3.12 and Node 24 locally. CI uses Node 22. The local npm cache flag only redirects writes within the sandbox.

```sh
(cd backend && python3.12 -m venv .venv && .venv/bin/python -m pip install -r requirements.txt)
(cd backend && .venv/bin/python -m pip install --no-index -r requirements.txt -q)
(cd backend && .venv/bin/python -m pip check)
(cd backend && .venv/bin/python -m unittest discover -v)
(cd backend && .venv/bin/python -c "from main import app; print(app.title)")
(cd frontend && npm ci --cache ../../../work/npm-cache --no-audit --no-fund)
(cd frontend && node --check src/useMission.js)
(cd frontend && node --test)
(cd frontend && npm run build)
(cd frontend && npx --no-install playwright test --list)
git diff --check
```

- 21 backend tests passed. Import printed `DEAD SIGNAL`. Dependency checks passed. Starlette emitted a TestClient HTTPX deprecation warning locally. The adapter tests use in-process requests, signed local Twilio fixtures, a mocked model and a mocked PostgreSQL pool.
- Clean frontend install, five Node tests, production build and Playwright discovery passed. There is no configured lint or type-check script. The lockfile now includes MediaPipe. The first default npm cache attempt was blocked by local permissions. A build while the old Orbit import was still being replaced failed, then passed after integration.
- Local proxy check used `(cd backend && env -u DATABASE_URL -u TWILIO_AUTH_TOKEN -u OPENAI_API_KEY .venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8000)`, `(cd frontend && npm run dev -- --host 127.0.0.1 --port 5188 --strictPort)` and `node ../../work/proxy-smoke.mjs` (temporary session harness). Health, guest cookies, pairing, reassurance, invalid alignment, all endings, restoration and rejection of pairing after an ending passed. The committed browser suite is the portable replay path.
- macOS sandbox restrictions blocked a local headless Chrome launch and the in-app browser session timed out. CI runs `npx playwright test` with Chrome and SwiftShader against the production build and a real credential-free FastAPI process.

### GitHub Actions

- [First integrated run](https://github.com/Manu577228/DeadSignal/actions/runs/49571983057) on `c3c468a` passed both jobs, including three Playwright tests. Reviewing the artifacts revealed an opaque glow plane hiding the instrument dial. Commit `768fae0` fixed the compositing and reshaped Liberation into rising filaments.
- CI reports deprecation warnings from the current GitHub action runtimes and an experimental Node timer API in the tests. Refresh action versions separately. Use the revision ledger above for the subsequent documentation-only push.
- [Revised production run](https://github.com/Manu577228/DeadSignal/actions/runs/49572603066) on `768fae0` passed both jobs. All four Chrome tests passed in 52 seconds. WebGL2 supplied bright pixels, with no console or page errors in the desktop and mobile runs. Those runs covered reduced motion, a return to animation, all endings and reload. The fallback completed a mission. An injected 18% integrity fixture covered the critical state, score toggle, guide and portrait. This did not verify audible output or real hardware acceleration.

## Subsequent submission verification update — December 16, 2026 (IST)

The developer has since confirmed a successful real-phone call to NOVA through Twilio. The official 2:59 submission video and extended product demo show a connected iPhone call to the project number. The developer also retained a separate call recording. See the [current README verification record](README.md#live-telephone-demonstration). This is later evidence than the V13 session described above; the original test results and commit ledger remain unchanged. End-to-end latency, interruption performance, repeated-call reliability, live pairing and database connectivity still require separate verification.

## Limits and remaining work (original V13 snapshot)

1. **Live integration QA** was open at the V13 handover; see the subsequent update above. Supply `PUBLIC_BASE_URL`, `TWILIO_AUTH_TOKEN`, `OPENAI_API_KEY`, optional `NOVA_MODEL`, and public `VITE_NOVA_PHONE` for phone testing. Verify signature handling behind the deployment proxy, speech transcripts, interruption and the one-call limit. Voice animation is an estimate and two-second polls can miss short replies.
2. **Persistence** needs a real `DATABASE_URL` and validation on an isolated PostgreSQL or Neon database. Keep one worker. Move pairing and live link state out of process before scaling. Expired SQL rows are denied but retained. Define a retention policy and purge old sessions and transcript history. The inherited simulation caps a single elapsed interval at one hour, so reaching critical integrity requires intervening writes.
3. **Hardware checks** remain for actual camera permissions, hand tracking, mobile browsers, real-device performance, Web Audio playback and platform-specific context restoration. MediaPipe fetches its WASM and model at activation. Profile before adding dynamic quality scaling, higher-cost bloom or more filament detail. The reference video was unavailable in this session.
4. **WebAuthn remains unfinished.** The app has guest cookies only. Define stable allowed origins and RP ID, persistent player and credential ownership plus recovery, then implement expiring one-use challenges and server-side registration and assertion verification with an established library. No client-only authentication was added.
