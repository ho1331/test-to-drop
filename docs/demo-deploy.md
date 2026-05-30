# Demo deployment (free)

Deploy the API and share an installable Android build for interview reviewers.

**Total cost:** $0 for demo usage (with cold-start delays on the free API tier).

---

## Part 1 — Database (Neon, free)

1. Sign up at [neon.tech](https://neon.tech).
2. Create a project, e.g. `bookhunter`.
3. Copy the **connection string** (PostgreSQL).
4. Change the scheme for this app:

   ```
   postgresql://user:pass@host/db?sslmode=require
   ```

   becomes:

   ```
   postgresql+psycopg://user:pass@host/db?sslmode=require
   ```

   Save this as `BOOKHUNTER_DATABASE_URL`.

---

## Part 2 — API (Render, free)

1. Push this repo to GitHub (if not already).
2. Sign up at [render.com](https://render.com) and connect GitHub.
3. **New → Blueprint** → select this repo.
4. Render reads [`render.yaml`](../render.yaml) and creates `bookhunter-api`.
5. When prompted, set:

   | Variable | Value |
   |----------|--------|
   | `BOOKHUNTER_DATABASE_URL` | Your Neon URL (`postgresql+psycopg://...?sslmode=require`) |

   Render auto-generates JWT secrets.

6. Wait for deploy (~5–10 min first time).
7. Open the service URL and verify:

   ```
   https://YOUR-SERVICE.onrender.com/health
   ```

   Expected: `{"status":"ok","service":"bookhunter-api"}`

**Note:** Free Render services sleep after ~15 minutes idle. The first request after sleep may take 30–60 seconds.

### Manual deploy (without Blueprint)

1. **New → Web Service** → connect repo.
2. **Root directory:** `apps/api`
3. **Runtime:** Docker
4. Set the same env vars as in `render.yaml`.
5. **Health check path:** `/health`

---

## Part 3 — Mobile share link (Expo EAS)

### One-time setup

```bash
cd apps/mobile
npm install -g eas-cli
eas login
eas init
```

### Point the app at your live API

Edit [`eas.json`](../apps/mobile/eas.json) — replace the placeholder in `preview.env`:

```json
"EXPO_PUBLIC_API_BASE_URL": "https://YOUR-SERVICE.onrender.com/api/v1"
```

### Build Android APK (shareable link)

```bash
cd apps/mobile
npm run build:android
```

When the build finishes, EAS prints a URL like:

```
https://expo.dev/accounts/YOU/projects/bookhunter/builds/...
```

That page has an **Install** button / QR code. Send that link to interviewers.

On Android they may need to allow **Install unknown apps** for the browser.

### iOS (optional)

Requires an Apple Developer account ($99/year) for device installs or TestFlight.

```bash
npm run build:ios
```

Without Apple Developer: send the Android link + a short screen recording for iOS.

---

## Part 4 — What to send interviewers

Copy/paste template:

```
BookHunter demo

Repo:        https://github.com/YOU/bookhunter
Live API:    https://YOUR-SERVICE.onrender.com/api/v1
Android app: https://expo.dev/accounts/YOU/projects/bookhunter/builds/BUILD_ID

Try it:
1. Install the Android APK from the Expo link.
2. Register a new account (or use demo@example.com / Demo1234! if you seeded one).
3. Add a book via link or manual entry.
4. Mark as read → check Stats tab.

Note: API may take ~1 min to wake up on first request (free tier).
```

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| API 502 / timeout on first hit | Wait for Render cold start; retry `/health` |
| App can't reach API | Check `EXPO_PUBLIC_API_BASE_URL` in `eas.json` matches Render URL + `/api/v1`; rebuild |
| DB connection failed | Use `postgresql+psycopg://` and `?sslmode=require` for Neon |
| Migrations failed | Check Render logs; ensure DB URL is correct |
| Dev launcher in shared build | Rebuild with `preview` profile (dev client is excluded for preview/production) |

---

## Local vs deployed

| | Local | Deployed |
|---|--------|----------|
| API | `http://localhost:8000` | `https://*.onrender.com` |
| DB | Docker Postgres :5433 | Neon |
| Mobile | `expo start` / dev client | EAS preview APK link |
