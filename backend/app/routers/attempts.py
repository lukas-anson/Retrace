from datetime import datetime
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select

from app.closeness import Closeness
from app.db import SessionDep
from app.llm.schemas import ChatMessage, MistakeType
from app.models import Attempt
from app.sandbox import run_code

router = APIRouter(prefix="/api")


class AttemptRequest(BaseModel):
    code: str
    test_input: str
    expected: str


class AttemptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    code: str
    test_input: str
    expected: str
    actual: str | None
    error: str | None
    mistake_type: MistakeType | None
    opened_hints: list[str]
    closeness: Closeness | None
    messages: list[ChatMessage]
    visualization_status: Literal["none", "building", "ready"]
    created_at: datetime


class AttemptSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    test_input: str
    opened_level: int
    closeness: Closeness | None
    created_at: datetime


@router.get("/attempts")
def list_attempts(session: SessionDep) -> list[AttemptSummary]:
    attempts = session.scalars(select(Attempt).order_by(Attempt.id.desc()))
    return [AttemptSummary.model_validate(attempt) for attempt in attempts]


@router.post("/attempts", status_code=201)
def create_attempt(request: AttemptRequest, session: SessionDep) -> AttemptResponse:
    result = run_code(request.code, request.test_input)
    attempt = Attempt(
        code=request.code,
        test_input=request.test_input,
        expected=request.expected,
        actual=result.output,
        error=result.error,
    )

    session.add(attempt)
    session.commit()

    return AttemptResponse.model_validate(attempt)


@router.get("/attempts/{attempt_id}")
def get_attempt(attempt_id: int, session: SessionDep) -> AttemptResponse:
    attempt = session.get(Attempt, attempt_id)
    if attempt is None:
        raise HTTPException(status_code=404, detail="Attempt not found")

    return AttemptResponse.model_validate(attempt)
