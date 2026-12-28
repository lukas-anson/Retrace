from datetime import datetime

from fastapi import APIRouter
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
