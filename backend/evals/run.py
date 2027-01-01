import asyncio

from app.llm.hints import diagnose
from evals.cases import CASES, HELD_OUT_CASES, Case

MAX_CONCURRENT_CASES = 6


async def run_case(case: Case, semaphore: asyncio.Semaphore) -> dict[str, bool]:
    async with semaphore:
        diagnosis = await diagnose(
            case.code, case.test_input, case.expected, case.actual
        )
    results = {"mistake type": diagnosis.mistake_type == case.mistake_type}
    if case.approaches:
        results["approach"] = diagnosis.approach in case.approaches
    if case.code_states:
        results["code"] = diagnosis.code in case.code_states

    if all(results.values()):
        print(f"RIGHT {case.name}: {diagnosis.mistake_type}")
    else:
        print(f"WRONG {case.name}")
        print(f"  expected: {case.mistake_type}, {case.approaches}, {case.code_states}")
        print(
            f"  got: {diagnosis.mistake_type}, {diagnosis.approach}, {diagnosis.code}"
        )
        print(f"  analysis: {diagnosis.analysis}")
    return results


async def main() -> None:
    semaphore = asyncio.Semaphore(MAX_CONCURRENT_CASES)
    for name, cases in [("tuned on", CASES), ("held out", HELD_OUT_CASES)]:
        results = await asyncio.gather(*(run_case(case, semaphore) for case in cases))
        for score in ("mistake type", "approach", "code"):
            scored = [result[score] for result in results if score in result]
            print(f"{name}, {score}: {sum(scored)}/{len(scored)}")


if __name__ == "__main__":
    asyncio.run(main())
