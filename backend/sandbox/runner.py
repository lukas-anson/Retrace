import contextlib
import json
import sys
from collections.abc import Callable

PRELUDE = """
import bisect, collections, functools, heapq, itertools, math
from typing import *
from collections import *
"""


def load_function(code: str) -> Callable:
    namespace = {}
    exec(PRELUDE, namespace)  # noqa: S102
    exec(code, namespace)  # noqa: S102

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
    return eval(f"collect({text})", names)


def run(code: str, test_input: str) -> dict[str, str | None]:
    try:
        function = load_function(code)
        result = function(*parse_input(test_input))
        return {"output": json.dumps(result), "error": None}
    except Exception as error:  # noqa: BLE001
        return {"output": None, "error": f"{type(error).__name__}: {error}"}


def main() -> None:
    request = json.load(sys.stdin)
    with contextlib.redirect_stdout(sys.stderr):
        result = run(request["code"], request["test_input"])
    print(json.dumps(result))


if __name__ == "__main__":
    main()
