-- JOB1838 dev database bootstrap. RLS policies ship as Prisma migrations.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
