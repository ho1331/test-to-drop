# Production Deployment Recommendations

For a **free interview demo** (Render + Neon + EAS APK link), see [demo-deploy.md](./demo-deploy.md).

- Run the API as a container behind TLS, with health checks on `/health`.
- Use managed PostgreSQL with point-in-time recovery and migration approval gates.
- Use Redis for distributed rate limiting and future sync coordination.
- Store `BOOKHUNTER_SECRET_KEY`, `BOOKHUNTER_REFRESH_SECRET_KEY`, and database credentials in a secret manager.
- Enable structured log shipping and alerts for auth failures, metadata fetch errors, sync failures, and API latency.
- Build Expo releases through EAS with environment-specific `EXPO_PUBLIC_API_BASE_URL` values.
