import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request

from memory import GuestMemory, Memory
from mission import router as mission_router
from voice import router as voice_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    database = await Memory.connect() if os.getenv("DATABASE_URL") else None
    try:
        if database is not None:
            await database.initialize()
        app.state.memory = database if database is not None else GuestMemory()
        yield
    finally:
        if database is not None:
            await database.close()


app = FastAPI(title="DEAD SIGNAL", lifespan=lifespan)


@app.get("/health")
async def health(request: Request):
    local = isinstance(request.app.state.memory, GuestMemory)
    return {
        "status": "ok",
        "service": "dead-signal",
        "persistence": "disabled" if local else "configured",
    }


app.include_router(voice_router)
app.include_router(mission_router)


from pathlib import Path
from fastapi.staticfiles import StaticFiles

frontend = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if frontend.is_dir():
    app.mount("/", StaticFiles(directory=frontend, html=True), name="frontend")
