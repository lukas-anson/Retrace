from datetime import datetime

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict

from app.db import SessionDep
from app.models import Attempt

router = APIRouter(prefix="/api")


class AttemptRequest(BaseModel):
    code: str
    test_input: str
    expected: str


class AttemptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    test_input: str
    expected: str
    created_at: datetime


@router.post("/attempts", status_code=201)
def create_attempt(request: AttemptRequest, session: SessionDep) -> AttemptResponse:
    attempt = Attempt(
        code=request.code,
        test_input=request.test_input,
        expected=request.expected,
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
