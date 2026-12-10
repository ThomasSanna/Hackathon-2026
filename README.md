# FiereLink

Mobile-first tool to help volunteers organise Corsican fairs: programme and stands, volunteers, communication. See [doc/](doc/) for the challenge statement.

## Architecture

```text
.
├── back/                     FastAPI REST API (Python 3.13, uv)
│   ├── app/
│   │   ├── main.py           App factory: CORS, routers
│   │   ├── api/
│   │   │   ├── router.py     /api/v1 aggregator
│   │   │   ├── deps.py       Shared dependencies: DB session, current JWT subject
│   │   │   └── routes/       One module per resource (health.py for now)
│   │   ├── core/
│   │   │   ├── config.py     Settings from the environment / root .env
│   │   │   └── security.py   Password hashing (Argon2), JWT encode/decode
│   │   └── db/
│   │       ├── base.py       SQLAlchemy declarative base with naming convention
│   │       └── session.py    Engine and request-scoped session
│   ├── migrations/           Alembic environment, revisions in versions/
│   └── tests/                Pytest
├── front/fierelink/          Next.js PWA (React, TypeScript, Tailwind)
├── doc/                      Challenge material (contains personal data: keep private)
├── docker-compose.yml        db (PostgreSQL 18), back (:8000), front (:3000)
└── .github/workflows/ci.yml  Lint, types, migrations, tests, builds
```

API endpoints are versioned under `/api/v1`. Interactive docs are at `http://localhost:8000/docs` outside production.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/v1/health` | Liveness, no dependency |
| `GET /api/v1/health/ready` | Readiness, checks the database |

## Prerequisites

- Docker with Compose
- Node.js 22 and npm
- [uv](https://docs.astral.sh/uv/) (installs Python 3.13 itself)

## Setup

```bash
cp .env.example .env
```

Fill in `POSTGRES_PASSWORD` and `JWT_SECRET_KEY` (at least 32 characters):

```bash
python -c "import secrets; print(secrets.token_urlsafe(64))"
```

`.env` is git-ignored. Never commit it.

## Run everything with Docker

```bash
docker compose up --build
```

The API applies pending migrations on start-up. Ports are bound to `127.0.0.1` only.

## Local development

Database:

```bash
docker compose up -d db
```

API on `http://localhost:8000`, from `back/`:

```bash
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
```

Front on `http://localhost:3000`, from `front/fierelink/`:

```bash
npm ci
npm run dev
```

## Checks

Run before every commit, with the database up (`docker compose up -d db`):

```bash
npm run check
```

It runs ruff (lint and format), mypy (strict) and pytest on the back, then ESLint and TypeScript on the front. CI also builds the front and both Docker images.

## Database migrations

1. Declare models on `app.db.base.Base`, and make sure their modules are imported by `migrations/env.py` so autogenerate sees them.
2. Generate a revision, then review it before committing:

   ```bash
   cd back
   uv run alembic revision --autogenerate -m "short description"
   uv run alembic upgrade head
   ```

CI runs `alembic check` and fails if models and migrations diverge.
