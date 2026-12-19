-- CreateEnum (idempotent: a prior partial apply may have created it)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CounselingStatus') THEN
    CREATE TYPE "CounselingStatus" AS ENUM ('REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED');
  END IF;
END
$$;

-- AlterTable
ALTER TABLE "assessment_attempts" ADD COLUMN IF NOT EXISTS "answers" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "assessments" ADD COLUMN IF NOT EXISTS "definition" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN IF NOT EXISTS "description" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN IF NOT EXISTS "estimatedMinutes" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE IF NOT EXISTS "counseling_sessions" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "specialistId" TEXT,
    "status" "CounselingStatus" NOT NULL DEFAULT 'REQUESTED',
    "topic" TEXT,
    "notes" TEXT,
    "summary" TEXT,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scheduledAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "counseling_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "counseling_sessions_candidateId_idx" ON "counseling_sessions"("candidateId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "counseling_sessions_specialistId_status_idx" ON "counseling_sessions"("specialistId", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "assessment_attempts_candidateId_idx" ON "assessment_attempts"("candidateId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "assessments_kind_key" ON "assessments"("kind");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'counseling_sessions_candidateId_fkey') THEN
    ALTER TABLE "counseling_sessions" ADD CONSTRAINT "counseling_sessions_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'counseling_sessions_specialistId_fkey') THEN
    ALTER TABLE "counseling_sessions" ADD CONSTRAINT "counseling_sessions_specialistId_fkey" FOREIGN KEY ("specialistId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END
$$;

-- ============================================================
-- Phase 2 RLS: candidate self-service on OWN records only.
-- Review/signing of results stays staff-only. Counseling is
-- fail-closed like the other confidential tables.
-- ============================================================

-- Attempts: candidate may create/update/delete only their own rows.
DROP POLICY IF EXISTS assessment_attempts_self_insert ON assessment_attempts;
CREATE POLICY assessment_attempts_self_insert ON assessment_attempts FOR INSERT WITH CHECK (
  "candidateId" IN (SELECT id FROM candidates WHERE "userId" = app_current_user_id())
);
DROP POLICY IF EXISTS assessment_attempts_self_update ON assessment_attempts;
CREATE POLICY assessment_attempts_self_update ON assessment_attempts FOR UPDATE USING (
  "candidateId" IN (SELECT id FROM candidates WHERE "userId" = app_current_user_id())
) WITH CHECK (
  "candidateId" IN (SELECT id FROM candidates WHERE "userId" = app_current_user_id())
);
DROP POLICY IF EXISTS assessment_attempts_self_delete ON assessment_attempts;
CREATE POLICY assessment_attempts_self_delete ON assessment_attempts FOR DELETE USING (
  "candidateId" IN (SELECT id FROM candidates WHERE "userId" = app_current_user_id())
);

-- Results: the API computes scores in the candidate's own context, so INSERT
-- is allowed when the attempt belongs to the current user. UPDATE (review,
-- sign, report) and DELETE remain staff-only via assessment_results_write.
DROP POLICY IF EXISTS assessment_results_self_insert ON assessment_results;
CREATE POLICY assessment_results_self_insert ON assessment_results FOR INSERT WITH CHECK (
  "attemptId" IN (
    SELECT a.id FROM assessment_attempts a
    JOIN candidates c ON c.id = a."candidateId"
    WHERE c."userId" = app_current_user_id()
  )
);

-- Counseling sessions: confidential. Read = own candidate, assigned
-- specialist, or psych/specialist/admin staff. Never employers.
ALTER TABLE counseling_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE counseling_sessions FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS counseling_sessions_read ON counseling_sessions;
CREATE POLICY counseling_sessions_read ON counseling_sessions FOR SELECT USING (
  app_has_role('PSYCHOLOGIST') OR app_has_role('SPECIALIST') OR app_has_role('SUPER_ADMIN')
  OR "specialistId" = app_current_user_id()
  OR "candidateId" IN (SELECT id FROM candidates WHERE "userId" = app_current_user_id())
);
DROP POLICY IF EXISTS counseling_sessions_insert ON counseling_sessions;
CREATE POLICY counseling_sessions_insert ON counseling_sessions FOR INSERT WITH CHECK (
  app_has_role('PSYCHOLOGIST') OR app_has_role('SPECIALIST') OR app_has_role('SUPER_ADMIN')
  OR "candidateId" IN (SELECT id FROM candidates WHERE "userId" = app_current_user_id())
);
DROP POLICY IF EXISTS counseling_sessions_update ON counseling_sessions;
CREATE POLICY counseling_sessions_update ON counseling_sessions FOR UPDATE USING (
  app_has_role('PSYCHOLOGIST') OR app_has_role('SPECIALIST') OR app_has_role('SUPER_ADMIN')
  OR "specialistId" = app_current_user_id()
  OR "candidateId" IN (SELECT id FROM candidates WHERE "userId" = app_current_user_id())
) WITH CHECK (
  app_has_role('PSYCHOLOGIST') OR app_has_role('SPECIALIST') OR app_has_role('SUPER_ADMIN')
  OR "specialistId" = app_current_user_id()
  OR "candidateId" IN (SELECT id FROM candidates WHERE "userId" = app_current_user_id())
);
DROP POLICY IF EXISTS counseling_sessions_delete ON counseling_sessions;
CREATE POLICY counseling_sessions_delete ON counseling_sessions FOR DELETE USING (
  app_has_role('PSYCHOLOGIST') OR app_has_role('SPECIALIST') OR app_has_role('SUPER_ADMIN')
  OR "candidateId" IN (SELECT id FROM candidates WHERE "userId" = app_current_user_id())
);
