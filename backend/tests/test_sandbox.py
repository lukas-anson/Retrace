from app import sandbox
from app.sandbox import record_code, run_code


def solution(body: str) -> str:
    return f"class Solution:\n    def solve(self, n):\n        {body}"


def test_infinite_loop_is_stopped(monkeypatch):
    monkeypatch.setattr(sandbox, "TIME_LIMIT_SECONDS", 1)

    result = run_code(solution("while True: pass"), "1")

    assert result.output is None
    assert result.error == "Time Limit Exceeded"


def test_running_out_of_memory_is_reported():
    result = run_code(solution("return len('x' * n)"), "10**9")

    assert result.output is None
    assert result.error == "Ran out of memory"


def test_code_cannot_reach_the_network():
    body = "import socket; socket.create_connection(('1.1.1.1', 443), timeout=2)"

    result = run_code(solution(body), "1")

    assert result.output is None
    assert "Network unreachable" in result.error


def test_input_can_have_one_argument_per_line():
    code = "class Solution:\n    def add(self, a, b):\n        return a + b"

    assert run_code(code, "a=[1]\nb=[2]").output == "[1, 2]"


def test_recording_keeps_each_line_and_its_variables():
    code = """\
class Solution:
    def total(self, nums):
        total = 0
        for num in nums:
            total += num
        return total
"""

    recording = record_code(code, "nums = [5, 7]")

    lines = [step for step in recording.steps if step.event == "line"]
    assert [(step.line, step.taken) for step in lines] == [
        (3, None),
        (4, True),
        (5, None),
        (4, True),
        (5, None),
        (4, False),
    ]
    totals = [step.stack[-1].variables["total"].text for step in lines]
    assert totals == ["0", "0", "5", "5", "12", "12"]
    assert recording.steps[-1].returned.text == "12"


def test_recording_ends_where_the_code_crashed():
    recording = record_code(solution("return n[3]"), "[1]")

    assert recording.steps[-1].event == "error"
    assert recording.steps[-1].error == "IndexError: list index out of range"


def test_recording_stops_an_infinite_loop():
    recording = record_code(solution("while True: n += 1"), "1")

    assert not recording.is_complete
    assert len(recording.steps) == 500


def test_recording_follows_tree_nodes():
    code = """\
class Solution:
    def prune(self, root: Optional[TreeNode]) -> Optional[TreeNode]:
        root.left = None
        return root
"""

    recording = record_code(code, "root = [2, 2, 3, null, 4]")

    start, *_, end = recording.steps
    assert start.nodes["node 2"].links == {"left": "node 2 #2", "right": "node 3"}
    assert start.nodes["node 2 #2"].links == {"left": None, "right": "node 4"}
    assert end.nodes["node 2"].links == {"left": None, "right": "node 3"}
    assert end.returned.text == "node 2"
    assert run_code(code, "root = [2, 2, 3, null, 4]").output == "[2, null, 3]"


def test_recording_stops_endless_recursion():
    recording = record_code(solution("return self.solve(n)"), "1")

    assert not recording.is_complete
    assert len(recording.steps[-1].stack) == 50


def test_recording_follows_a_linked_list_with_a_cycle():
    code = """\
class Solution:
    def second(self, head: Optional[ListNode]) -> Optional[ListNode]:
        return head.next
"""

    recording = record_code(code, "head = [5, 6], pos = 0")

    nodes = recording.steps[0].nodes
    assert nodes["node 5"].links == {"next": "node 6"}
    assert nodes["node 6"].links == {"next": "node 5"}
    assert run_code(code, "head = [5, 6]").output == "[6]"


def test_graph_nodes_are_built_from_an_adjacency_list():
    code = """\
class Solution:
    def same(self, node: Optional['Node']) -> Optional['Node']:
        return node
"""

    recording = record_code(code, "adjList = [[2], [1]]")

    assert recording.steps[0].nodes["node 1"].links == {"neighbors[0]": "node 2"}
    assert run_code(code, "adjList = [[2], [1]]").output == "[[2], [1]]"


def test_a_function_that_changes_its_input_returns_the_input():
    code = """\
class Solution:
    def reverse(self, nums: List[int]) -> None:
        nums.reverse()
"""

    assert run_code(code, "nums = [1, 2]").output == "[2, 1]"
