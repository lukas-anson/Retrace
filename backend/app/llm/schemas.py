from enum import StrEnum
from typing import Literal, Self

from pydantic import BaseModel, ConfigDict, model_validator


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


class Approach(StrEnum):
    WRONG = "wrong"
    PARTIAL = "partial"
    SLOW = "slow"
    RIGHT = "right"


class CodeState(StrEnum):
    MOSTLY_WRONG = "mostly_wrong"
    SEVERAL_FIXES = "several_fixes"
    ONE_FIX = "one_fix"
    CORRECT = "correct"


# The approach has to agree with the mistake. Any other type is a slip in a usable idea.
APPROACHES_BY_MISTAKE = {
    MistakeType.NONE: {Approach.RIGHT},
    MistakeType.TOO_SLOW: {Approach.SLOW},
    MistakeType.WRONG_APPROACH: {Approach.WRONG, Approach.PARTIAL},
}
USABLE_APPROACHES = {Approach.PARTIAL, Approach.RIGHT}


class Diagnosis(BaseModel):
    analysis: str
    mistake_type: MistakeType
    approach: Approach
    code: CodeState
    hints: tuple[str, str, str]

    @model_validator(mode="after")
    def check_scores_match_the_mistake(self) -> Self:
        allowed = APPROACHES_BY_MISTAKE.get(self.mistake_type, USABLE_APPROACHES)
        if self.approach not in allowed:
            raise ValueError(
                f"approach can't be {self.approach} when mistake_type is "
                f"{self.mistake_type}. Use one of: {', '.join(sorted(allowed))}"
            )
        if self.mistake_type == MistakeType.NONE and self.code != CodeState.CORRECT:
            raise ValueError("code must be correct when mistake_type is none")
        return self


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
