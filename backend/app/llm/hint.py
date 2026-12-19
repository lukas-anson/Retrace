import asyncio

from claude_agent_sdk import ClaudeAgentOptions, ResultMessage, query
from pydantic import ValidationError

from app.llm.prompts.hint_prompt import SYSTEM_PROMPT, build_user_prompt
from app.llm.prompts.repair_prompt import build_repair_prompt
from app.llm.schemas import Hint

OPTIONS = ClaudeAgentOptions(
    model="sonnet", system_prompt=SYSTEM_PROMPT, tools=[], setting_sources=[]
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


async def get_hint(
    code: str, test_input: str, expected: str, actual: str, level: int
) -> Hint:
    prompt = build_user_prompt(code, test_input, expected, actual, level)
    reply = await ask_claude(prompt)
    try:
        return Hint.model_validate_json(reply)
    except ValidationError as error:
        repair_prompt = build_repair_prompt(prompt, reply, str(error))
        repaired_reply = await ask_claude(repair_prompt)
        return Hint.model_validate_json(repaired_reply)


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
    hint = asyncio.run(
        get_hint(SAMPLE_CODE, SAMPLE_TEST_INPUT, expected="2", actual="3", level=1)
    )
    print(hint)
