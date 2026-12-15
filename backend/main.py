import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from memory import Memory
from voice import router as voice_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.memory = None
    try:
        if os.getenv("DATABASE_URL"):
            app.state.memory = await Memory.connect()
            await app.state.memory.initialize()
        yield
    finally:
        if app.state.memory is not None:
            await app.state.memory.close()

app = FastAPI(title="DEAD SIGNAL", lifespan=lifespan)

@app.get("/health")
async def health(request: Request):
    return {"status": "ok", "service": "dead-signal",
            "persistence": "configured" if request.app.state.memory else "disabled"}

app.include_router(voice_router)

from mission import router as mission_router
app.include_router(mission_router)
