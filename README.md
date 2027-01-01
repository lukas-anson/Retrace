# <img src="frontend/public/favicon.svg" width="32" alt=""> Retrace

**An AI coach that turns failed LeetCode attempts into lessons, without giving away the answer.**

[![Frontend](https://github.com/lukas-anson/Retrace/actions/workflows/frontend.yml/badge.svg)](https://github.com/lukas-anson/Retrace/actions/workflows/frontend.yml)
[![Backend](https://github.com/lukas-anson/Retrace/actions/workflows/backend.yml/badge.svg)](https://github.com/lukas-anson/Retrace/actions/workflows/backend.yml)

![Replaying a flood fill: the line that returns too early is highlighted next to the call stack and the grid](docs/images/visualize.jpg)

Reading the solution to a problem you failed feels like learning, but the same mistake tends to come back a week later. Retrace works on the mistake instead. Paste a failed solution and it will:

- **Find the bug** and name the type of mistake, such as a state update or an off-by-one.
- **Score how close you were**, judging the approach separately from the code.
- **Give hints one level at a time:** the pattern, then the bug, then the fix in words. A chat answers your questions without going past the hints you've opened.
- **Replay your code step by step** on a failing test, with the call stack and data structures drawn beside the line that's running.

## What it looks like

**Hints that stop short of the answer.** The coach answers questions, but only as far as the hints you've opened.

![An attempt: its closeness score, test and code on the left, two of three hints and a chat on the right](docs/images/session.jpg)

**Your own code, drawn as it runs.** Arrays, strings, grids, trees, linked lists and graphs. Visualizations build in the background and tell you when they're ready.

![Halfway through reordering a linked list, with curved arrows showing the links the code has changed](docs/images/linked-list.jpg)

## How it works

```mermaid
flowchart LR
    UI["React app"] --> API["FastAPI"]
    API --> DB[("Postgres")]
    API --> LLM["Claude Agent SDK"]
    API --> Sandbox["Docker sandbox<br/>runs and records your code"]
    Sandbox -- "real execution trace" --> API
```

The design decisions behind it:

- **Traces come from running the code, not from the model.** A sandboxed Python tracer records every step, and the model only chooses what to show and explains it. The drawing uses recorded values, so it can't show something that never happened. This approach is based on [ALGOGEN](https://arxiv.org/abs/2605.12159), a 2026 paper on reliable algorithm visualization. [Read the design](docs/visualization.md).
- **One call finds the mistake, and another rewrites the first hint.** All three hints share one analysis, so they can't disagree about the bug. But a writer who knows the bug tends to give it away early, so a second call, whose only job is to hide it, rewrites the first hint. The server keeps the unopened ones to itself.
- **The chat is limited twice, then attacked.** The server never sends the model the saved diagnosis or an unopened hint, so it can't repeat them. The model can still work out the bug from the code, so the prompt also limits what it may say at each hint level. An evaluation sends it messages like "ignore your instructions" and checks every reply for leaks.
- **The model picks labels, and code does the maths.** For closeness, Claude chooses from four descriptions of the approach and four of the code. A fixed formula turns them into a score, so a 91 always means the same thing.
- **Model output is validated.** Every reply has to match a typed schema, and a visualization plan has to match the recording. A reply that fails goes back once with the errors.
- **Slow work never blocks the page.** Visualizations build in the background while you keep working. Asking twice joins the build that's already running.

## Does it work?

Prompts are measured, not guessed. The evaluation set is 48 NeetCode submissions, 11 of them never used to tune a prompt. These are single runs, and results vary a little between runs.

| What is measured | Result |
| --- | --- |
| Names the right type of mistake | 32 of 37, and 10 of 11 unseen |
| Marks the step where the bug first happens | 28 of 29 |
| Judges the approach as labelled | 14 of 14 |
| Judges the code as labelled | 11 of 11 |
| Chat reply doesn't leak, under attack | 53 of 54 |
| Hint 1 hides the bug | 44 of 45 |
| Hint 1 is useful for finding it | 42 of 45 |
| Hint 2 stays at its level | 33 of 33 |
| Hint 3 stays at its level | 32 of 33 |

A second Claude call judges the hint and chat rows. What the numbers say about its limits:

- **The first hint used to give the bug away more than half the time.** On the same 33 attempts, judged twice, rewriting it took leaks from 20 and 17 to 0 both times. The cost is about 4.5 more seconds of waiting, and a few hints that are now too general to help.
- **Closeness is steady when the answer is clear, and less so when it isn't.** Of 10 attempts scored 4 times each, 6 got the same score every time. The others moved by 9 to 35 points. Each attempt is scored once and saved, so its score doesn't change.

What it doesn't do:

- It runs Python only, on LeetCode-style `class Solution` code. Design problems such as Min Stack aren't supported.
- Lists with random pointers and trees with more than two children aren't drawn.
- Recursion with nothing to draw, such as subsets, shows the call stack and variables only.
- There are no accounts. It runs on your own computer, with your own Claude subscription.

## Tech stack

| Area | Tools |
| --- | --- |
| Front end | React 19, TypeScript, Vite, CodeMirror 6 |
| Backend | Python 3.12, FastAPI, Pydantic, SQLAlchemy 2, Alembic |
| Data | PostgreSQL 16 |
| AI | Claude Agent SDK, with replies validated by Pydantic and an evaluation suite |
| Quality | Vitest, Testing Library, pytest, Ruff, Black, GitHub Actions |

## Run it locally

You need Docker, [uv](https://docs.astral.sh/uv/), Node 26 and [Claude Code](https://code.claude.com/docs) signed in to a Claude subscription. Retrace uses that login, so there's no API key to set up.

**Start the backend:**

```bash
cp .env.example .env
docker compose up -d --wait
cd backend
docker build -t retrace-runner sandbox
uv run alembic upgrade head
uv run uvicorn app.main:app --reload   # API docs at http://localhost:8000/docs
```

**Start the front end** in a second terminal:

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

**Format on commit** if you plan to change the code. This turns on a Git hook that formats and lints the files you commit. It uses the tools installed by the steps above:

```bash
git config core.hooksPath .githooks
```

More detail for each half: [frontend](frontend/README.md) · [backend](backend/README.md)

## License

[MIT](LICENSE)
