# JOB1838 — Free Demo Deployment (Render + Neon)

> **Status (2026-12-19): the Neon database is already provisioned and verified.**
> App role `job1838_app` created with a strong password, all 3 migrations (incl. RLS)
> applied, instruments + 4 sample jobs seeded, and the full 20-test E2E suite passed
> against Neon (scenario-10 privacy guarantees included). Only the Render blueprint
> step remains. Use the **direct** endpoint (host WITHOUT `-pooler`) — the RLS
> session-context design was verified against it.

Target: public demo URLs for testing/review, $0/month.
Stack: **Render** free web services (Next.js web + NestJS API) + **Neon** free Postgres (RLS intact).
OpenSearch/Redis/RustFS/SMTP are intentionally omitted — the API falls back to DB search (tested) and in-app/console notifications.

## 1. Neon (database) — one-time, ~3 min
1. Sign up at https://neon.com (GitHub login works). Create a project:
   - Region: **EU (Frankfurt)** — closest to the Render services.
   - Postgres version: **17**.
2. In the project's **SQL Editor**, run (choose your own strong password):
   ```sql
   CREATE ROLE job1838_app LOGIN PASSWORD '<STRONG_PASSWORD>';
   ```
   The RLS migration creates this role only if missing, so pre-creating it with
   your own password keeps the dev password out of production.
3. Copy the **direct** connection string (Dashboard → Connection Details,
   "Connection string", NOT the pooler). It looks like:
   `postgresql://neon_superuser:<pw>@ep-xxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`
   - **MIGRATION_DATABASE_URL** = that string as-is (owner role).
   - **DATABASE_URL** = same string with user/password replaced by
     `job1838_app:<STRONG_PASSWORD>` (runtime role, RLS applies).

## 2. GitHub (private repo)
The repo is pushed to a **private** GitHub repository (authorized by the client).
No secrets are committed: `apps/api/.env` is gitignored; Render generates fresh
JWT secrets; the Neon app-role password is chosen by you in step 1.

## 3. Render (web + API) — one-time, ~5 min + first build
1. Sign up at https://render.com (GitHub login).
2. **New → Blueprint** → connect the private `job1838` repo → Render reads `render.yaml`.
3. When prompted for the secret env vars, paste:
   - `DATABASE_URL` → the app-role string from step 1.3
   - `MIGRATION_DATABASE_URL` → the owner string from step 1.3
   (JWT secrets are auto-generated; `WEB_URL`/`API_URL` wire themselves between services.)
4. Apply. First build runs `prisma migrate deploy` + seed (instruments + 4 sample
   job ads marked «نمونه»). Builds take several minutes on the free tier.

## 4. URLs & demo accounts  — ✅ LIVE & VERIFIED (2026-12-19)
- Site: **https://job1838-web.onrender.com** (Persian RTL default; `/en`, `/hy`)
- API health: https://job1838-api.onrender.com/api/v1/health · docs: `/api/docs`
- Demo employer: `demo-employer@job1838.local` / `Demo1838!` (ATS board, job composer)
- Candidate: register freely on the site.

Verified live end-to-end: fa/en/hy render with correct dir/lang; 4 sample jobs +
both instruments served from Neon; full candidate journey (consent gate 403 →
consent → attempt → scored COMPLETED, Holland code, 6 scales → counseling →
erasure 204); scenario-10 privacy holds in production (employer attempt peek 403,
legacy `/assessments/results` 404).

## 5. Free-tier behavior (set expectations for reviewers)
- Services **sleep after 15 min idle**; the first visit afterwards takes ~30–60 s
  to wake. Open the API health URL first to warm both quickly.
- 750 free instance-hours/month across the account — plenty for review sessions
  with sleep enabled; do not run uptime pingers 24/7 on both services.
- Neon free: 0.5 GB storage, auto-suspends when idle, resumes in ~1 s. Persistent
  (no 30-day expiry).
- Search runs on the DB fallback (filters work; hybrid ranking arrives with OpenSearch).
- Emails render to the server console + in-app notifications (no SMTP configured).

## 6. Updating the demo
Push to `main` → Render auto-deploys both services; migrations + seed re-run
idempotently on each API build.

## 7. Running E2E against the remote Neon DB (optional)
From a machine far from Frankfurt, per-query latency exceeds vitest's default 5 s
test timeout — raise it (this is a harness artifact, not a product issue; Render→Neon
is same-region):
```
DATABASE_URL=<app-role url> MIGRATION_DATABASE_URL=<owner url> \
  pnpm --filter @job1838/api exec vitest run test/e2e --no-file-parallelism --testTimeout=90000 --hookTimeout=90000
```

## 8. Post-demo hardening (optional)
The owner connection string was shared during setup — rotate it in Neon
(Dashboard → Roles → reset password) and update `MIGRATION_DATABASE_URL` in Render.
The runtime app-role password can be rotated the same way (`ALTER ROLE` + env update).