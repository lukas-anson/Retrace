from pydantic import BaseModel

from app.llm.schemas import Approach, CodeState

APPROACH_SCORES = {
    Approach.WRONG: 20,
    Approach.PARTIAL: 50,
    Approach.SLOW: 70,
    Approach.RIGHT: 100,
}
CODE_SCORES = {
    CodeState.MOSTLY_WRONG: 10,
    CodeState.SEVERAL_FIXES: 40,
    CodeState.ONE_FIX: 70,
    CodeState.CORRECT: 100,
}
# Finding the idea is the harder part of these problems, so it counts for more.
APPROACH_WEIGHT = 0.7


class Closeness(BaseModel):
    score: int
    approach: Approach
    code: CodeState


def score_closeness(approach: Approach, code: CodeState) -> Closeness:
    score = (
        APPROACH_WEIGHT * APPROACH_SCORES[approach]
        + (1 - APPROACH_WEIGHT) * CODE_SCORES[code]
    )
    return Closeness(score=round(score), approach=approach, code=code)
