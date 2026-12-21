from fastapi import FastAPI
from sqlalchemy import text

from app.db import SessionDep
from app.routers.hints import router as hints_router

app = FastAPI(title="Retrace")
app.include_router(hints_router)


@app.get("/api/health")
def health(session: SessionDep) -> dict[str, str]:
    session.execute(text("SELECT 1"))
    return {"status": "ok"}
