import json
import subprocess
from dataclasses import dataclass
from uuid import uuid4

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


@dataclass
class RunResult:
    output: str | None
    error: str | None


def run_code(code: str, test_input: str) -> RunResult:
    container = f"retrace-run-{uuid4()}"
    command = ["docker", "run", "--rm", "-i", f"--name={container}", *LIMITS, IMAGE]
    request = json.dumps({"code": code, "test_input": test_input})

    try:
        process = subprocess.run(
            command,
            input=request,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=TIME_LIMIT_SECONDS,
            check=False,
        )
    except subprocess.TimeoutExpired:
        # The timeout only stops the docker command, not the container it started.
        subprocess.run(["docker", "kill", container], capture_output=True, check=False)
        return RunResult(None, f"Stopped after {TIME_LIMIT_SECONDS} seconds")

    if process.returncode == DOCKER_FAILED:
        raise RuntimeError(f"Docker couldn't start {IMAGE}. Has the image been built?")
    if process.returncode == KILLED:
        return RunResult(None, "Ran out of memory")
    if not process.stdout:
        return RunResult(None, "The code exited before returning an answer")

    return RunResult(**json.loads(process.stdout))
