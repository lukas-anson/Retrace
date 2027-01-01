import asyncio

import pytest

from app import visualization_builds
from app.llm import visualization
from app.llm.schemas import KeyStep, LineNote, Structure, VisualizationPlan
from app.visualization_builds import join_build

CODE = """\
class Solution:
    def total(self, nums):
        result = 0
        for num in nums:
            result = num
        return result"""


def make_plan(result_note):
    notes = {3: "Starts at {result}.", 5: result_note, 6: "Done."}
    line_notes = [
        LineNote(line=line, note=note, if_true=None, if_false=None)
        for line, note in notes.items()
    ]
    loop = LineNote(line=4, note="Loops.", if_true="Got {num}.", if_false="Finished.")
    return VisualizationPlan(
        analysis="secret analysis",
        structure=Structure(
            view="array",
            source="nums",
            current=[],
            visited=None,
            frontier=None,
            window=[],
        ),
        line_notes=[*line_notes, loop],
        key_steps=[KeyStep(step=6, note="The first total is lost.")],
        bug_step=6,
    )


@pytest.fixture
def prompts(monkeypatch):
    prompts = []
    replies = [make_plan("Now {missing}."), make_plan("Now {result}.")]

    async def fake_ask_claude(prompt, options):
        prompts.append(prompt)
        return replies[len(prompts) - 1].model_dump_json()

    monkeypatch.setattr(visualization, "ask_claude", fake_ask_claude)
    return prompts


@pytest.fixture
def attempt_url(client):
    attempt = {"code": CODE, "test_input": "nums = [3, 4]", "expected": "7"}
    return f"/api/attempts/{client.post('/api/attempts', json=attempt).json()['id']}"


def test_a_checked_plan_explains_every_step_and_is_saved(client, prompts, attempt_url):
    assert client.get(attempt_url).json()["visualization_status"] == "none"

    response = client.post(f"{attempt_url}/visualization")

    assert response.json()["notes"] == [
        "Calls total(nums = [3, 4]).",
        "Starts at 0.",
        "Got 3.",
        "Now 3.",
        "Got 4.",
        "The first total is lost.",
        "Finished.",
        "Done. Returns 4.",
    ]
    assert "secret analysis" not in response.text
    assert client.post(f"{attempt_url}/visualization").json() == response.json()
    assert client.get(attempt_url).json()["visualization_status"] == "ready"
    assert len(prompts) == 2
    assert "the note for line 5 can't use {missing}" in prompts[1]


def test_requests_for_the_same_attempt_share_one_build(monkeypatch):
    started = []

    async def fake_build(*details):
        started.append(details)
        await asyncio.sleep(0)
        return "recording", "plan"

    async def ask_twice():
        return await asyncio.gather(*(join_build(1, "code") for _ in range(2)))

    monkeypatch.setattr(visualization_builds, "build", fake_build)

    assert asyncio.run(ask_twice()) == [("recording", "plan")] * 2
    assert started == [("code",)]
    assert not visualization_builds.is_building(1)
