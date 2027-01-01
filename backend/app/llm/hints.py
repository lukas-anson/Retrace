import asyncio

from claude_agent_sdk import ClaudeAgentOptions, ResultMessage, query
from pydantic import ValidationError

from app.llm.prompts.first_hint_prompt import (
    FIRST_HINT_PROMPT,
    build_first_hint_prompt,
)
from app.llm.prompts.hint_prompt import SYSTEM_PROMPT, build_user_prompt
from app.llm.prompts.repair_prompt import build_repair_prompt
from app.llm.schemas import Diagnosis, MistakeType

OPTIONS = ClaudeAgentOptions(
    model="sonnet", system_prompt=SYSTEM_PROMPT, tools=[], setting_sources=[]
)

FIRST_HINT_OPTIONS = ClaudeAgentOptions(
    model="sonnet", system_prompt=FIRST_HINT_PROMPT, tools=[], setting_sources=[]
)


async def ask_claude(prompt: str, options: ClaudeAgentOptions = OPTIONS) -> str:
    reply = None
    async for message in query(prompt=prompt, options=options):
        if isinstance(message, ResultMessage):
            if message.is_error:
                raise RuntimeError(f"Claude call failed: {message.subtype}")
            reply = message.result
    if reply is None:
        raise RuntimeError("Claude returned no result")
    return reply


async def write_diagnosis(
    code: str, test_input: str, expected: str, actual: str
) -> Diagnosis:
    prompt = build_user_prompt(code, test_input, expected, actual)
    reply = await ask_claude(prompt)
    try:
        return Diagnosis.model_validate_json(reply)
    except ValidationError as error:
        repair_prompt = build_repair_prompt(prompt, reply, str(error))
        repaired_reply = await ask_claude(repair_prompt)
        return Diagnosis.model_validate_json(repaired_reply)


async def diagnose(code: str, test_input: str, expected: str, actual: str) -> Diagnosis:
    diagnosis = await write_diagnosis(code, test_input, expected, actual)
    if diagnosis.mistake_type == MistakeType.NONE:
        return diagnosis

    # Whoever finds the bug tends to give it away in the first hint, so a separate call
    # with one job rewrites it.
    draft, *later_hints = diagnosis.hints
    first_hint = await ask_claude(
        build_first_hint_prompt(diagnosis.analysis, draft), FIRST_HINT_OPTIONS
    )
    return diagnosis.model_copy(update={"hints": (first_hint.strip(), *later_hints)})


SAMPLE_CODE = """\
def lengthOfLongestSubstring(self, s):
    seen = {}
    left = best = 0
    for right, ch in enumerate(s):
        if ch in seen:
            left = seen[ch] + 1
        seen[ch] = right
        best = max(best, right - left + 1)
    return best
"""

SAMPLE_TEST_INPUT = "abba"

if __name__ == "__main__":
    print(
        asyncio.run(diagnose(SAMPLE_CODE, SAMPLE_TEST_INPUT, expected="2", actual="3"))
    )
