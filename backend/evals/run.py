import asyncio

from app.llm.hints import diagnose
from evals.cases import CASES, HELD_OUT_CASES, Case


async def run_case(case: Case) -> bool:
    diagnosis = await diagnose(case.code, case.test_input, case.expected, case.actual)
    if diagnosis.mistake_type != case.mistake_type:
        print(f"WRONG {case.name}")
        print(f"  expected: {case.mistake_type}, got: {diagnosis.mistake_type}")
        print(f"  analysis: {diagnosis.analysis}")
        return False
    print(f"RIGHT {case.name}: {diagnosis.mistake_type}")
    return True


async def main() -> None:
    for name, cases in [("tuned on", CASES), ("held out", HELD_OUT_CASES)]:
        results = [await run_case(case) for case in cases]
        print(f"{name}: {sum(results)}/{len(results)}")


if __name__ == "__main__":
    asyncio.run(main())
