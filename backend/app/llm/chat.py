from collections.abc import AsyncIterator

from claude_agent_sdk import ClaudeAgentOptions, ResultMessage, StreamEvent, query


async def stream_reply(system_prompt: str, message: str) -> AsyncIterator[str]:
    options = ClaudeAgentOptions(
        model="sonnet",
        system_prompt=system_prompt,
        tools=[],
        setting_sources=[],
        include_partial_messages=True,
    )
    async for event in query(prompt=message, options=options):
        if isinstance(event, StreamEvent):
            delta = event.event.get("delta", {})
            if delta.get("type") == "text_delta":
                yield delta["text"]
        elif isinstance(event, ResultMessage) and event.is_error:
            raise RuntimeError(f"Claude call failed: {event.subtype}")
