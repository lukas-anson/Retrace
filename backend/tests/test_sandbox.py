from app import sandbox
from app.sandbox import run_code


def solution(body: str) -> str:
    return f"class Solution:\n    def solve(self, n):\n        {body}"


def test_infinite_loop_is_stopped(monkeypatch):
    monkeypatch.setattr(sandbox, "TIME_LIMIT_SECONDS", 2)

    result = run_code(solution("while True: pass"), "1")

    assert result.output is None
    assert result.error == "Stopped after 2 seconds"


def test_running_out_of_memory_is_reported():
    result = run_code(solution("return len('x' * n)"), "10**9")

    assert result.output is None
    assert result.error == "Ran out of memory"


def test_code_cannot_reach_the_network():
    body = "import socket; socket.create_connection(('1.1.1.1', 443), timeout=2)"

    result = run_code(solution(body), "1")

    assert result.output is None
    assert "Network unreachable" in result.error
