from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, ConfigDict


# Hint Schema
class MistakeType(StrEnum):
    WRONG_APPROACH = "wrong_approach"
    WRONG_DATA_STRUCTURE = "wrong_data_structure"
    OFF_BY_ONE = "off_by_one"
    MISSED_EDGE_CASE = "missed_edge_case"
    STATE_UPDATE = "state_update"
    INITIALIZATION = "initialization"
    TOO_SLOW = "too_slow"
    MISREAD = "misread"
    LOGIC_ERROR = "logic_error"
    NONE = "none"


class Diagnosis(BaseModel):
    analysis: str
    mistake_type: MistakeType
    hints: tuple[str, str, str]


# Chat Schema
class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    role: Literal["student", "coach"]
    text: str


# Visualization Schema
class Structure(BaseModel):
    view: Literal["tree", "graph", "grid", "linked_list", "array", "none"]
    source: str | None
    current: list[str]
    visited: str | None
    frontier: str | None
    window: list[str]


class LineNote(BaseModel):
    line: int
    note: str
    if_true: str | None
    if_false: str | None


class KeyStep(BaseModel):
    step: int
    note: str


class VisualizationPlan(BaseModel):
    analysis: str
    structure: Structure
    line_notes: list[LineNote]
    key_steps: list[KeyStep]
    bug_step: int | None
