import pytest

from app.llm.schemas import Diagnosis
from app.routers import hints

CRASHING_CODE = "class Solution:\n    def first(self, nums):\n        return nums[0]"


@pytest.fixture
def diagnose_calls(monkeypatch):
    calls = []

    async def fake_diagnose(*args):
        calls.append(args)
        return Diagnosis(
            analysis="line 3 is wrong",
            mistake_type="missed_edge_case",
            approach="right",
            code="one_fix",
            hints=("pattern", "bug", "fix"),
        )

    monkeypatch.setattr(hints, "diagnose", fake_diagnose)
    return calls


@pytest.fixture
def attempt_url(client):
    attempt = {"code": CRASHING_CODE, "test_input": "nums = []", "expected": "0"}
    return f"/api/attempts/{client.post('/api/attempts', json=attempt).json()['id']}"


def test_hints_open_in_order_from_one_diagnosis(client, diagnose_calls, attempt_url):
    client.post(f"{attempt_url}/hints", json={"level": 1})
    client.post(f"{attempt_url}/hints", json={"level": 2})

    assert client.get(attempt_url).json()["opened_hints"] == ["pattern", "bug"]
    error = "IndexError: list index out of range"
    assert diagnose_calls == [(CRASHING_CODE, "nums = []", "0", error)]


def test_later_hints_cannot_be_opened_early(client, diagnose_calls, attempt_url):
    response = client.post(f"{attempt_url}/hints", json={"level": 3})

    assert response.status_code == 409


def test_unopened_hints_and_analysis_are_not_sent(client, diagnose_calls, attempt_url):
    response = client.post(f"{attempt_url}/hints", json={"level": 1})

    assert response.json()["opened_hints"] == ["pattern"]
    assert "analysis" not in response.json()
    assert response.json()["closeness"]["score"] == 91
    assert '"fix"' not in response.text
