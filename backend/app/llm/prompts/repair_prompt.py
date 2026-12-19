def build_repair_prompt(original_prompt: str, rejected_reply: str, error: str) -> str:
    return f"""\
{original_prompt}
You already answered this, but your reply was rejected because it did not match \
the required format.

<rejected_reply>
{rejected_reply}
</rejected_reply>

<error>
{error}
</error>

Reply again in the required format with the error fixed.
"""
