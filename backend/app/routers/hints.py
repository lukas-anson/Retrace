from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel

from app.llm.hints import get_hint
from app.llm.schemas import MistakeType

router = APIRouter(prefix="/api")


class HintRequest(BaseModel):
    code: str
    test_input: str
    expected: str
    actual: str
    level: Literal[1, 2, 3]


class HintResponse(BaseModel):
    mistake_type: MistakeType
    hint: str


@router.post("/hints")
async def create_hint(request: HintRequest) -> HintResponse:
    hint = await get_hint(
        request.code,
        request.test_input,
        request.expected,
        request.actual,
        request.level,
    )

    return HintResponse(mistake_type=hint.mistake_type, hint=hint.hint)
