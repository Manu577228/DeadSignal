# DEAD SIGNAL

> The Last Human Frequency.

A voice-first fictional NPC experience featuring NOVA. React, FastAPI, Twilio and cinematic WebGL.

## Development

Run the frontend and backend in separate VS Code terminals.

```sh
cd frontend
npm install
npm run dev
```

```sh
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

## Status

Initial scaffold. Live voice, persistent storage, gestures, passkeys and cinematic scenes are not yet implemented.
