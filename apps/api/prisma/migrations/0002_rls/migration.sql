-- JOB1838 record-level security (PRD §6.5, §13; acceptance scenario 10).
-- Confidential tables fail CLOSED: without an explicit session context
-- (app.current_user_id / app.current_roles set via SET LOCAL in a transaction),
-- no rows are visible. Employers can never read psychological records.

-- Dedicated runtime role (dev/CI password; rotate via secret manager in prod).
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'job1838_app') THEN
    CREATE ROLE job1838_app LOGIN PASSWORD 'job1838_app_dev';
  END IF;
END
$$;

DO $$
BEGIN
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO job1838_app', current_database());
END
$$;
GRANT USAGE ON SCHEMA public TO job1838_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO job1838_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO job1838_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO job1838_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO job1838_app;

-- Session-context helpers (NULL-safe). IDs are TEXT (app-generated), not uuid.
CREATE OR REPLACE FUNCTION app_current_user_id() RETURNS text
LANGUAGE sql STABLE AS
$$ SELECT NULLIF(current_setting('app.current_user_id', true), '') $$;

CREATE OR REPLACE FUNCTION app_has_role(r text) RETURNS boolean
LANGUAGE sql STABLE AS
$$ SELECT coalesce(current_setting('app.current_roles', true), '') LIKE '%' || r || '%' $$;

-- Psychological records: candidate self, psychologist, specialist, super admin only.
ALTER TABLE assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_attempts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS assessment_attempts_read ON assessment_attempts;
CREATE POLICY assessment_attempts_read ON assessment_attempts FOR SELECT USING (
  app_has_role('PSYCHOLOGIST') OR app_has_role('SPECIALIST') OR app_has_role('SUPER_ADMIN')
  OR "candidateId" IN (SELECT id FROM candidates WHERE "userId" = app_current_user_id())
);
DROP POLICY IF EXISTS assessment_attempts_write ON assessment_attempts;
CREATE POLICY assessment_attempts_write ON assessment_attempts FOR ALL USING (
  app_has_role('PSYCHOLOGIST') OR app_has_role('SPECIALIST') OR app_has_role('SUPER_ADMIN')
) WITH CHECK (
  app_has_role('PSYCHOLOGIST') OR app_has_role('SPECIALIST') OR app_has_role('SUPER_ADMIN')
);

ALTER TABLE assessment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_results FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS assessment_results_read ON assessment_results;
CREATE POLICY assessment_results_read ON assessment_results FOR SELECT USING (
  app_has_role('PSYCHOLOGIST') OR app_has_role('SPECIALIST') OR app_has_role('SUPER_ADMIN')
  OR "attemptId" IN (
    SELECT a.id FROM assessment_attempts a
    JOIN candidates c ON c.id = a."candidateId"
    WHERE c."userId" = app_current_user_id()
  )
);
DROP POLICY IF EXISTS assessment_results_write ON assessment_results;
CREATE POLICY assessment_results_write ON assessment_results FOR ALL USING (
  app_has_role('PSYCHOLOGIST') OR app_has_role('SPECIALIST') OR app_has_role('SUPER_ADMIN')
) WITH CHECK (
  app_has_role('PSYCHOLOGIST') OR app_has_role('SPECIALIST') OR app_has_role('SUPER_ADMIN')
);

-- Financial records: owner or finance/super admin.
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS payments_owner ON payments;
CREATE POLICY payments_owner ON payments FOR ALL USING (
  "userId" = app_current_user_id() OR app_has_role('FINANCE_MANAGER') OR app_has_role('SUPER_ADMIN')
) WITH CHECK (
  "userId" = app_current_user_id() OR app_has_role('FINANCE_MANAGER') OR app_has_role('SUPER_ADMIN')
);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS invoices_owner ON invoices;
CREATE POLICY invoices_owner ON invoices FOR ALL USING (
  "paymentId" IN (SELECT id FROM payments WHERE "userId" = app_current_user_id())
  OR app_has_role('FINANCE_MANAGER') OR app_has_role('SUPER_ADMIN')
) WITH CHECK (
  "paymentId" IN (SELECT id FROM payments WHERE "userId" = app_current_user_id())
  OR app_has_role('FINANCE_MANAGER') OR app_has_role('SUPER_ADMIN')
);

-- Consents: owner only.
ALTER TABLE consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE consents FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS consents_owner ON consents;
CREATE POLICY consents_owner ON consents FOR ALL USING (
  "userId" = app_current_user_id()
) WITH CHECK (
  "userId" = app_current_user_id()
);

-- Audit trail: append-only for the app role; readable by admin/finance only.
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS audit_logs_insert ON audit_logs;
CREATE POLICY audit_logs_insert ON audit_logs FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS audit_logs_read ON audit_logs;
CREATE POLICY audit_logs_read ON audit_logs FOR SELECT USING (
  app_has_role('SUPER_ADMIN') OR app_has_role('FINANCE_MANAGER')
);
REVOKE UPDATE, DELETE ON audit_logs FROM job1838_app;
