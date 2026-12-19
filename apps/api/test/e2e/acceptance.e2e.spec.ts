/**
 * Acceptance scenarios 1, 2, 10 (PRD §16) — run against a real Postgres with
 * migrations applied (CI service containers). Requires Docker locally.
 *
 * Scenario 10 is verified at the API/DB layer, not the UI: an employer must
 * never see psychological records, even with a valid token.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { SearchService } from '../../src/search/search.service.js';

describe('Acceptance (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;

  const candidate = {
    email: `candidate_${Date.now()}@test.local`,
    password: 'Passw0rd123',
    fullName: 'سارا احمدی',
    intent: 'CANDIDATE',
  };
  const employer = {
    email: `employer_${Date.now()}@test.local`,
    password: 'Passw0rd123',
    fullName: 'کارفرما صنعتی',
    intent: 'EMPLOYER',
  };

  let candidateToken = '';
  let employerToken = '';
  let candidateUserId = '';
  let employerUserId = '';
  let resumeId = '';
  let jobId = '';
  let applicationId = '';
  let scenario10AssessmentId = '';
  const scenario10Kind = `MBTI_E2E_${Date.now()}`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
    prisma = app.get(PrismaService);
    http = request(app.getHttpServer());
  }, 60_000);

  afterAll(async () => {
    // Remove test artifacts so reruns (and the search suite) start from a clean
    // corpus — leftover OPEN jobs would be reindexed at boot and skew ranking.
    if (app && jobId) {
      await prisma.application.deleteMany({ where: { jobId } }).catch(() => undefined);
      await prisma.job.deleteMany({ where: { id: jobId } }).catch(() => undefined);
      const search = app.get(SearchService);
      if (search.isReady()) await search.removeJob(jobId).catch(() => undefined);
    }
    if (app && scenario10AssessmentId) {
      // Confidential rows need a staff RLS context; the catalog row is public.
      await prisma
        .withContext({ userId: '00000000-0000-4000-8000-000000000001', roles: ['SUPER_ADMIN'] }, (tx) =>
          tx.assessmentAttempt.deleteMany({ where: { assessmentId: scenario10AssessmentId } }),
        )
        .catch(() => undefined);
      await prisma.assessment.deleteMany({ where: { id: scenario10AssessmentId } }).catch(() => undefined);
    }
    await app?.close();
  });

  it('scenario 1: candidate registers, builds a resume, applies for a job', async () => {
    const reg = await http.post('/api/v1/auth/register').send(candidate).expect(201);
    candidateToken = reg.body.tokens.accessToken;
    candidateUserId = reg.body.user.id;

    const resume = await http
      .post('/api/v1/resumes')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({
        name: 'رزومه فروش',
        headline: 'کارشناس فروش با ۲ سال سابقه',
        sections: [
          { kind: 'EXPERIENCE', title: 'کارشناس فروش', organization: 'شرکت نمونه', startDate: '2024-01' },
        ],
        isDefault: true,
      })
      .expect(201);
    resumeId = resume.body.id;
    expect(resume.body.version).toBe(1);
  });

  it('scenario 2: employer posts a job and inspects applicant resumes', async () => {
    const reg = await http.post('/api/v1/auth/register').send(employer).expect(201);
    employerToken = reg.body.tokens.accessToken;
    employerUserId = reg.body.user.id;

    const job = await http
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${employerToken}`)
      .send({
        title: 'مدیر فروش',
        description: 'مدیریت تیم فروش و توسعه بازار — حداقل ۲ سال سابقه فروش الزامی است.',
        city: 'تهران',
        employmentType: 'FULL_TIME',
        salaryMin: 30_000_000,
        salaryMax: 50_000_000,
      })
      .expect(201);
    jobId = job.body.id;
    expect(job.body.status).toBe('DRAFT');

    await http
      .post(`/api/v1/jobs/${jobId}/publish`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(201);

    const applied = await http
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ jobId, resumeId, coverNote: 'علاقه‌مند به مسیر مدیر فروش' })
      .expect(201);
    applicationId = applied.body.id;
    expect(applied.body.status).toBe('SUBMITTED');

    const applicants = await http
      .get(`/api/v1/applications/job/${jobId}`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(200);
    expect(applicants.body).toHaveLength(1);

    const seenResume = await http
      .get(`/api/v1/applications/${applicationId}/resume`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(200);
    expect(seenResume.body.id).toBe(resumeId);
  });

  it('rejects invalid ATS transitions and duplicate applications', async () => {
    await http
      .post(`/api/v1/applications/${applicationId}/transition`)
      .set('Authorization', `Bearer ${employerToken}`)
      .send({ to: 'HIRED' })
      .expect(422);

    await http
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ jobId, resumeId })
      .expect(409);
  });

  it('scenario 10: psychological records are provably hidden from employers (API + RLS)', async () => {
    // Seed a confidential assessment result as a psychologist (RLS write context).
    const psychologistId = '00000000-0000-4000-8000-000000000001';
    const candidateRow = await prisma.candidate.findUniqueOrThrow({
      where: { userId: candidateUserId },
    });
    const assessment = await prisma.assessment.create({
      data: { kind: scenario10Kind, title: 'ارزیابی شخصیت' },
    });
    scenario10AssessmentId = assessment.id;
    await prisma.withContext(
      { userId: psychologistId, roles: ['PSYCHOLOGIST'] },
      async (tx) => {
        const attempt = await tx.assessmentAttempt.create({
          data: { assessmentId: assessment.id, candidateId: candidateRow.id },
        });
        await tx.assessmentResult.create({
          data: { attemptId: attempt.id, payload: { type: 'ENTJ', confidential: true } },
        });
      },
    );

    // API layer: no employer-accessible route exposes assessment results.
    await http
      .get('/api/v1/assessments/results')
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(404);

    // DB layer: with the employer's own session context, RLS returns zero rows.
    const employerView = await prisma.withContext(
      { userId: employerUserId, roles: ['EMPLOYER'] },
      (tx) => tx.assessmentResult.findMany(),
    );
    expect(employerView).toHaveLength(0);

    // The candidate themselves CAN see their own result (consent-scoped self access).
    const selfView = await prisma.withContext(
      { userId: candidateUserId, roles: ['CANDIDATE'] },
      (tx) => tx.assessmentResult.findMany(),
    );
    expect(selfView.length).toBeGreaterThan(0);

    // Fail-closed: no session context at all → zero rows.
    const anonymous = await prisma.assessmentResult.findMany();
    expect(anonymous).toHaveLength(0);
  });

  it('refresh rotation works end-to-end and reuse is rejected', async () => {
    const login = await http
      .post('/api/v1/auth/login')
      .send({ identifier: candidate.email, password: candidate.password })
      .expect(200);
    const rt = login.body.tokens.refreshToken;

    const rotated = await http.post('/api/v1/auth/refresh').send({ refreshToken: rt }).expect(200);
    expect(rotated.body.tokens.refreshToken).not.toBe(rt);

    await http.post('/api/v1/auth/refresh').send({ refreshToken: rt }).expect(401);
    await http
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rotated.body.tokens.refreshToken })
      .expect(401);
  });
});
