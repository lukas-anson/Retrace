import asyncio

from app.llm.schemas import VisualizationPlan
from app.llm.visualization import plan_visualization
from app.recording import Recording
from app.sandbox import SandboxError, record_code

Build = tuple[Recording, VisualizationPlan]

# Kept in memory, so a restart forgets unfinished builds and they can be started again.
running_builds: dict[int, asyncio.Task[Build]] = {}


def is_building(attempt_id: int) -> bool:
    return attempt_id in running_builds


async def build(code: str, test_input: str, expected: str, actual: str) -> Build:
    recording = await asyncio.to_thread(record_code, code, test_input)
    if not recording.steps:
        raise SandboxError("This code can't be recorded")
    return recording, await plan_visualization(code, recording, expected, actual)


async def join_build(attempt_id: int, *details: str) -> Build:
    """Wait for this attempt's build, starting one only if none is running.

    Claude is slow, so a page that reloads joins the build it already started.
    """
    task = running_builds.get(attempt_id)
    if task is None:
        task = asyncio.create_task(build(*details))
        running_builds[attempt_id] = task
        task.add_done_callback(lambda _: running_builds.pop(attempt_id, None))
    return await asyncio.shield(task)
