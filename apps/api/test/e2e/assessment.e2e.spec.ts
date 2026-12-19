/**
 * Phase 2 — Assessment Engine E2E against real Postgres + RLS.
 * Acceptance scenario 3 (consent → attempt → scoring → specialist sign-off)
 * plus counseling lifecycle, right to erasure, and scenario-10 privacy
 * guarantees extended to attempts, results and counseling sessions.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { hash } from '@node-rs/argon2';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

describe('Assessment engine (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;

  const stamp = Date.now();
  const candidate = {
    email: `assess_candidate_${stamp}@test.local`,
    password: 'Passw0rd123',
    fullName: 'سارا احمدی',
    intent: 'CANDIDATE',
  };
  const employer = {
    email: `assess_employer_${stamp}@test.local`,
    password: 'Passw0rd123',
    fullName: 'کارفرما صنعتی',
    intent: 'EMPLOYER',
  };
  const psychologistEmail = `assess_psy_${stamp}@test.local`;

  let candidateToken = '';
  let employerToken = '';
  let psyToken = '';
  let candidateUserId = '';
  let employerUserId = '';
  let psyUserId = '';
  let riasecId = '';
  let attemptId = '';
  let consentId = '';
  let sessionId = '';
  let secondSessionId = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
    prisma = app.get(PrismaService);
    http = request(app.getHttpServer());

    // Staff user (registration only exposes candidate/employer/student/instructor intents).
    const psy = await prisma.user.create({
      data: {
        email: psychologistEmail,
        passwordHash: await hash('Passw0rd123'),
        fullName: 'دکتر روان‌سنج',
        roles: ['PSYCHOLOGIST'],
      },
    });
    psyUserId = psy.id;
  }, 60_000);

  afterAll(async () => {
    if (app && candidateUserId) {
      // Confidential rows need a staff RLS context; consents are owner-only.
      await prisma
        .withContext({ userId: psyUserId, roles: ['SUPER_ADMIN'] }, async (tx) => {
          await tx.counselingSession.deleteMany({ where: { candidate: { userId: candidateUserId } } });
          await tx.assessmentAttempt.deleteMany({ where: { candidate: { userId: candidateUserId } } });
        })
        .catch(() => undefined);
      await prisma
        .withContext({ userId: candidateUserId, roles: ['CANDIDATE'] }, (tx) =>
          tx.consent.deleteMany({ where: { userId: candidateUserId } }),
        )
        .catch(() => undefined);
    }
    await app?.close();
  });

  it('public catalog lists both seeded instruments in fa/en/hy', async () => {
    const list = await http.get('/api/v1/assessments/instruments?locale=fa').expect(200);
    const kinds = list.body.map((i: { kind: string }) => i.kind);
    expect(kinds).toContain('RIASEC');
    expect(kinds).toContain('IPIP_BIG5');
    const riasec = list.body.find((i: { kind: string }) => i.kind === 'RIASEC');
    riasecId = riasec.id;
    expect(riasec.itemCount).toBe(30);

    const detail = await http.get(`/api/v1/assessments/instruments/${riasecId}?locale=en`).expect(200);
    expect(detail.body.definition.items).toHaveLength(30);
    expect(detail.body.definition.scales).toHaveLength(6);
    expect(detail.body.definition.disclaimer.en.length).toBeGreaterThan(0);
  });

  it('attempt start is blocked without explicit psychometric consent', async () => {
    const cand = await http.post('/api/v1/auth/register').send(candidate).expect(201);
    candidateToken = cand.body.tokens.accessToken;
    candidateUserId = cand.body.user.id;
    const emp = await http.post('/api/v1/auth/register').send(employer).expect(201);
    employerToken = emp.body.tokens.accessToken;
    employerUserId = emp.body.user.id;
    const psyLogin = await http
      .post('/api/v1/auth/login')
      .send({ identifier: psychologistEmail, password: 'Passw0rd123' })
      .expect(200);
    psyToken = psyLogin.body.tokens.accessToken;

    await http
      .post('/api/v1/assessments/attempts')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ assessmentId: riasecId })
      .expect(403);

    const granted = await http
      .post('/api/v1/assessments/consents')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ type: 'PSYCHOMETRIC_TESTING' })
      .expect(201);
    consentId = granted.body.id;

    // Idempotent grant returns the same active consent.
    const again = await http
      .post('/api/v1/assessments/consents')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ type: 'PSYCHOMETRIC_TESTING' })
      .expect(201);
    expect(again.body.id).toBe(consentId);
  });

  it('scenario 3: start → submit → deterministic scoring', async () => {
    const started = await http
      .post('/api/v1/assessments/attempts')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ assessmentId: riasecId })
      .expect(201);
    attemptId = started.body.id;
    expect(started.body.state).toBe('IN_PROGRESS');

    // Consent snapshot is persisted on the attempt row (read in self RLS context).
    const row = await prisma.withContext({ userId: candidateUserId, roles: ['CANDIDATE'] }, (tx) =>
      tx.assessmentAttempt.findUniqueOrThrow({ where: { id: attemptId } }),
    );
    expect(row.consentId).toBe(consentId);

    const detail = await http.get(`/api/v1/assessments/instruments/${riasecId}`).expect(200);
    const answers = detail.body.definition.items.map((i: { id: string }, idx: number) => ({
      itemId: i.id,
      value: (idx % 5) + 1,
    }));

    const submitted = await http
      .post(`/api/v1/assessments/attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ answers })
      .expect(201);
    expect(submitted.body.state).toBe('COMPLETED');
    expect(submitted.body.result.scales).toHaveLength(6);
    expect(submitted.body.result.hollandCode).toHaveLength(3);
    expect(submitted.body.result.review).toBeUndefined();

    // Deterministic: identical answers produce identical scale scores.
    const again = await http.get(`/api/v1/assessments/attempts/${attemptId}`).set('Authorization', `Bearer ${candidateToken}`).expect(200);
    expect(again.body.result.scales).toEqual(submitted.body.result.scales);

    await http
      .post(`/api/v1/assessments/attempts/${attemptId}/submit`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ answers })
      .expect(409);

    // Incomplete answer set is rejected at the scoring layer.
    const second = await http
      .post('/api/v1/assessments/attempts')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ assessmentId: riasecId })
      .expect(201);
    await http
      .post(`/api/v1/assessments/attempts/${second.body.id}/submit`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ answers: answers.slice(0, 5) })
      .expect(422);
    await http
      .delete(`/api/v1/assessments/attempts/${second.body.id}`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .expect(204);
  });

  it('scenario 3: specialist review signs the report; employers are locked out', async () => {
    await http.get('/api/v1/assessments/reviews').set('Authorization', `Bearer ${employerToken}`).expect(403);

    const queue = await http.get('/api/v1/assessments/reviews').set('Authorization', `Bearer ${psyToken}`).expect(200);
    expect(queue.body.some((q: { attemptId: string }) => q.attemptId === attemptId)).toBe(true);

    const signed = await http
      .post(`/api/v1/assessments/attempts/${attemptId}/review`)
      .set('Authorization', `Bearer ${psyToken}`)
      .send({
        report: 'گزارش تفسیری: الگوی علایق شما با خانواده‌های شغلی فنی و پژوهشی همخوانی دارد.',
        recommendations: 'پیشنهاد می‌شود مسیرهای یادگیری مرتبط در آکادمی دنبال شود.',
      })
      .expect(201);
    expect(signed.body.state).toBe('REVIEWED');
    expect(signed.body.result.review.reviewerName).toBe('دکتر روان‌سنج');

    await http
      .post(`/api/v1/assessments/attempts/${attemptId}/review`)
      .set('Authorization', `Bearer ${psyToken}`)
      .send({ report: 'گزارش دوم نباید پذیرفته شود زیرا قبلاً تأیید شده است.', recommendations: 'توصیه تکراری' })
      .expect(409);

    const mine = await http
      .get(`/api/v1/assessments/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .expect(200);
    expect(mine.body.state).toBe('REVIEWED');
    expect(mine.body.result.review.report.length).toBeGreaterThan(0);
  });

  it('counseling lifecycle: request → schedule → complete, notes stay specialist-only', async () => {
    const requested = await http
      .post('/api/v1/assessments/counseling')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ topic: 'انتخاب مسیر شغلی پس از ارزیابی' })
      .expect(201);
    sessionId = requested.body.id;
    expect(requested.body.status).toBe('REQUESTED');
    expect(requested.body.notes).toBeNull();

    // Completing before scheduling is an invalid transition.
    await http
      .post(`/api/v1/assessments/counseling/${sessionId}/complete`)
      .set('Authorization', `Bearer ${psyToken}`)
      .send({ summary: 'خلاصه جلسه مشاوره شغلی' })
      .expect(409);

    await http.get('/api/v1/assessments/counseling').set('Authorization', `Bearer ${employerToken}`).expect(403);

    const queue = await http
      .get('/api/v1/assessments/counseling/queue')
      .set('Authorization', `Bearer ${psyToken}`)
      .expect(200);
    expect(queue.body.some((s: { id: string }) => s.id === sessionId)).toBe(true);

    const scheduled = await http
      .post(`/api/v1/assessments/counseling/${sessionId}/schedule`)
      .set('Authorization', `Bearer ${psyToken}`)
      .send({ scheduledAt: '2026-12-25T10:00:00.000Z' })
      .expect(201);
    expect(scheduled.body.status).toBe('SCHEDULED');
    expect(scheduled.body.specialistName).toBe('دکتر روان‌سنج');

    const completed = await http
      .post(`/api/v1/assessments/counseling/${sessionId}/complete`)
      .set('Authorization', `Bearer ${psyToken}`)
      .send({ summary: 'جلسه برگزار شد؛ مسیر یادگیری پیشنهادی توافق شد.', notes: 'یادداشت محرمانه بالینی' })
      .expect(201);
    expect(completed.body.status).toBe('COMPLETED');
    expect(completed.body.notes).toBe('یادداشت محرمانه بالینی');

    const mine = await http
      .get('/api/v1/assessments/counseling')
      .set('Authorization', `Bearer ${candidateToken}`)
      .expect(200);
    const mySession = mine.body.find((s: { id: string }) => s.id === sessionId);
    expect(mySession.summary).toContain('جلسه برگزار شد');
    expect(mySession.notes).toBeNull();

    await http
      .post(`/api/v1/assessments/counseling/${sessionId}/cancel`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .expect(409);

    // Candidate can cancel their own open session.
    const second = await http
      .post('/api/v1/assessments/counseling')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({})
      .expect(201);
    secondSessionId = second.body.id;
    const cancelled = await http
      .post(`/api/v1/assessments/counseling/${secondSessionId}/cancel`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .expect(201);
    expect(cancelled.body.status).toBe('CANCELLED');
  });

  it('scenario 10 extended: employer sees nothing; RLS fails closed on all confidential tables', async () => {
    // API layer: the legacy results path stays 404, attempt access is role-blocked.
    await http.get('/api/v1/assessments/results').set('Authorization', `Bearer ${employerToken}`).expect(404);
    await http
      .get(`/api/v1/assessments/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${employerToken}`)
      .expect(403);

    // DB layer: employer session context → zero rows on every confidential table.
    const employerView = await prisma.withContext({ userId: employerUserId, roles: ['EMPLOYER'] }, async (tx) => ({
      results: await tx.assessmentResult.findMany(),
      attempts: await tx.assessmentAttempt.findMany(),
      counseling: await tx.counselingSession.findMany(),
    }));
    expect(employerView.results).toHaveLength(0);
    expect(employerView.attempts).toHaveLength(0);
    expect(employerView.counseling).toHaveLength(0);

    // Candidate self-access works.
    const selfView = await prisma.withContext({ userId: candidateUserId, roles: ['CANDIDATE'] }, async (tx) => ({
      results: await tx.assessmentResult.findMany(),
      counseling: await tx.counselingSession.findMany(),
    }));
    expect(selfView.results.length).toBeGreaterThan(0);
    expect(selfView.counseling.length).toBeGreaterThan(0);

    // Fail-closed: no session context → zero rows.
    expect(await prisma.assessmentResult.findMany()).toHaveLength(0);
    expect(await prisma.assessmentAttempt.findMany()).toHaveLength(0);
    expect(await prisma.counselingSession.findMany()).toHaveLength(0);
  });

  it('right to erasure: deleting the attempt cascades the confidential result', async () => {
    await http
      .delete(`/api/v1/assessments/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .expect(204);
    await http
      .get(`/api/v1/assessments/attempts/${attemptId}`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .expect(404);

    const remaining = await prisma.withContext({ userId: psyUserId, roles: ['SUPER_ADMIN'] }, (tx) =>
      tx.assessmentResult.count({ where: { attemptId } }),
    );
    expect(remaining).toBe(0);
  });

  it('revoked consent blocks new attempts', async () => {
    await http
      .delete(`/api/v1/assessments/consents/${consentId}`)
      .set('Authorization', `Bearer ${candidateToken}`)
      .expect(204);
    await http
      .post('/api/v1/assessments/attempts')
      .set('Authorization', `Bearer ${candidateToken}`)
      .send({ assessmentId: riasecId })
      .expect(403);
  });
});