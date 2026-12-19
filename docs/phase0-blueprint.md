# JOB1838® — Phase 0 Blueprint (APPROVED)

Status: **Approved by client** — Phase 1 execution authorized.
Sources reconciled: brand poster (1280×853 JPG, pixel-sampled) + PRD/RFP `سایت1838. (1).pdf` (41 pages, text-based, Word 2019, "Emad System", 2026-12-08).

---

## 1. Locked Decisions

| # | Decision | Resolution |
|---|---|---|
| D1 | Department structure | **5 departments at launch.** #04 = «مشاوره حقوقی و توسعه سازمانی» — confidential Labor-Legal core (PRD p.3) + HR/OD advisory service line (poster). Schema is **N-department capable** (`departments` table, no hardcoded enums). |
| D2 | Visual theme | **Hybrid Executive** — dark navy-teal hero + signature LMS surfaces; White/Light Cream for dense reading (jobs, resumes, assessments, legal); muted Gold **only** for certificates/VIP/prestige. |
| D3 | Brand green | **Poster-lime hybrid** — measured poster lime `#89E14D` for logotype/hero glow/ripples on dark; accessible deep green `#1E7E34` (5.1:1 on white, CI-enforced; initial candidate `#2F9E44` failed the ≥4.5:1 gate at 3.4:1) for CTAs/links/verified states on light surfaces. |
| D4 | Backend | **NestJS (TypeScript) modular monolith**, shared TS contracts with Next.js; heavy AI as isolated **Python FastAPI sidecar in Phase 5** behind the same queue. |
| D5 | RBAC | **14 roles** (PRD's 12 + `Specialist`, `Candidate`). Record-level access checks + read/write audit on psychological, legal, financial records. Department Admin never auto-sees other departments' confidential records. |
| D6 | Canonical names | Poster forms public: «مشاوره و توسعه بازار», «آموزش و توسعه مهارت — JOB1838 Academy». |
| D7 | Scope hygiene | PRD web-citation artifacts (HRM Summit, freelancer portfolios, Dribbble shots, foreign-language news fragments, etc.) are references, **not requirements** — excluded. |
| D8 | Phase 1 scope | Includes **specialist panel** (PRD p.32 `پنل کارشناسان`). v1 = responsive web only; native apps are future-ready extensibility, not v1. |

### Departments (launch)
1. ارتباط با صنعت — Industrial Relations & ATS
2. استعدادیابی شغلی — Talent Assessment
3. مشاوره و توسعه بازار — Consulting & Business Development (ساختمان / راهسازی / FMCG)
4. مشاوره حقوقی و توسعه سازمانی — Labor Legal + HR/OD advisory
5. آموزش و توسعه مهارت — JOB1838 Academy (7 schools)

---

## 2. Design Tokens (measured from poster)

### Color
| Token | Value | Use |
|---|---|---|
| `--brand-lime` | `#89E14D` | `1838` logotype, hero core glow, ripples on dark |
| `--brand-lime-cta` | `#75D859` | CTA banner fill on dark (measured) |
| `--brand-green-a11y` | `#1E7E34` | Primary CTAs/links/verified states on light (5.1:1 on white — enforced in CI) |
| `--navy-teal-950` | `#00171F` | Hero/dark surface base (measured `#00171F`–`#011A1F`) |
| `--navy-teal-900` | `#012A30` | Dark surface secondary |
| `--gold-500` | `#C9A227` | Certificates, VIP, prestige badges ONLY |
| `--cream-50` | `#FAF7F2` | Light reading background |
| `--surface-white` | `#FFFFFF` | Cards, forms, tables |
| `--ink-900` | `#111827` | Body text on light |
| `--ink-on-dark` | `#E6EDF3` | Text on dark |
| Dept: Industry | fill `#002C47`, glow teal `#14B8A6` | Deep blue card + luminous border |
| Dept: Assessment | fill `#012B15`, glow `#89E14D` | Deep green card |
| Dept: Education/Academy | fill `#1C183D`, glow `#8B5CF6` | Deep indigo card |
| Dept: Consulting | fill `#642B00`, glow `#F59E0B` | Burnt orange card |
| Dept: Legal+HR | fill `#013E3F`, glow `#06B6D4` | Deep teal card |
| Semantic | success `#047857` · warn `#D97706` (large text/icons only) · danger `#DC2626` · info `#0369A1` | All ≥4.5:1 as small text on white (CI-enforced; original `#059669`/`#0284C7` failed at 3.8/4.1) |

### Typography & spacing
- **fa:** Vazirmatn (300–800); **en:** Vazirmatn Latin; **hy:** Noto Sans Armenian. Self-hosted, `size-adjust` fallbacks → zero CLS on locale switch.
- `font-feature-settings: "tnum"` on salaries, KPIs, scores, analytics.
- Scale (rem): 0.75 / 0.875 / 1 / 1.125 / 1.375 / 1.75 / 2.25 / 3 (hero clamp). Line-height 1.7 fa body, 1.5 Latin.
- Spacing 4px grid: 4/8/12/16/24/32/48/64/96. Radius: 8 inputs / 12 cards / 20 hero panels / full chips.
- **All layout via CSS logical properties** (`ps/pe/ms/me/start/end`). RTL default (`fa-IR`), LTR for `en`/`hy`.

### Motion / 3D / ripple / SFX budget
| Spec | Value |
|---|---|
| Motion | transform/opacity only; springs stiffness 260 / damping 26; transitions ≤300ms; `prefers-reduced-motion` → instant |
| Ripple | Radial GPU scale+fade 450ms, ≤12% opacity, context-tinted; never on destructive actions |
| 3D hero | R3F code-split `ssr:false` + IntersectionObserver mount; scene JS ≤150KB gz; Draco `.glb` ≤300KB; `dpr=[1,1.5]`; ≤60 draw calls; static SVG/WebP fallback (low-power GPU, reduced-motion, `saveData`) |
| Tilt cards | ±6° max; `will-change` only while hovered |
| Perf | Landing LCP ≤2.5s (hero **text** is LCP element, not WebGL); initial route JS ≤180KB gz; API P95 <500ms |
| SFX | Web Audio procedural synthesis only; **MUTED by default**; toggle «صدا: روشن/خاموش» in utility bar + `localStorage`; tap 2kHz sine 40ms, chime ascending triad 300ms, whoosh filtered noise 200ms; auto-mute on tab blur & reduced-motion |

### Ethical red lines (hard ban)
No fake countdowns, fabricated discounts, artificial FOMO, hidden fees/dark patterns. Psychometric results never used for ads or personalized pricing without explicit opt-in. Employers never see private psychometric results without explicit candidate consent (enforced at API layer, E2E-tested).

---

## 3. Information Architecture

### Public homepage (section order, fa)
1. هدر چسبان شیشه‌ای — logo, nav, language switcher (فارسی | English | Հայերեն), sound toggle, ورود/ثبت‌نام
2. هیرو سه‌بعدی — emerald-lime core + 5 glass department nodes; «اکوسیستم هوشمند سرمایه انسانی» / «از استعداد تا موفقیت، در کنار شما هستیم...»; single CTA «استعداد شغلی خود را کشف کنید»
3. نوار اعتماد — real credentials, verifiable stats, privacy policy
4. چرخه ۶ مرحله‌ای — DISCOVER→ASSESS→DEVELOP→CONNECT→EMPLOY→GROW scroll narrative (SVG line-drawing)
5. کاوشگر دپارتمان‌ها — 5 tilt cards, «یک پلتفرم، تمام فرصت‌ها»
6. پیش‌نمایش زنده فرصت‌های شغلی — fast filters (city/skill/salary, tabular nums)
7. ویترین آکادمی — 7 schools + 3D flip certificate preview
8. پرونده حرفه‌ای هوشمند — sales→sales-manager scenario: skill gap, learning path, referral, 30/90/180 retention
9. راهکارهای سازمانی (B2B) — corporate training, ATS, legal advisory; «درخواست دمو سازمانی»
10. راستی‌آزمایی گواهی — QR/unique-ID public verification + non-degree disclaimer
11. فوتر — links, legal, privacy, language switcher

### Authenticated portals (7)
کارجو (Candidate) · کارفرما (Employer) · فراگیر (Learner) · روان‌شناس/مشاور/حقوقی (Specialist) · مدرس (Instructor) · فرانچایز (Franchise) · مدیریت ارشد/مالی (Admin/Finance)

---

## 4. Architecture

**Pattern:** Modular Monolith + API-First (REST + OpenAPI). No premature microservices; high-traffic modules extractable later via module public-service + event boundaries.

**Stack:** Next.js (App Router, RSC) + TypeScript + Tailwind v4 (logical utilities) + Motion + R3F + TanStack Query + next-intl + Radix primitives · NestJS + Prisma · PostgreSQL (RLS) · Redis (cache/sessions/rate-limit/queues via BullMQ) · OpenSearch (fa/en/hy analyzers, BM25+kNN hybrid) · S3-compatible storage (RustFS dev; MinIO withdrew public images) · HLS+CDN · Metabase BI · Docker Compose · GitHub Actions CI · OpenTelemetry/Sentry.

### 20 backend modules
Authentication · User Profile · Recruitment/ATS · Employer Management · Talent Assessment · Psychology & Counseling · LMS · Examination Engine · Certificate (QR+Open Badges) · Corporate Training · Consulting & Project · Legal Case · CRM · Franchise Management · Financial & Payment (configurable splits) · Notification · Reporting & Analytics · AI Recommendation (1838 Intelligence Engine) · CMS (multilingual) · Security & Audit.

### 14 RBAC roles
Super Admin · Department Admin · HR · Employer · Legal Consultant · Specialist · Psychologist · Instructor · Student · Candidate · Project Consultant · Franchise Manager · Finance Manager · Support Agent.

### 28 core entities (+ supporting)
Users · UserProfiles · Roles · Organizations · Candidates · Resumes · Skills · Jobs · Applications · Employers · Referrals · Assessments · AssessmentAttempts · AssessmentResults · CounselingSessions · Courses · Lessons · Enrollments · LearningEvents · Exams · Certificates · Projects · LegalCases · Payments · Invoices · Subscriptions · FranchiseBranches · AuditLogs.
Supporting: `departments`, `skill_verifications`, `retention_checkins`, `consents`, `revenue_split_rules`.
RLS isolation: AssessmentResults/CounselingSessions (psych), LegalCases + documents, Payments/Invoices (finance). AuditLogs append-only.

### 3-state skill verification (critical domain rule)
`دوره مشاهده شده` (Watched) ≠ `دوره تکمیل شده` (Completed) ≠ `مهارت ارزیابی و تأیید شده` (Evaluated & Verified — via exam/project/instructor/employer verification). Watching never implies mastery.

### 4 canonical pipelines (configurable workflow engine)
1. Employment: Register→Resume→Assessment→Specialist Review→Skill Gap→Course→Skill Eval→Employer Referral→Interview→Hire→30/90/180 retention
2. Entrepreneurship: Register→Assessment→Intent→Idea Eval→Courses→Mentoring→Business Plan→Market/Investor Match→Progress
3. Corporate Training: Request→Needs Analysis→Competency Mapping→Curriculum→Enrollment→Training→Exam→Skill Verification→Executive Report
4. Labor Legal: Request→Topic→Encrypted Upload→Specialist Assignment→Review→Opinion→Follow-up→Close

### 1838 Intelligence Engine (Phase 5, NIST AI RMF)
GOVERN/MAP/MEASURE/MANAGE; human-in-the-loop for hiring & psych interpretations; explainable recommendations + appeal flow; **never** filter/rank/exclude by protected attributes.

---

## 5. NFRs & Standards
- Availability ≥99.9% monthly (post-stabilization); API P95 <500ms; Landing LCP ≤2.5s; daily backups, documented RPO/RTO; pre-release pentest.
- WCAG 2.2 AA + CAST UDL 3.0; keyboard nav, ARIA, ≥4.5:1 contrast, captions/alt, font scaling.
- ISO/IEC 27001 / 27701 / 20748-4 alignment; HTTPS, encryption at rest/transit, Admin MFA, WAF, rate limiting, MIME/malware upload validation, secure sessions, explicit psych consent, export/delete rights, retention policies, full audit. GDPR/US-state legal review before EU/US expansion.
- EdTech v1: SCORM 1.2/2004, xAPI, Open Badges; schema-ready: LTI 1.3, QTI, Caliper, CASE, Common Cartridge.
- Revenue: independent P&L per department/branch; admin-configurable splits (instructor/psychologist/consultant/franchise/HQ), expense deduction, settlement exports — never hardcoded. **Split semantics (ADR-001):** shares are integer basis points of the NET amount after expense deduction; entry shares must sum to exactly 10000 bps; rounding remainder goes to HQ.
- IP: 100% client-owned code, repo, schemas, specs, infra configs, license list, keys. Zero vendor lock-in. Git local-only per client preference (no push without asking).

---

## 6. Roadmap (PRD §15, confirmed)
Phase 0 (3–4 wks, this document) → Phase 1 Core+ATS+Payments (8–12) → Phase 2 Assessment Engine (6–8) → Phase 3 Academy/LMS (8–12) → Phase 4 Consulting+Legal (6–8) → Phase 5 Intelligence+Franchise+i18n launch (6–10). ~9–12 months total, overlapping tracks.

### 10 mandatory E2E acceptance scenarios
1. Candidate registers → resume → applies. 2. Employer posts job → views resumes. 3. Psychologist reviews → signed report. 4. Gap-based course routing. 5. Course+exam pass → verified-skill state. 6. Certificate issued → public QR/ID verification. 7. Specialist refers candidate. 8. Admin full-funnel KPI dashboard. 9. Franchise branch-scoped access only. 10. Psych records provably hidden from Employers **at API layer**.

---

## 7. Phase 1 Execution Checklist (approved) — status
1. ✅ Monorepo scaffold (pnpm + turborepo), Docker Compose (Postgres+RLS, Redis, OpenSearch, RustFS), CI lint/type/test gates
2. ✅ Contracts-first OpenAPI skeleton: auth/profile/jobs/resumes/applications/payments (+notifications, search)
3. ✅ Auth: JWT + refresh rotation, Admin MFA (TOTP), 14-role RBAC + record-level guards, audit interceptor
4. ✅ i18n: next-intl fa/en/hy, Jalali/Gregorian, logical-property Tailwind preset, self-hosted Vazirmatn/Noto Armenian
5. ✅ Design system package: tokens, primitives, ripple, skeletons + CI contrast gate (axe checks pending)
6. ✅ Candidate portal: smart profile + multi-version resume builder + application pipeline
7. ✅ Employer portal: job composer + Kanban ATS + consent-gated skill badges (psych never exposed — API test from day one)
8. ✅ Jobs discovery: OpenSearch fa/en/hy analyzers (Persian normalization+stemming, ZWNJ folding; English stemmer; Armenian lowercase folding) + BM25+kNN hybrid via normalization search pipeline (0.6/0.4), honest Prisma fallback, fast filters
9. ✅ Payments: gateway abstraction + configurable split engine + invoices
10. ✅ Notifications (email/SMS/in-app) + landing with lazy 3D hero + SVG fallback
11. ✅ E2E scenarios 1, 2, 10 green against real Postgres+RLS (+7 hybrid-search acceptance tests); contrast/RTL budgets in CI (LCP budget check pending)

## 7b. Phase 2 Assessment Engine — status
1. ✅ Schema: instrument definitions (multilingual items/scales/Likert/disclaimer), attempt answers + consent snapshot, `counseling_sessions` (migration 0003, idempotent DDL)
2. ✅ Instruments seeded: RIASEC (30 items, Holland top-3 + career families) and IPIP Big Five (25 items, public-domain IPIP wording), fa/en/hy; explicitly non-clinical
3. ✅ Consent gate: separate PSYCHOMETRIC_TESTING consent required before any attempt; idempotent grant, revocation blocks new attempts; consentId snapshotted on the attempt
4. ✅ Deterministic server-side scoring: reverse-keying, 0–100 scale mapping, LOW/MEDIUM/HIGH bands, stable tie-breaking; no black-box judgments
5. ✅ Specialist review/sign-off (scenario 3): staff-only queue, once-only sign-off merges interpretive report into the payload, candidate notified
6. ✅ Counseling lifecycle: REQUESTED→SCHEDULED→COMPLETED, cancel rules, specialist assignment; `notes` specialist-only, `summary` candidate-visible
7. ✅ RLS: candidate self insert/update/delete on own attempts, self-insert of computed results; review/sign staff-only; counseling fail-closed like psych tables; scenario-10 guarantees extended (employer 0 rows on attempts/results/counseling, anonymous fail-closed)
8. ✅ Rights & audit: self-deletion cascades results; audited reads/writes on confidential records (11 action types verified in DB)
9. ✅ E2E vs real Postgres: 8 assessment tests (scenario 3 + counseling + erasure + consent revocation + scenario-10 extension); full suite 20/20 twice consecutively; notifications delivered (EMAIL+IN_APP verified)
10. ⏳ Remaining Phase 2 scope: candidate/specialist web UI for the take-flow and review queue, PSY_RESULTS_SHARING consent-gated employer badges, reporting hooks

## 8. Monorepo layout
```
job1838/
├─ apps/web/          # Next.js App Router, [locale] (public)/(portal) route groups
├─ apps/api/          # NestJS, src/modules/* (20 modules, public-service boundaries)
├─ apps/workers/      # BullMQ consumers
├─ packages/contracts # OpenAPI-generated TS types + zod
├─ packages/ui        # tokens, Radix primitives, ripple, tilt, i18n utils
├─ packages/three     # code-split R3F hero + certificate + fallbacks
├─ packages/audio     # procedural SFX (opt-in)
├─ packages/config    # eslint/tsconfig/tailwind preset
├─ infra/             # docker-compose, CI, k6
├─ docs/              # ADRs, ERD, OpenAPI, this blueprint
└─ e2e/               # Playwright acceptance journeys
```
