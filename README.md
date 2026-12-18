# retrace

## Local development

Requires Docker.

```bash
cp .env.example .env
docker compose up -d --wait   # starts Postgres 16 and waits until it is healthy
docker compose exec db psql -U retrace   # open a SQL shell
docker compose down           # stop; add -v to also delete the data volume
```

Postgres listens on `127.0.0.1:5432` only. Change `POSTGRES_PORT` in `.env` if that port is taken.
