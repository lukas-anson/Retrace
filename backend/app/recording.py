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


class Node(BaseModel):
    value: str
    # The names of the nodes it points to, such as {"left": "node 9", "right": None}.
    # A graph node has one link per neighbor, such as "neighbors[0]".
    links: dict[str, str | None]


class Step(BaseModel):
    event: Literal["call", "line", "return", "error"]
    line: int
    # Whether an if, while or for line went inside. None on any other line.
    taken: bool | None
    returned: Variable | None
    error: str | None
    # Every call still running, oldest first.
    stack: list[Call]
    # Every tree, list or graph node by name, as it was at this step.
    nodes: dict[str, Node] = {}


class Recording(BaseModel):
    steps: list[Step]
    is_complete: bool
