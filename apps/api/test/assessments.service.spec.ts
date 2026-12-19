import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictException, ForbiddenException, UnprocessableEntityException } from '@nestjs/common';
import type { InstrumentDefinition } from '@job1838/contracts';
import { AssessmentsService } from '../src/assessments/assessments.service.js';
import { CounselingService } from '../src/assessments/counseling.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import type { AuditService } from '../src/audit/audit.service.js';
import type { NotificationsService } from '../src/notifications/notifications.service.js';
import type { RequestUser } from '../src/common/request-types.js';

const L = (s: string) => ({ fa: s, en: s, hy: s });

const def: InstrumentDefinition = {
  version: 1,
  output: 'bigfive',
  likert: {
    min: 1,
    max: 5,
    labels: { fa: ['۱', '۲', '۳', '۴', '۵'], en: ['1', '2', '3', '4', '5'], hy: ['1', '2', '3', '4', '5'] },
  },
  disclaimer: L('non-clinical'),
  items: [1, 2, 3, 4, 5].map((i) => ({ id: `i${i}`, text: L(`item ${i}`) })),
  scales: [
    { key: 'A', label: L('Scale A'), items: ['i1', 'i2', 'i3'], reverse: ['i2'] },
    { key: 'B', label: L('Scale B'), items: ['i4', 'i5'], reverse: [] },
  ],
};

const fullAnswers = [
  { itemId: 'i1', value: 4 },
  { itemId: 'i2', value: 2 },
  { itemId: 'i3', value: 4 },
  { itemId: 'i4', value: 3 },
  { itemId: 'i5', value: 3 },
];

const candidateUser: RequestUser = { id: 'user1', roles: ['CANDIDATE'], branchId: null, mfaEnabled: false };
const psychologistUser: RequestUser = { id: 'psy1', roles: ['PSYCHOLOGIST'], branchId: null, mfaEnabled: false };

