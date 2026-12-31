from collections.abc import AsyncIterator

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.db import SessionDep
from app.llm.chat import stream_reply
from app.llm.prompts.chat_prompt import build_chat_message, build_chat_prompt
from app.llm.schemas import ChatMessage
from app.models import Attempt, Message

router = APIRouter(prefix="/api")


class MessageRequest(BaseModel):
    text: str


@router.post("/attempts/{attempt_id}/messages")
async def send_message(
    attempt_id: int, request: MessageRequest, session: SessionDep
) -> StreamingResponse:
    attempt = session.get(Attempt, attempt_id)
    if attempt is None:
        raise HTTPException(status_code=404, detail="Attempt not found")

    if not attempt.opened_hints:
        raise HTTPException(status_code=409, detail="Open the first hint to chat")

    system_prompt = build_chat_prompt(
        attempt.code,
        attempt.test_input,
        attempt.expected,
        attempt.actual or attempt.error,
        attempt.opened_hints,
    )
    history = [ChatMessage.model_validate(message) for message in attempt.messages]
    prompt = build_chat_message(history, request.text)

    async def stream_and_save() -> AsyncIterator[str]:
        reply = ""
        async for text in stream_reply(system_prompt, prompt):
            reply += text
            yield text

        attempt.messages.append(Message(role="student", text=request.text))
        attempt.messages.append(Message(role="coach", text=reply))
        session.commit()

    return StreamingResponse(stream_and_save(), media_type="text/plain")
