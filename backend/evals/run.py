import asyncio

from app.llm.hint import get_hint
from evals.cases import CASES, Case


async def run_case(case: Case) -> bool:
    hint = await get_hint(
        case.code, case.test_input, case.expected, case.actual, level=1
    )
    if hint.mistake_type != case.mistake_type:
        print(f"WRONG {case.name}")
        print(f"  expected: {case.mistake_type}, got: {hint.mistake_type}")
        print(f"  analysis: {hint.analysis}")
        return False
    print(f"RIGHT {case.name}: {hint.mistake_type}")
    return True


async def main() -> None:
    results = [await run_case(case) for case in CASES]
    print(f"{sum(results)}/{len(results)}")


if __name__ == "__main__":
    asyncio.run(main())
