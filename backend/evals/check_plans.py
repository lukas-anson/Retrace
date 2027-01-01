import asyncio

from app.llm.visualization import plan_visualization
from app.sandbox import record_code
from evals.cases import CASES, HELD_OUT_CASES, Case

MAX_CONCURRENT_CASES = 4


async def check_case(case: Case, semaphore: asyncio.Semaphore) -> bool:
    async with semaphore:
        recording = await asyncio.to_thread(record_code, case.code, case.test_input)
        plan = await plan_visualization(
            case.code, recording, case.expected, case.actual
        )
    is_right = plan.bug_step in case.bug_steps
    print("RIGHT" if is_right else "WRONG", case.name, plan.bug_step)
    if not is_right:
        print(f"  accepted: {case.bug_steps}")
        print(f"  analysis: {plan.analysis}")
    return is_right


async def main() -> None:
    semaphore = asyncio.Semaphore(MAX_CONCURRENT_CASES)
    cases = [case for case in CASES + HELD_OUT_CASES if case.bug_steps]
    results = await asyncio.gather(*(check_case(case, semaphore) for case in cases))
    print(f"bug step: {sum(results)}/{len(results)}")


if __name__ == "__main__":
    asyncio.run(main())
