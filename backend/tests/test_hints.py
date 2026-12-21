import asyncio

import pytest
from pydantic import ValidationError

from app.llm import hints

VALID_REPLY = '{"analysis": "a", "mistake_type": "state_update", "hint": "h"}'
INVALID_REPLY = '{"analysis": "a", "mistake_type": "boundary error", "hint": "h"}'


def get_hint_with_replies(monkeypatch, replies):
    prompts = []

    async def fake_ask_claude(prompt):
        prompts.append(prompt)
        return replies[len(prompts) - 1]

    monkeypatch.setattr(hints, "ask_claude", fake_ask_claude)
    return prompts, lambda: asyncio.run(hints.get_hint("code", "1", "2", "3", level=1))


def test_invalid_reply_is_sent_back_to_be_repaired(monkeypatch):
    prompts, get_hint = get_hint_with_replies(monkeypatch, [INVALID_REPLY, VALID_REPLY])

    assert get_hint().mistake_type == "state_update"
    assert INVALID_REPLY in prompts[1]


def test_second_invalid_reply_raises(monkeypatch):
    prompts, get_hint = get_hint_with_replies(
        monkeypatch, [INVALID_REPLY, INVALID_REPLY]
    )

    with pytest.raises(ValidationError):
        get_hint()
    assert len(prompts) == 2
