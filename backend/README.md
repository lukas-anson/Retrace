# Retrace backend

Python 3.12 + FastAPI + SQLAlchemy 2 + Alembic, managed with [uv](https://docs.astral.sh/uv/). Run these from `backend/`, with Postgres running and a `.env` in the repo root (see the [main README](../README.md#run-it-locally)).

```bash
uv run uvicorn app.main:app --reload   # http://localhost:8000/docs
uv run pytest                          # needs Postgres running and the runner image built
uv run ruff check .                    # lint
uv run black .                         # format
```

## Where things live

- `app/config.py`: settings, read from environment variables or the root `.env`. A missing value stops the app at startup.
- `app/db.py`: the engine, the `Base` class for models and `SessionDep`, which gives a route its database session. Routes commit explicitly.
- `app/main.py`: the app, its routers and a health check that queries the database.
- `app/routers/`: the API routes, one file per resource. `hints.py` diagnoses an attempt once, saves the result and sends only the hints that have been opened. `chat.py` streams the coach's reply, then saves both messages. `visualizations.py` records the code, has Claude plan the visualization once, and saves both.
- `app/visualization_builds.py`: the builds in progress, so two requests for one attempt share the same build.
- `app/closeness.py`: turns Claude's labels for the approach and the code into a score.
- `app/llm/`: the calls to Claude, their prompts and the schemas for their replies.
- `evals/`: checks that score the prompts with real calls to Claude. For example, `uv run python -m evals.check_chat` tries to make the coach leak.
- `app/sandbox.py`: runs submitted code in a locked-down container and returns its output or error, or a recording of every step.
- `sandbox/`: the image for that container. `conversion.py` turns LeetCode inputs such as `[1,2,3]` into trees, linked lists and graphs, and answers back into lists. Rebuild it after changing any file in it: `docker build -t retrace-runner sandbox`.
- `migrations/`: Alembic.

## Changing the database

1. Add or edit a model that extends `Base`.
2. Import its module in `migrations/env.py`. Alembic can't see models that were never imported.
3. Generate a migration, read it, then apply it:

```bash
uv run alembic revision --autogenerate -m "add attempts"
uv run alembic upgrade head
```

CI runs `alembic check`, which fails if a model changed without a migration.

## Changing Postgres settings

If port 5432 is taken, change both `POSTGRES_PORT` and the port in `DATABASE_URL` in `.env`.

```bash
docker compose exec db psql -U retrace   # open a SQL shell
docker compose down                      # stop; add -v to also delete the data
```
