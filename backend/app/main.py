from fastapi import FastAPI
from sqlalchemy import text

from app.db import SessionDep
from app.routers.attempts import router as attempts_router
from app.routers.chat import router as chat_router
from app.routers.hints import router as hints_router
from app.routers.visualizations import router as visualizations_router

app = FastAPI(title="Retrace")
app.include_router(hints_router)
app.include_router(attempts_router)
app.include_router(chat_router)
app.include_router(visualizations_router)


@app.get("/api/health")
def health(session: SessionDep) -> dict[str, str]:
    session.execute(text("SELECT 1"))
    return {"status": "ok"}
