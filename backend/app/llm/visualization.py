from claude_agent_sdk import ClaudeAgentOptions

from app.llm.hints import ask_claude
from app.llm.plan_checks import find_plan_errors
from app.llm.prompts.repair_prompt import build_repair_prompt
from app.llm.prompts.visualization_prompt import (
    SYSTEM_PROMPT,
    build_user_prompt,
    describe_steps,
    describe_variables,
)
from app.llm.schemas import VisualizationPlan
from app.recording import Recording

OPTIONS = ClaudeAgentOptions(
    model="sonnet", system_prompt=SYSTEM_PROMPT, tools=[], setting_sources=[]
)


def parse_plan(reply: str, recording: Recording) -> VisualizationPlan:
    plan = VisualizationPlan.model_validate_json(reply)
    errors = find_plan_errors(plan, recording)
    if errors:
        raise ValueError("\n".join(errors))
    return plan


async def plan_visualization(
    code: str, recording: Recording, expected: str, actual: str
) -> VisualizationPlan:
    prompt = build_user_prompt(
        code=code,
        variables=describe_variables(recording),
        trace=describe_steps(recording),
        expected=expected,
        actual=actual,
    )
    reply = await ask_claude(prompt, OPTIONS)
    try:
        return parse_plan(reply, recording)
    except ValueError as error:
        repair_prompt = build_repair_prompt(prompt, reply, str(error))
        repaired_reply = await ask_claude(repair_prompt, OPTIONS)
        return parse_plan(repaired_reply, recording)
