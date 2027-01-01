import json
import subprocess
from dataclasses import dataclass
from uuid import uuid4

from app.recording import Recording

IMAGE = "retrace-runner"
TIME_LIMIT_SECONDS = 5
DOCKER_FAILED = 125
KILLED = 137

LIMITS = [
    "--network=none",
    "--memory=256m",
    "--memory-swap=256m",
    "--cpus=1",
    "--pids-limit=64",
    "--read-only",
    "--cap-drop=ALL",
    "--user=nobody",
]


class SandboxError(Exception):
    """The code was stopped before the runner could report a result."""


@dataclass
class RunResult:
    output: str | None
    error: str | None


def run_code(code: str, test_input: str) -> RunResult:
    try:
        reply = run_container(code, test_input, should_record=False)
    except SandboxError as error:
        return RunResult(None, str(error))
    return RunResult(**json.loads(reply))


def record_code(code: str, test_input: str) -> Recording:
    return Recording.model_validate_json(
        run_container(code, test_input, should_record=True)
    )


def run_container(code: str, test_input: str, should_record: bool) -> str:
    container = f"retrace-run-{uuid4()}"
    command = ["docker", "run", "--rm", "-i", f"--name={container}", *LIMITS, IMAGE]
    request = {"code": code, "test_input": test_input, "should_record": should_record}

    try:
        process = subprocess.run(
            command,
            input=json.dumps(request),
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=TIME_LIMIT_SECONDS,
            check=False,
        )
    except subprocess.TimeoutExpired as error:
        # The timeout only stops the docker command, not the container it started.
        subprocess.run(["docker", "kill", container], capture_output=True, check=False)
        raise SandboxError("Time Limit Exceeded") from error

    if process.returncode == DOCKER_FAILED:
        raise RuntimeError(f"Docker couldn't start {IMAGE}. Has the image been built?")
    if process.returncode == KILLED:
        raise SandboxError("Ran out of memory")
    if not process.stdout:
        raise SandboxError("The code exited before returning an answer")

    return process.stdout
