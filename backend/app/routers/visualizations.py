import asyncio

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.db import SessionDep
from app.llm.notes import explain_steps
from app.llm.schemas import Structure, VisualizationPlan
from app.llm.visualization import plan_visualization
from app.models import Attempt
from app.recording import Recording, Step
from app.sandbox import SandboxError, record_code

router = APIRouter(prefix="/api")

# The visualization marks where the code goes wrong, which is what the second hint says.
REQUIRED_LEVEL = 2


class VisualizationResponse(BaseModel):
    structure: Structure
    steps: list[Step]
    notes: list[str]
    key_steps: list[int]
    bug_step: int | None
    is_complete: bool


@router.post("/attempts/{attempt_id}/visualization")
async def visualize(attempt_id: int, session: SessionDep) -> VisualizationResponse:
    attempt = session.get(Attempt, attempt_id)
    if attempt is None:
        raise HTTPException(status_code=404, detail="Attempt not found")

    if attempt.opened_level < REQUIRED_LEVEL:
        raise HTTPException(status_code=409, detail="Open the second hint first")

    if attempt.plan is None:
        try:
            recording = await asyncio.to_thread(
                record_code, attempt.code, attempt.test_input
            )
        except SandboxError as error:
            raise HTTPException(status_code=422, detail=str(error)) from error
        if not recording.steps:
            raise HTTPException(status_code=422, detail="This code can't be recorded")

        plan = await plan_visualization(
            attempt.code, recording, attempt.expected, attempt.actual or attempt.error
        )
        attempt.recording = recording.model_dump(mode="json")
        attempt.plan = plan.model_dump(mode="json")
        session.commit()

    recording = Recording.model_validate(attempt.recording)
    plan = VisualizationPlan.model_validate(attempt.plan)
    return VisualizationResponse(
        structure=plan.structure,
        steps=recording.steps,
        notes=explain_steps(plan, recording),
        key_steps=[key_step.step for key_step in plan.key_steps],
        bug_step=plan.bug_step,
        is_complete=recording.is_complete,
    )
