# <img src="frontend/public/favicon.svg" width="32" alt=""> Retrace

**An AI coach that turns failed LeetCode attempts into lessons, without giving away the answer.**

[![Frontend](https://github.com/lukas-anson/Retrace/actions/workflows/frontend.yml/badge.svg)](https://github.com/lukas-anson/Retrace/actions/workflows/frontend.yml)
[![Backend](https://github.com/lukas-anson/Retrace/actions/workflows/backend.yml/badge.svg)](https://github.com/lukas-anson/Retrace/actions/workflows/backend.yml)

![Stepping through a failing test: the bug line is highlighted next to the call stack and a drawing of the sliding window](docs/images/visualize.png)

Reading the solution to a problem you failed feels like learning, but the same mistake tends to come back a week later. Retrace works on the mistake instead. When it's finished, you'll paste a failed solution and it will:

- **Find the bug** and name the type of mistake, such as a state update or an off-by-one.
- **Score how close you were**, judging the approach separately from the code.
- **Give hints one level at a time:** the pattern, then the bug, then the fix in words. A chat answers your questions without going past the hints you've opened.
- **Replay your code step by step** on a failing test, with the call stack and data structures drawn beside the line that's running.

> **Status:** in active development. The app is being built one working feature at a time. Today it runs a failed attempt in a sandbox, finds the mistake with Claude, opens three hints in order, answers questions in a streaming chat and replays code that uses arrays, strings or trees step by step. Evaluations score the hints, check the chat for leaks and test whether a visualization marks the right step as the bug. The screenshots show the interface design. See the [roadmap](#roadmap).

## The design

**Hints that stop short of the answer**

![A session: the annotated solution and its tests on the left, the coach with two of three hints open on the right](docs/images/session.png)

## How it will work

```mermaid
flowchart LR
    UI["React app"] --> API["FastAPI"]
    API --> DB[("Postgres")]
    API --> LLM["Claude Agent SDK"]
    API --> Sandbox["Docker sandbox<br/>runs and traces your code"]
    Sandbox -- "real execution trace" --> API
```

The design decisions behind it:

- **Traces come from running the code, not from the model.** A sandboxed Python tracer records every step, and the model only chooses what to show and explains it. The drawing uses recorded values, so it can't show something that never happened. This approach is based on [ALGOGEN](https://arxiv.org/abs/2605.12159), a 2026 paper on reliable algorithm visualization. [Read the design](docs/visualization.md).
- **The chat is limited twice, then attacked.** The server never sends the model the saved diagnosis or an unopened hint, so it can't repeat them. The model can still work out the bug from the code, so the prompt also limits what it may say at each hint level. An evaluation sends it messages like "ignore your instructions" and checks every reply for leaks.
- **Small model to classify, larger model to teach.** Sorting a mistake into a category is cheap and easy to measure. Writing a good hint is neither.
- **Prompts are measured, not guessed.** A hand-labelled set of real failed attempts scores each prompt change.
- **Model output is validated.** Every response has to match a typed schema before it reaches the database or the screen.
- **Slow work never blocks the page.** Visualizations build in the background while you keep working.

## Tech stack

| Area | Tools |
| --- | --- |
| Front end | React 19, TypeScript, Vite, CodeMirror 6 |
| Backend | Python 3.12, FastAPI, Pydantic, SQLAlchemy 2, Alembic |
| Data | PostgreSQL 16 |
| AI | Claude Agent SDK, with replies validated by Pydantic and an evaluation suite |
| Quality | Vitest, Testing Library, pytest, Ruff, Black, GitHub Actions |

## Roadmap

- [x] Interface design
- [x] Backend foundations: API, database, migrations and CI
- [x] Hint generation with mistake types, and an evaluation set to score it
- [x] Save attempts
- [x] Run the submitted code in a sandbox
- [x] Hints in the app, one level at a time
- [x] Coach chat that stays within the opened hints
- [x] Step-by-step visualizations for arrays, strings and trees
- [ ] Visualizations for grids, linked lists and graphs
- [ ] Closeness scores

## Run it locally

**Run the front end** (needs Node 26):

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

**Run the backend** (needs Docker and [uv](https://docs.astral.sh/uv/)). The front end needs it to save and load attempts:

```bash
cp .env.example .env
docker compose up -d --wait
cd backend
docker build -t retrace-runner sandbox
uv run alembic upgrade head
uv run uvicorn app.main:app --reload   # API docs at http://localhost:8000/docs
```

**Format on commit** (once per clone). This turns on a Git hook that formats and lints the files you commit. It uses the tools installed by the steps above:

```bash
git config core.hooksPath .githooks
```

More detail for each half: [frontend](frontend/README.md) · [backend](backend/README.md)

## License

[MIT](LICENSE)
