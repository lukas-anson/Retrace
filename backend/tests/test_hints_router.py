from fastapi.testclient import TestClient

from app.llm.schemas import Hint
from app.main import app
from app.routers import hints

REQUEST = {"code": "c", "test_input": "1", "expected": "2", "actual": "3", "level": 1}


def test_hint_response_hides_the_analysis(monkeypatch):
    async def fake_get_hint(code, test_input, expected, actual, level):
        return Hint(analysis="line 6 is wrong", mistake_type="off_by_one", hint="h")

    monkeypatch.setattr(hints, "get_hint", fake_get_hint)

    response = TestClient(app).post("/api/hints", json=REQUEST)

    assert response.status_code == 200
    assert response.json() == {"mistake_type": "off_by_one", "hint": "h"}
