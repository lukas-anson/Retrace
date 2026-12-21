# Retrace backend

Python 3.12 + FastAPI + SQLAlchemy 2 + Alembic, managed with [uv](https://docs.astral.sh/uv/). Run these from `backend/`, with Postgres running and a `.env` in the repo root (see the [main README](../README.md#run-it-locally)).

```bash
uv run uvicorn app.main:app --reload   # http://localhost:8000/docs
uv run pytest                          # needs Postgres running
uv run ruff check .                    # lint
uv run black .                         # format
```

## Where things live

- `app/config.py`: settings, read from environment variables or the root `.env`. A missing value stops the app at startup.
- `app/db.py`: the engine, the `Base` class for models and `SessionDep`, which gives a route its database session. Routes commit explicitly.
- `app/main.py`: the app, its routers and a health check that queries the database.
- `app/routers/`: the API routes, one file per resource. `hints.py` returns a hint without Claude's analysis.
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
