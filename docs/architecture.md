# BookHunter Architecture

BookHunter is split into a mobile client and an API backend. The mobile client owns UX, local cache, optimistic updates, and the sync outbox. The backend owns identity, authorization, authoritative book state, metadata ingestion, statistics, and leaderboard ranking.

## Boundaries

- `apps/mobile`: cross-platform app, offline read model, session persistence, user interaction.
- `apps/api`: REST API, PostgreSQL persistence, JWT authentication, metadata parsing, aggregation queries.
- PostgreSQL: source of truth for authenticated user data.
- SQLite on device: local cache and pending mutation outbox.

## Data Flow

1. User signs in and stores access/refresh tokens in secure storage.
2. Book mutations are applied optimistically on device.
3. Pending mutations are replayed to `/api/v1/sync/books` when connectivity returns.
4. Server returns authoritative state; client reconciles cache.
5. Statistics and leaderboard are computed server-side.

## Security

- Passwords are hashed with Argon2.
- Access and refresh JWTs use separate secrets.
- Refresh tokens are persisted hashed and rotated on refresh.
- Protected routes depend on bearer token validation.
- Metadata fetching has explicit timeout and response size limits.
