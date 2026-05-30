# BookHunter

BookHunter is a cross-platform personal reading tracker for iOS and Android. It lets users save books they plan to read, mark books completed, view reading statistics, and compare ranking with other readers.

## Stack

- Mobile: Expo, React Native, TypeScript, Expo Router, TanStack Query, Zustand, SQLite-ready offline repository pattern.
- API: FastAPI, SQLAlchemy, Alembic, PostgreSQL, JWT access/refresh auth, Argon2 password hashing.
- Testing: Pytest for backend, Jest and React Native Testing Library tooling for mobile.
- Infrastructure: Docker Compose for API, PostgreSQL, and Redis, with GitHub Actions CI.

## Quick Start

Backend:

```bash
cd apps/api
python3 -m venv .venv
. .venv/bin/activate
pip install --index-url https://pypi.org/simple -e ".[dev]"
cp env.example .env
alembic upgrade head
uvicorn app.main:app --reload
```

API docs are available at `http://localhost:8000/docs`.

Mobile:

```bash
cd apps/mobile
npm install
cp env.example .env
npm test
npm run typecheck
npx expo start
```

Set `EXPO_PUBLIC_API_BASE_URL` for device builds, for example `http://<LAN_IP>:8000/api/v1`.

Docker:

```bash
docker compose up --build
```

## Development Process

Each milestone is implemented with TDD:

1. Define scope and acceptance criteria.
2. Write failing tests.
3. Implement the minimum production code.
4. Run focused tests and broader checks.
5. Perform senior self-review.
6. Refactor if needed.

## Production Notes

- Use managed PostgreSQL with automated backups and migration gates.
- Store JWT secrets in a secret manager, never in repository files.
- Put the API behind TLS and an ingress or load balancer with request limits.
- Use Redis for distributed auth rate limiting and future sync coordination.
- Emit JSON logs to a central log platform and add metrics for auth failures, sync failures, metadata fetch latency, and leaderboard query latency.