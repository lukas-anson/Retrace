import asyncio

import pytest
from pydantic import ValidationError

from app.llm import hints

VALID_REPLY = '{"analysis": "a", "mistake_type": "state_update", "approach": "right", "code": "one_fix", "hints": ["1", "2", "3"]}'
INVALID_REPLY = '{"analysis": "a", "mistake_type": "boundary error", "approach": "right", "code": "one_fix", "hints": ["1", "2", "3"]}'


def diagnose_with_replies(monkeypatch, replies):
    prompts = []

    async def fake_ask_claude(prompt, options=None):
        prompts.append(prompt)
        return replies[len(prompts) - 1]

    monkeypatch.setattr(hints, "ask_claude", fake_ask_claude)
    return prompts, lambda: asyncio.run(hints.diagnose("code", "1", "2", "3"))


def test_invalid_reply_is_sent_back_to_be_repaired(monkeypatch):
    prompts, diagnose = diagnose_with_replies(
        monkeypatch, [INVALID_REPLY, VALID_REPLY, "rewritten"]
    )

    assert diagnose().mistake_type == "state_update"
    assert INVALID_REPLY in prompts[1]


def test_second_invalid_reply_raises(monkeypatch):
    prompts, diagnose = diagnose_with_replies(
        monkeypatch, [INVALID_REPLY, INVALID_REPLY]
    )

    with pytest.raises(ValidationError):
        diagnose()
    assert len(prompts) == 2


def test_only_the_first_hint_is_rewritten(monkeypatch):
    _, diagnose = diagnose_with_replies(monkeypatch, [VALID_REPLY, "rewritten\n"])

    assert diagnose().hints == ("rewritten", "2", "3")
