import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  assessmentResultPayload,
  instrumentDefinition,
  type AttemptDetail,
  type AttemptStartInput,
  type AttemptSubmitInput,
  type AttemptSummary,
  type ConsentGrantInput,
  type ConsentRecord,
  type InstrumentDetail,
  type InstrumentSummary,
  type ReviewInput,
} from '@job1838/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { RequestUser } from '../common/request-types.js';
import type { Locale } from '../generated/prisma/client.js';
import { computeResult } from './scoring.js';

const STAFF_REVIEW_ROLES = ['PSYCHOLOGIST', 'SPECIALIST', 'SUPER_ADMIN'] as const;

type AttemptRow = {
  id: string;
  assessmentId: string;
  candidateId: string;
  startedAt: Date;
  completedAt: Date | null;
  assessment: { kind: string; title: string };
  result: { payload: unknown; reviewedAt: Date | null } | null;
};

/**
 * Module 07 — Assessment Engine (PRD §4.2, §6.5; acceptance scenario 3).
 * Confidential by construction: every attempt/result access runs inside the
 * caller's RLS context; scoring is deterministic and server-side; interpretation
 * requires human specialist sign-off before the candidate sees a "reviewed" report.
 */
@Injectable()
export class AssessmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  /* ---------------- Instrument catalog (public) ---------------- */

  async listInstruments(): Promise<InstrumentSummary[]> {
    const rows = await this.prisma.assessment.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((a) => this.serializeSummary(a));
  }

  async getInstrument(id: string): Promise<InstrumentDetail> {
    const a = await this.prisma.assessment.findUnique({ where: { id } });
    if (!a || !a.isActive) throw new NotFoundException({ code: 'NOT_FOUND' });
    const definition = instrumentDefinition.parse(a.definition);
    return { ...this.serializeSummary(a), definition };
  }

  private serializeSummary(
    a: {
      id: string;
      kind: string;
      title: string;
      description: unknown;
      estimatedMinutes: number;
      version: number;
      definition: unknown;
    },
  ): InstrumentSummary {
    const desc = (a.description ?? {}) as Partial<Record<Locale, string>>;
    const def = (a.definition ?? {}) as { items?: unknown[] };
    return {
      id: a.id,
      kind: a.kind,
      title: a.title,
      description: {
        fa: desc.fa ?? '',
        en: desc.en ?? desc.fa ?? '',
        hy: desc.hy ?? desc.fa ?? '',
      },
      estimatedMinutes: a.estimatedMinutes,
      version: a.version,
      itemCount: Array.isArray(def.items) ? def.items.length : 0,
    };
  }

  /* ---------------- Consent (owner-only RLS) ---------------- */

  async grantConsent(user: RequestUser, input: ConsentGrantInput): Promise<ConsentRecord> {
    const record = await this.prisma.withContext({ userId: user.id, roles: user.roles }, async (tx) => {
      const existing = await tx.consent.findFirst({
        where: { userId: user.id, type: input.type, revokedAt: null },
        orderBy: { grantedAt: 'desc' },
      });
      if (existing) return existing;
      return tx.consent.create({ data: { userId: user.id, type: input.type } });
    });
    await this.audit.record({
      actorId: user.id,
      action: 'consent.grant',
      resource: 'consent',
      resourceId: record.id,
      ip: null,
      meta: { type: input.type },
    });
    return this.serializeConsent(record);
  }

  async listConsents(user: RequestUser): Promise<ConsentRecord[]> {
    const rows = await this.prisma.withContext({ userId: user.id, roles: user.roles }, (tx) =>
      tx.consent.findMany({ where: { userId: user.id }, orderBy: { grantedAt: 'desc' } }),
    );
    return rows.map((c) => this.serializeConsent(c));
  }

  async revokeConsent(user: RequestUser, id: string): Promise<void> {
    const result = await this.prisma.withContext({ userId: user.id, roles: user.roles }, (tx) =>
      tx.consent.updateMany({
        where: { id, userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    );
    if (result.count === 0) throw new NotFoundException({ code: 'NOT_FOUND' });
    await this.audit.record({
      actorId: user.id,
      action: 'consent.revoke',
      resource: 'consent',
      resourceId: id,
      ip: null,
    });
  }

  private serializeConsent(c: {
    id: string;
    type: ConsentRecord['type'];
    grantedAt: Date;
    revokedAt: Date | null;
  }): ConsentRecord {
    return {
      id: c.id,
      type: c.type,
      grantedAt: c.grantedAt.toISOString(),
      revokedAt: c.revokedAt?.toISOString() ?? null,
    };
  }

  /* ---------------- Attempts (candidate self-service) ---------------- */

  async startAttempt(user: RequestUser, input: AttemptStartInput): Promise<AttemptSummary> {
    const assessment = await this.prisma.assessment.findUnique({ where: { id: input.assessmentId } });
    if (!assessment || !assessment.isActive) throw new NotFoundException({ code: 'NOT_FOUND' });

    const attempt = await this.prisma.withContext({ userId: user.id, roles: user.roles }, async (tx) => {
      const candidate = await tx.candidate.findUnique({ where: { userId: user.id } });
      if (!candidate) throw new ForbiddenException({ code: 'CANDIDATE_PROFILE_REQUIRED' });

      // Explicit, separate psychometric consent is mandatory (PRD consent rule).
      const consent = await tx.consent.findFirst({
        where: { userId: user.id, type: 'PSYCHOMETRIC_TESTING', revokedAt: null },
      });
      if (!consent) throw new ForbiddenException({ code: 'CONSENT_REQUIRED' });

      // Idempotent start: an unfinished attempt for the same instrument is resumed.
      const inProgress = await tx.assessmentAttempt.findFirst({
        where: { candidateId: candidate.id, assessmentId: assessment.id, completedAt: null },
        include: { assessment: true, result: true },
      });
      if (inProgress) return inProgress;

      return tx.assessmentAttempt.create({
        data: {
          assessmentId: assessment.id,
          candidateId: candidate.id,
          consentId: consent.id,
        },
        include: { assessment: true, result: true },
      });
    });

    await this.audit.record({
      actorId: user.id,
      action: 'assessment.attempt.start',
      resource: 'assessment_attempt',
      resourceId: attempt.id,
      ip: null,
      meta: { instrument: assessment.kind, consentId: attempt.consentId },
    });
    return this.serializeAttempt(attempt);
  }

  async submitAttempt(user: RequestUser, attemptId: string, input: AttemptSubmitInput): Promise<AttemptDetail> {
    const detail = await this.prisma.withContext({ userId: user.id, roles: user.roles }, async (tx) => {
      const attempt = await tx.assessmentAttempt.findUnique({
        where: { id: attemptId },
        include: { assessment: true, result: true, candidate: true },
      });
      if (!attempt || attempt.candidate.userId !== user.id) throw new NotFoundException({ code: 'NOT_FOUND' });
      if (attempt.completedAt) throw new ConflictException({ code: 'ATTEMPT_ALREADY_COMPLETED' });

      const def = instrumentDefinition.parse(attempt.assessment.definition);
      let payload;
      try {
        payload = computeResult(def, attempt.assessment.kind, input.answers);
      } catch (err) {
        throw new UnprocessableEntityException({
          code: 'INVALID_ANSWERS',
          message: err instanceof Error ? err.message : 'invalid answers',
        });
      }

      const now = new Date();
      await tx.assessmentAttempt.update({
        where: { id: attempt.id },
        data: { answers: input.answers, completedAt: now },
      });
      const result = await tx.assessmentResult.create({
        data: { attemptId: attempt.id, payload: payload as object },
      });
      return { ...attempt, completedAt: now, result };
    });

    await this.audit.record({
      actorId: user.id,
      action: 'assessment.attempt.submit',
      resource: 'assessment_attempt',
      resourceId: attemptId,
      ip: null,
    });
    return this.serializeDetail(detail);
  }

  async listAttempts(user: RequestUser): Promise<AttemptSummary[]> {
    const rows = await this.prisma.withContext({ userId: user.id, roles: user.roles }, async (tx) => {
      const candidate = await tx.candidate.findUnique({ where: { userId: user.id } });
      if (!candidate) return [];
      return tx.assessmentAttempt.findMany({
        where: { candidateId: candidate.id },
        orderBy: { startedAt: 'desc' },
        include: { assessment: true, result: true },
      });
    });
    return rows.map((a) => this.serializeAttempt(a));
  }

  async getAttempt(user: RequestUser, attemptId: string): Promise<AttemptDetail> {
    const attempt = await this.prisma.withContext({ userId: user.id, roles: user.roles }, async (tx) => {
      const row = await tx.assessmentAttempt.findUnique({
        where: { id: attemptId },
        include: { assessment: true, result: true, candidate: true },
      });
      if (!row || row.candidate.userId !== user.id) throw new NotFoundException({ code: 'NOT_FOUND' });
      return row;
    });
    // PRD: reads of confidential psychological records are audited.
    await this.audit.record({
      actorId: user.id,
      action: 'assessment.attempt.read',
      resource: 'assessment_attempt',
      resourceId: attemptId,
      ip: null,
    });
    return this.serializeDetail(attempt);
  }

  /** Right to erasure: deleting the attempt cascades its confidential result. */
  async deleteAttempt(user: RequestUser, attemptId: string): Promise<void> {
    await this.prisma.withContext({ userId: user.id, roles: user.roles }, async (tx) => {
      const row = await tx.assessmentAttempt.findUnique({
        where: { id: attemptId },
        include: { candidate: true },
      });
      if (!row || row.candidate.userId !== user.id) throw new NotFoundException({ code: 'NOT_FOUND' });
      await tx.assessmentAttempt.delete({ where: { id: attemptId } });
    });
    await this.audit.record({
      actorId: user.id,
      action: 'assessment.attempt.delete',
      resource: 'assessment_attempt',
      resourceId: attemptId,
      ip: null,
    });
  }

  /* ---------------- Specialist review & sign-off (scenario 3) ---------------- */

  async listPendingReviews(user: RequestUser) {
    const rows = await this.prisma.withContext({ userId: user.id, roles: user.roles }, (tx) =>
      tx.assessmentAttempt.findMany({
        where: { completedAt: { not: null }, result: { reviewedAt: null } },
        orderBy: { completedAt: 'asc' },
        include: { assessment: true, result: true, candidate: { include: { user: true } } },
      }),
    );
    return rows.map((a) => ({
      attemptId: a.id,
      candidateId: a.candidateId,
      candidateName: a.candidate.user.fullName,
      instrumentKind: a.assessment.kind,
      instrumentTitle: a.assessment.title,
      completedAt: a.completedAt?.toISOString() ?? null,
      payload: a.result ? assessmentResultPayload.parse(a.result.payload) : null,
    }));
  }

  async reviewAttempt(user: RequestUser, attemptId: string, input: ReviewInput): Promise<AttemptDetail> {
    const detail = await this.prisma.withContext({ userId: user.id, roles: user.roles }, async (tx) => {
      const attempt = await tx.assessmentAttempt.findUnique({
        where: { id: attemptId },
        include: { assessment: true, result: true, candidate: { include: { user: true } } },
      });
      if (!attempt || !attempt.result) throw new NotFoundException({ code: 'NOT_FOUND' });
      if (attempt.result.reviewedAt) throw new ConflictException({ code: 'ALREADY_REVIEWED' });

      const reviewer = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      const now = new Date();
      const payload = assessmentResultPayload.parse(attempt.result.payload);
      payload.review = {
        report: input.report,
        recommendations: input.recommendations,
        reviewerName: reviewer.fullName,
        reviewedAt: now.toISOString(),
      };
      const result = await tx.assessmentResult.update({
        where: { id: attempt.result.id },
        data: { reviewedBy: user.id, reviewedAt: now, payload: payload as object },
      });
      return { ...attempt, result };
    });

    await this.audit.record({
      actorId: user.id,
      action: 'assessment.review.sign',
      resource: 'assessment_result',
      resourceId: detail.result?.id ?? null,
      ip: null,
      meta: { attemptId },
    });
    await this.notifications.dispatch(detail.candidate.userId, 'assessment_reviewed', {
      instrument: detail.assessment.title,
    });
    return this.serializeDetail(detail);
  }

  /* ---------------- Serialization ---------------- */

  private stateOf(a: { completedAt: Date | null; result?: { reviewedAt: Date | null } | null }): AttemptSummary['state'] {
    if (a.result?.reviewedAt) return 'REVIEWED';
    if (a.completedAt) return 'COMPLETED';
    return 'IN_PROGRESS';
  }

  private serializeAttempt(a: AttemptRow): AttemptSummary {
    return {
      id: a.id,
      assessmentId: a.assessmentId,
      instrumentKind: a.assessment.kind,
      instrumentTitle: a.assessment.title,
      state: this.stateOf(a),
      startedAt: a.startedAt.toISOString(),
      completedAt: a.completedAt?.toISOString() ?? null,
      reviewedAt: a.result?.reviewedAt?.toISOString() ?? null,
    };
  }

  private serializeDetail(
    a: AttemptRow & { result: { payload: unknown; reviewedAt: Date | null } | null },
  ): AttemptDetail {
    return {
      ...this.serializeAttempt(a),
      result: a.result ? assessmentResultPayload.parse(a.result.payload) : null,
    };
  }
}

export { STAFF_REVIEW_ROLES };