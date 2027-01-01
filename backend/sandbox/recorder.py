import ast
import collections
import sys
from collections.abc import Callable
from types import FrameType

from nodes import describe_nodes, is_node, label

FILENAME = "solution.py"
MAX_STEPS = 500
# Every step stores the whole stack, so endless recursion would fill megabytes.
MAX_CALLS = 50
MAX_ITEMS = 100
MAX_TEXT_LENGTH = 200
MAX_DEPTH = 5

SEQUENCES = (list, tuple, set, frozenset, collections.deque)


# Not an Exception, so a student's "except Exception" can't catch it.
class StepLimitReached(BaseException):
    pass


def encode(value: object, depth: int = 0) -> object:
    """Copy a value into JSON, so later changes to it don't alter earlier steps."""
    if value is None or isinstance(value, bool | int | str):
        return value
    if is_node(value):
        return {"node": label(value)}
    if depth < MAX_DEPTH:
        if isinstance(value, SEQUENCES):
            return [encode(item, depth + 1) for item in list(value)[:MAX_ITEMS]]
        if isinstance(value, dict):
            entries = list(value.items())[:MAX_ITEMS]
            return {
                "entries": [
                    [encode(key, depth + 1), encode(item, depth + 1)]
                    for key, item in entries
                ]
            }
    return {"text": repr(value)[:MAX_TEXT_LENGTH]}


def describe(value: object) -> dict:
    text = repr(value)
    if len(text) > MAX_TEXT_LENGTH:
        text = text[:MAX_TEXT_LENGTH] + "…"
    return {"type": type(value).__name__, "text": text, "value": encode(value)}


def find_branches(code: str) -> dict[int, range]:
    """Map each if, while and for line to the lines that run when it goes inside."""
    branches = {}
    for node in ast.walk(ast.parse(code)):
        if isinstance(node, ast.If | ast.While | ast.For):
            branches[node.lineno] = range(
                node.body[0].lineno, node.body[-1].end_lineno + 1
            )
    return branches


def find_return_lines(code: str) -> set[int]:
    return {
        node.lineno
        for node in ast.walk(ast.parse(code))
        if isinstance(node, ast.Return)
    }


class Recorder:
    def __init__(self, code: str) -> None:
        self.steps = []
        self.branches = find_branches(code)
        self.return_lines = find_return_lines(code)
        self.calls = []
        self.call_count = 0
        self.raised = None
        self.raised_step = None

    def run(self, function: Callable, arguments: list) -> object:
        sys.settrace(self.trace)
        try:
            return function(*arguments)
        except Exception as error:
            if error is self.raised:
                self.steps.append(self.raised_step)
            raise
        finally:
            sys.settrace(None)

    def trace(self, frame: FrameType, event: str, argument: object) -> Callable | None:
        is_student_code = frame.f_code.co_filename == FILENAME
        # Names like <lambda> and <genexpr> would show up as calls the student never wrote.
        if not is_student_code or frame.f_code.co_name.startswith("<"):
            return None

        if event == "call":
            self.call_count += 1
            self.calls.append(
                {
                    "id": self.call_count,
                    "frame": frame,
                    "line": frame.f_lineno,
                    "started_line": None,
                    "is_raising": False,
                }
            )
            self.record("call", frame.f_lineno)
        elif event == "line":
            self.on_line(frame.f_lineno)
        elif event == "exception":
            self.on_exception(argument[1])
        elif event == "return":
            self.on_return(argument)
        return self.trace

    def on_line(self, next_line: int) -> None:
        # Python reports a line before running it, so its effect is known at the next one.
        call = self.calls[-1]
        finished_line = call["started_line"]
        # Python reports "return a() and b()" once for each part, but it's one step.
        if finished_line == next_line and finished_line in self.return_lines:
            return
        if finished_line is not None:
            self.record(
                "line", finished_line, taken=self.taken(finished_line, next_line)
            )
        call.update(started_line=next_line, line=next_line, is_raising=False)

    def on_exception(self, error: BaseException) -> None:
        call = self.calls[-1]
        call["is_raising"] = True
        if error is not self.raised:
            self.raised = error
            message = f"{type(error).__name__}: {error}"
            self.raised_step = self.build_step("error", call["line"], error=message)

    def on_return(self, value: object) -> None:
        call = self.calls[-1]
        if not call["is_raising"]:
            self.record("return", call["line"], returned=describe(value))
        self.calls.pop()

    def taken(self, line: int, next_line: int) -> bool | None:
        if line not in self.branches:
            return None
        return next_line != line and next_line in self.branches[line]

    def record(self, event: str, line: int, **details: object) -> None:
        if len(self.steps) == MAX_STEPS or len(self.calls) > MAX_CALLS:
            raise StepLimitReached
        self.steps.append(self.build_step(event, line, **details))

    def build_step(
        self,
        event: str,
        line: int,
        taken: bool | None = None,
        returned: dict | None = None,
        error: str | None = None,
    ) -> dict:
        stack = [
            {
                "id": call["id"],
                "function": call["frame"].f_code.co_name,
                "line": call["line"],
                "variables": self.read_variables(call["frame"]),
            }
            for call in self.calls
        ]
        return {
            "event": event,
            "line": line,
            "taken": taken,
            "returned": returned,
            "error": error,
            "stack": stack,
            # Read last, because reading the variables can discover new nodes.
            "nodes": describe_nodes(),
        }

    def read_variables(self, frame: FrameType) -> dict[str, dict]:
        variables = {}
        for name, value in frame.f_locals.items():
            if name == "self":
                for attribute, attribute_value in vars(value).items():
                    variables[f"self.{attribute}"] = describe(attribute_value)
            elif not callable(value):
                variables[name] = describe(value)
        return variables
