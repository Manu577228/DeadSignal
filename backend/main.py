from fastapi import FastAPI

app = FastAPI(title="DEAD SIGNAL")

@app.get("/health")
async def health():
    return {"status": "ok", "service": "dead-signal"}

from voice import router as voice_router
app.include_router(voice_router)
