from app.llm.notes import find_note_errors
from app.llm.schemas import VisualizationPlan
from app.recording import Recording

ARRAY_TYPES = {"list", "str", "tuple"}


def collect_types(recording: Recording) -> dict[str, set[str]]:
    types = {}
    for step in recording.steps:
        for name, variable in step.stack[-1].variables.items():
            types.setdefault(name, set()).add(variable.type)
    return types


def find_plan_errors(plan: VisualizationPlan, recording: Recording) -> list[str]:
    types = collect_types(recording)
    structure = plan.structure
    indexes = [*structure.current, *structure.window]
    errors = []

    for name in [structure.source, structure.visited, structure.frontier, *indexes]:
        if name is not None and name not in types:
            errors.append(f"{name} is not one of the variables")

    if structure.view == "array":
        if not types.get(structure.source, set()) & ARRAY_TYPES:
            errors.append(f"source {structure.source} is not a list, str or tuple")
        for name in indexes:
            if name in types and "int" not in types[name]:
                errors.append(f"{name} is not an int, so it can't be an index")

    step_count = len(recording.steps)
    key_steps = [key_step.step for key_step in plan.key_steps]
    for number in key_steps:
        if not 1 <= number <= step_count:
            errors.append(f"key step {number} is not between 1 and {step_count}")
    if plan.bug_step is not None and plan.bug_step not in key_steps:
        errors.append(f"bug_step {plan.bug_step} is missing from key_steps")

    return errors + find_note_errors(plan, recording)
