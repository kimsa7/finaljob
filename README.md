# JOB1838® — Human Capital & Talent Development Platform

Persian-first (fa-IR RTL), multilingual (fa / en / hy) ecosystem: Discover → Assess → Develop → Connect → Employ → Grow.

Approved Phase 0 blueprint: [`docs/phase0-blueprint.md`](docs/phase0-blueprint.md).

## Stack
Next.js 16 (App Router) · NestJS 12 modular monolith · Prisma 7 + PostgreSQL (RLS) · Redis/BullMQ · OpenSearch 3.8 · RustFS (S3; MinIO withdrew public images) · Tailwind v4 logical utilities · Turborepo + pnpm.

## Develop
```bash
pnpm install
docker compose -f infra/docker-compose.yml up -d   # requires Docker Desktop
cp infra/.env.example apps/api/.env
pnpm --filter @job1838/api exec prisma migrate dev
pnpm dev                                            # web :3000, api :4000
```

## Quality gates
`pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm build` · `pnpm --filter @job1838/api test:e2e` (DB-backed acceptance scenarios 1/2/10 + hybrid search; requires the compose stack).

Jobs search is hybrid BM25+kNN (OpenSearch, fa/en/hy analyzers) with an honest database fallback when the cluster is down.

Git is local-only by client policy — never push without explicit approval.
