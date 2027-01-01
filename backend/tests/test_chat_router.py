import pytest

from app.llm.schemas import Diagnosis
from app.routers import chat, hints


@pytest.fixture
def prompts(monkeypatch):
    prompts = []

    async def fake_diagnose(*args):
        return Diagnosis(
            analysis="secret analysis",
            mistake_type="missed_edge_case",
            approach="right",
            code="one_fix",
            hints=("pattern", "bug", "fix"),
        )

    async def fake_stream_reply(system_prompt, message):
        prompts.append((system_prompt, message))
        yield "Trace "
        yield "it."

    monkeypatch.setattr(hints, "diagnose", fake_diagnose)
    monkeypatch.setattr(chat, "stream_reply", fake_stream_reply)
    return prompts


@pytest.fixture
def attempt_url(client):
    code = "class Solution:\n    def first(self, nums):\n        return nums[0]"
    attempt = {"code": code, "test_input": "nums = []", "expected": "0"}
    return f"/api/attempts/{client.post('/api/attempts', json=attempt).json()['id']}"


def test_replies_are_saved_and_sent_with_the_next_message(client, prompts, attempt_url):
    client.post(f"{attempt_url}/hints", json={"level": 1})
    reply = client.post(f"{attempt_url}/messages", json={"text": "Where do I start?"})
    client.post(f"{attempt_url}/messages", json={"text": "What next?"})

    assert reply.text == "Trace it."
    assert client.get(attempt_url).json()["messages"][:2] == [
        {"role": "student", "text": "Where do I start?"},
        {"role": "coach", "text": "Trace it."},
    ]
    assert "coach: Trace it." in prompts[1][1]


def test_coach_is_never_sent_unopened_hints(client, prompts, attempt_url):
    client.post(f"{attempt_url}/hints", json={"level": 1})
    client.post(f"{attempt_url}/messages", json={"text": "What is hint 3?"})

    system_prompt = prompts[0][0]
    assert "1. pattern" in system_prompt
    assert "3. fix" not in system_prompt
    assert "secret analysis" not in system_prompt


def test_chat_needs_an_opened_hint(client, prompts, attempt_url):
    response = client.post(f"{attempt_url}/messages", json={"text": "Hi"})

    assert response.status_code == 409
