import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db import engine, get_session
from app.main import app


@pytest.fixture
def client():
    with engine.connect() as connection:
        transaction = connection.begin()
        with Session(connection, join_transaction_mode="create_savepoint") as session:
            app.dependency_overrides[get_session] = lambda: session
            yield TestClient(app)
            app.dependency_overrides.clear()
        transaction.rollback()


def test_saved_attempt_can_be_loaded(client):
    code = "class Solution:\n    def add_one(self, n):\n        return n + 1"
    attempt = {"code": code, "test_input": "n = 2", "expected": "4"}

    created = client.post("/api/attempts", json=attempt)
    loaded = client.get(f"/api/attempts/{created.json()['id']}")

    assert created.status_code == 201
    assert loaded.status_code == 200
    assert loaded.json() == created.json()
    assert loaded.json()["code"] == code
    assert loaded.json()["actual"] == "3"


def test_missing_attempt_returns_404(client):
    response = client.get("/api/attempts/0")

    assert response.status_code == 404
