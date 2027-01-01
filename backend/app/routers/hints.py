from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.db import SessionDep
from app.llm.hints import diagnose
from app.models import Attempt
from app.routers.attempts import AttemptResponse

router = APIRouter(prefix="/api")


class HintRequest(BaseModel):
    level: Literal[1, 2, 3]


@router.post("/attempts/{attempt_id}/hints")
async def open_hint(
    attempt_id: int, request: HintRequest, session: SessionDep
) -> AttemptResponse:
    attempt = session.get(Attempt, attempt_id)
    if attempt is None:
        raise HTTPException(status_code=404, detail="Attempt not found")

    if request.level > attempt.opened_level + 1:
        raise HTTPException(status_code=409, detail="Open the earlier hints first")

    if attempt.hints is None:
        actual = attempt.actual or attempt.error
        if actual is None:
            raise HTTPException(status_code=409, detail="This attempt has not been run")

        diagnosis = await diagnose(
            attempt.code, attempt.test_input, attempt.expected, actual
        )
        attempt.analysis = diagnosis.analysis
        attempt.mistake_type = diagnosis.mistake_type
        attempt.approach = diagnosis.approach
        attempt.code_state = diagnosis.code
        attempt.hints = list(diagnosis.hints)

    attempt.opened_level = max(attempt.opened_level, request.level)
    session.commit()

    return AttemptResponse.model_validate(attempt)
