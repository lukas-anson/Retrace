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
    assert loaded.json()["title"] == "Add One"


def test_missing_attempt_returns_404(client):
    response = client.get("/api/attempts/0")

    assert response.status_code == 404


def test_attempts_are_listed_newest_first(client):
    for name in ("isValidBST", "twoSum"):
        code = f"class Solution:\n    def {name}(self, n):\n        return n"
        attempt = {"code": code, "test_input": "1", "expected": "2"}
        client.post("/api/attempts", json=attempt)

    titles = [attempt["title"] for attempt in client.get("/api/attempts").json()]

    assert titles[:2] == ["Two Sum", "Is Valid BST"]