function makeTx() {
  return {
    candidate: { findUnique: vi.fn().mockResolvedValue({ id: 'cand1', userId: 'user1' }) },
    consent: {
      findFirst: vi.fn().mockResolvedValue({ id: 'consent1', type: 'PSYCHOMETRIC_TESTING', grantedAt: new Date(), revokedAt: null }),
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    assessmentAttempt: {
      findFirst: vi.fn().mockResolvedValue(null),
      findUnique: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    assessmentResult: { create: vi.fn(), update: vi.fn() },
    counselingSession: { findUnique: vi.fn(), findMany: vi.fn().mockResolvedValue([]), create: vi.fn(), update: vi.fn() },
    user: { findUniqueOrThrow: vi.fn().mockResolvedValue({ id: 'psy1', fullName: 'دکتر آزمایش' }) },
  };
}

type Tx = ReturnType<typeof makeTx>;

function makeServices(tx: Tx) {
  const prisma = {
    assessment: { findUnique: vi.fn().mockResolvedValue({ id: 'as1', kind: 'IPIP_BIG5', title: 'تست', isActive: true, definition: def }) },
    withContext: vi.fn(async (_ctx: unknown, fn: (t: Tx) => Promise<unknown>) => fn(tx)),
  } as unknown as PrismaService;
  const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
  const notifications = { dispatch: vi.fn().mockResolvedValue(undefined) } as unknown as NotificationsService;
  return {
    assessments: new AssessmentsService(prisma, audit, notifications),
    counseling: new CounselingService(prisma, audit, notifications),
    notifications,
    audit,
  };
}

const attemptBase = {
  id: 'att1',
  assessmentId: 'as1',
  candidateId: 'cand1',
  consentId: 'consent1',
  startedAt: new Date(),
  completedAt: null,
  assessment: { kind: 'IPIP_BIG5', title: 'تست', definition: def },
  result: null,
  candidate: { userId: 'user1', user: { fullName: 'سارا' } },
};

describe('AssessmentsService rules', () => {
  let tx: Tx;
  let svc: ReturnType<typeof makeServices>;

  beforeEach(() => {
    tx = makeTx();
    svc = makeServices(tx);
  });

  it('start requires an active PSYCHOMETRIC_TESTING consent', async () => {
    tx.consent.findFirst.mockResolvedValue(null);
    await expect(svc.assessments.startAttempt(candidateUser, { assessmentId: 'as1' })).rejects.toMatchObject({
      response: { code: 'CONSENT_REQUIRED' },
    });
    expect(tx.assessmentAttempt.create).not.toHaveBeenCalled();
  });

  it('start snapshots the consent id on the attempt', async () => {
    tx.assessmentAttempt.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      ...attemptBase,
      ...data,
      assessment: attemptBase.assessment,
      result: null,
    }));
    const summary = await svc.assessments.startAttempt(candidateUser, { assessmentId: 'as1' });
    expect(tx.assessmentAttempt.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ consentId: 'consent1' }) }),
    );
    expect(summary.state).toBe('IN_PROGRESS');
  });

  it('start without a candidate profile is forbidden', async () => {
    tx.candidate.findUnique.mockResolvedValue(null);
    await expect(svc.assessments.startAttempt(candidateUser, { assessmentId: 'as1' })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('submit scores server-side and stores the computed payload', async () => {
    tx.assessmentAttempt.findUnique.mockResolvedValue(attemptBase);
    tx.assessmentAttempt.update.mockResolvedValue({ ...attemptBase, completedAt: new Date() });
    tx.assessmentResult.create.mockImplementation(async ({ data }: { data: { payload: Record<string, unknown> } }) => ({
      id: 'res1',
      payload: data.payload,
      reviewedAt: null,
    }));
    const detail = await svc.assessments.submitAttempt(candidateUser, 'att1', { answers: fullAnswers });
    expect(detail.state).toBe('COMPLETED');
    expect(detail.result?.scales).toHaveLength(2);
    expect(detail.result?.review).toBeUndefined();
    expect(tx.assessmentResult.create).toHaveBeenCalled();
  });

  it('double submit is a conflict', async () => {
    tx.assessmentAttempt.findUnique.mockResolvedValue({ ...attemptBase, completedAt: new Date() });
    await expect(svc.assessments.submitAttempt(candidateUser, 'att1', { answers: fullAnswers })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('incomplete answers are rejected with INVALID_ANSWERS', async () => {
    tx.assessmentAttempt.findUnique.mockResolvedValue(attemptBase);
    await expect(
      svc.assessments.submitAttempt(candidateUser, 'att1', { answers: fullAnswers.slice(0, 3) }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it("another user's attempt is invisible (404)", async () => {
    tx.assessmentAttempt.findUnique.mockResolvedValue({
      ...attemptBase,
      candidate: { userId: 'someone-else', user: { fullName: 'x' } },
    });
    await expect(svc.assessments.getAttempt(candidateUser, 'att1')).rejects.toMatchObject({
      response: { code: 'NOT_FOUND' },
    });
  });

  it('review signs the payload and notifies the candidate', async () => {
    const payload = {
      instrumentKind: 'IPIP_BIG5',
      instrumentVersion: 1,
      output: 'bigfive',
      scales: [{ key: 'A', label: L('A'), score: 50, band: 'MEDIUM' }],
      disclaimer: L('non-clinical'),
      computedAt: new Date().toISOString(),
    };
    tx.assessmentAttempt.findUnique.mockResolvedValue({
      ...attemptBase,
      completedAt: new Date(),
      result: { id: 'res1', payload, reviewedAt: null },
    });
    tx.assessmentResult.update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'res1',
      payload: data.payload,
      reviewedAt: data.reviewedAt,
    }));
    const detail = await svc.assessments.reviewAttempt(psychologistUser, 'att1', {
      report: 'گزارش تفسیری کامل توسط کارشناس',
      recommendations: 'توصیه‌های مسیر شغلی',
    });
    expect(detail.state).toBe('REVIEWED');
    expect(detail.result?.review?.reviewerName).toBe('دکتر آزمایش');
    expect(svc.notifications.dispatch).toHaveBeenCalledWith('user1', 'assessment_reviewed', expect.anything());
  });

  it('double review is a conflict', async () => {
    tx.assessmentAttempt.findUnique.mockResolvedValue({
      ...attemptBase,
      completedAt: new Date(),
      result: { id: 'res1', payload: {}, reviewedAt: new Date() },
    });
    await expect(
      svc.assessments.reviewAttempt(psychologistUser, 'att1', { report: 'x'.repeat(20), recommendations: 'y'.repeat(10) }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('CounselingService rules', () => {
  let tx: Tx;
  let svc: ReturnType<typeof makeServices>;

  const sessionBase = {
    id: 'cs1',
    candidateId: 'cand1',
    specialistId: null,
    status: 'REQUESTED',
    topic: 'مسیر شغلی',
    notes: 'یادداشت محرمانه کارشناس',
    summary: null,
    requestedAt: new Date(),
    scheduledAt: null,
    completedAt: null,
    candidate: { userId: 'user1', user: { fullName: 'سارا' } },
    specialist: null,
  };

  beforeEach(() => {
    tx = makeTx();
    svc = makeServices(tx);
  });

  it('candidate views never expose specialist notes', async () => {
    tx.counselingSession.findMany.mockResolvedValue([{ ...sessionBase, status: 'COMPLETED', summary: 'خلاصه' }]);
    const mine = await svc.counseling.listMine(candidateUser);
    expect(mine[0]?.notes).toBeNull();
    expect(mine[0]?.summary).toBe('خلاصه');
  });

  it('staff queue exposes notes', async () => {
    tx.counselingSession.findMany.mockResolvedValue([sessionBase]);
    const queue = await svc.counseling.listQueue(psychologistUser);
    expect(queue[0]?.notes).toBe('یادداشت محرمانه کارشناس');
  });

  it('complete is only allowed from SCHEDULED', async () => {
    tx.counselingSession.findUnique.mockResolvedValue(sessionBase);
    await expect(
      svc.counseling.complete(psychologistUser, 'cs1', { summary: 'خلاصه جلسه مشاوره' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('schedule assigns the specialist and notifies the candidate', async () => {
    tx.counselingSession.findUnique.mockResolvedValue(sessionBase);
    tx.counselingSession.update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      ...sessionBase,
      ...data,
      specialist: { fullName: 'دکتر آزمایش' },
    }));
    const scheduled = await svc.counseling.schedule(psychologistUser, 'cs1', {
      scheduledAt: '2026-12-25T10:00:00.000Z',
    });
    expect(scheduled.status).toBe('SCHEDULED');
    expect(scheduled.specialistId).toBe('psy1');
    expect(svc.notifications.dispatch).toHaveBeenCalledWith('user1', 'counseling_scheduled', expect.anything());
  });

  it('cancel is rejected once completed', async () => {
    tx.counselingSession.findUnique.mockResolvedValue({ ...sessionBase, status: 'COMPLETED' });
    await expect(svc.counseling.cancel(candidateUser, 'cs1')).rejects.toBeInstanceOf(ConflictException);
  });

  it("a candidate cannot cancel someone else's session", async () => {
    tx.counselingSession.findUnique.mockResolvedValue({
      ...sessionBase,
      candidate: { userId: 'other', user: { fullName: 'دیگری' } },
    });
    await expect(svc.counseling.cancel(candidateUser, 'cs1')).rejects.toMatchObject({
      response: { code: 'NOT_FOUND' },
    });
  });
});