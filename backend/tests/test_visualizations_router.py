import pytest

from app.llm import visualization
from app.llm.schemas import Diagnosis, KeyStep, LineNote, Structure, VisualizationPlan
from app.routers import hints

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

    async def fake_diagnose(*args):
        return Diagnosis(analysis="", mistake_type="state_update", hints=("", "", ""))

    async def fake_ask_claude(prompt, options):
        prompts.append(prompt)
        return replies[len(prompts) - 1].model_dump_json()

    monkeypatch.setattr(hints, "diagnose", fake_diagnose)
    monkeypatch.setattr(visualization, "ask_claude", fake_ask_claude)
    return prompts


@pytest.fixture
def attempt_url(client):
    attempt = {"code": CODE, "test_input": "nums = [3, 4]", "expected": "7"}
    return f"/api/attempts/{client.post('/api/attempts', json=attempt).json()['id']}"


def test_a_checked_plan_explains_every_step_and_is_saved(client, prompts, attempt_url):
    for level in (1, 2):
        client.post(f"{attempt_url}/hints", json={"level": level})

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
    assert len(prompts) == 2
    assert "the note for line 5 can't use {missing}" in prompts[1]


def test_it_stays_locked_until_the_second_hint(client, prompts, attempt_url):
    client.post(f"{attempt_url}/hints", json={"level": 1})

    assert client.post(f"{attempt_url}/visualization").status_code == 409
    assert prompts == []
