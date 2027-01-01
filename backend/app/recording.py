from typing import Any, Literal

from pydantic import BaseModel


class Variable(BaseModel):
    type: str
    text: str
    value: Any


class Call(BaseModel):
    id: int
    function: str
    line: int
    variables: dict[str, Variable]


class Step(BaseModel):
    event: Literal["call", "line", "return", "error"]
    line: int
    # Whether an if, while or for line went inside. None on any other line.
    taken: bool | None
    returned: Variable | None
    error: str | None
    # Every call still running, oldest first.
    stack: list[Call]


class Recording(BaseModel):
    steps: list[Step]
    is_complete: bool
