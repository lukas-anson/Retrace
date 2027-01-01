import re

from app.llm.schemas import LineNote, VisualizationPlan
from app.recording import Recording, Step

PLACEHOLDER = re.compile(r"\{([A-Za-z_][\w.]*)\}")


def choose_template(line_note: LineNote, step: Step) -> str:
    if step.taken is None:
        return line_note.note
    return (line_note.if_true if step.taken else line_note.if_false) or line_note.note


def find_unknown_names(template: str, step: Step) -> list[str]:
    known = {*step.stack[-1].variables}
    if step.returned:
        known.add("returned")
    return [name for name in PLACEHOLDER.findall(template) if name not in known]


def fill(template: str, step: Step) -> str:
    values = {name: item.text for name, item in step.stack[-1].variables.items()}
    if step.returned:
        values["returned"] = step.returned.text
    return PLACEHOLDER.sub(lambda match: values[match.group(1)], template)


def explain_step(step: Step, line_notes: dict[int, LineNote]) -> str:
    call = step.stack[-1]
    if step.event == "call":
        arguments = ", ".join(
            f"{name} = {variable.text}" for name, variable in call.variables.items()
        )
        return f"Calls {call.function}({arguments})."
    if step.error:
        return f"Line {step.line} fails with {step.error}."

    template = choose_template(line_notes[step.line], step)
    note = fill(template, step)
    if step.returned and "{returned}" not in template:
        note += f" Returns {step.returned.text}."
    return note


def find_note_errors(plan: VisualizationPlan, recording: Recording) -> list[str]:
    line_notes = {line_note.line: line_note for line_note in plan.line_notes}
    errors = {}
    for step in recording.steps:
        if step.event not in ("line", "return"):
            continue
        if step.line not in line_notes:
            errors[f"line {step.line} ran but has no note"] = None
            continue
        template = choose_template(line_notes[step.line], step)
        for name in find_unknown_names(template, step):
            errors[f"the note for line {step.line} can't use {{{name}}}"] = None
    return list(errors)


def explain_steps(plan: VisualizationPlan, recording: Recording) -> list[str]:
    line_notes = {line_note.line: line_note for line_note in plan.line_notes}
    notes = [explain_step(step, line_notes) for step in recording.steps]
    for key_step in plan.key_steps:
        notes[key_step.step - 1] = key_step.note
    return notes
