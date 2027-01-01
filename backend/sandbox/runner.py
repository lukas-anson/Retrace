import contextlib
import json
import sys
from collections.abc import Callable

from recorder import FILENAME, Recorder, StepLimitReached

PRELUDE = """
import bisect, collections, functools, heapq, itertools, math
from typing import *
from collections import *
"""


def load_function(code: str) -> Callable:
    namespace = {}
    exec(PRELUDE, namespace)  # noqa: S102
    exec(compile(code, FILENAME, "exec"), namespace)  # noqa: S102

    solution = namespace.get("Solution")
    if solution is None:
        raise ValueError("The code has no class called Solution")

    methods = []
    for name, value in vars(solution).items():
        if callable(value) and not name.startswith("_"):
            methods.append(name)
    if not methods:
        raise ValueError("The Solution class has no methods")

    return getattr(solution(), methods[0])


def collect(*args, **kwargs) -> list:
    return [*args, *kwargs.values()]


def parse_input(text: str) -> list:
    names = {"collect": collect, "true": True, "false": False, "null": None}
    try:
        return eval(f"collect({text})", names)
    except SyntaxError:
        # NeetCode shows one argument per line, with no commas between them.
        arguments = ",".join(text.splitlines())
        return eval(f"collect({arguments})", names)


def run(code: str, test_input: str) -> dict[str, str | None]:
    try:
        function = load_function(code)
        result = function(*parse_input(test_input))
        return {"output": json.dumps(result), "error": None}
    except Exception as error:  # noqa: BLE001
        return {"output": None, "error": f"{type(error).__name__}: {error}"}


def record(code: str, test_input: str) -> dict[str, list | bool]:
    recorder = Recorder(code)
    is_complete = True
    try:
        recorder.run(load_function(code), parse_input(test_input))
    except StepLimitReached:
        is_complete = False
    except Exception as error:  # noqa: BLE001
        print(f"The code failed: {error}", file=sys.stderr)
    return {"steps": recorder.steps, "is_complete": is_complete}


def main() -> None:
    request = json.load(sys.stdin)
    with contextlib.redirect_stdout(sys.stderr):
        action = record if request["should_record"] else run
        result = action(request["code"], request["test_input"])
    print(json.dumps(result))


if __name__ == "__main__":
    main()
