import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  CounselingCompleteInput,
  CounselingRequestInput,
  CounselingScheduleInput,
  CounselingSession,
} from '@job1838/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { RequestUser } from '../common/request-types.js';
import type { CounselingStatus } from '../generated/prisma/client.js';

const STAFF_ROLES = ['PSYCHOLOGIST', 'SPECIALIST', 'SUPER_ADMIN'] as const;

interface SessionRow {
  id: string;
  candidateId: string;
  specialistId: string | null;
  status: CounselingStatus;
  topic: string | null;
  notes: string | null;
  summary: string | null;
  requestedAt: Date;
  scheduledAt: Date | null;
  completedAt: Date | null;
  candidate: { userId: string; user: { fullName: string } };
  specialist: { fullName: string } | null;
}

const SESSION_INCLUDE = {
  candidate: { include: { user: true } },
  specialist: true,
} as const;

/**
 * Counseling sessions — confidential, RLS-isolated like psych results.
 * Lifecycle: REQUESTED → SCHEDULED → COMPLETED; cancel from REQUESTED/SCHEDULED.
 * `notes` are specialist-only and never serialized into candidate views.
 */
@Injectable()
export class CounselingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  private isStaff(user: RequestUser): boolean {
    return user.roles.some((r) => (STAFF_ROLES as readonly string[]).includes(r));
  }

  async request(user: RequestUser, input: CounselingRequestInput): Promise<CounselingSession> {
    const session = await this.prisma.withContext({ userId: user.id, roles: user.roles }, async (tx) => {
      const candidate = await tx.candidate.findUnique({ where: { userId: user.id } });
      if (!candidate) throw new ForbiddenException({ code: 'CANDIDATE_PROFILE_REQUIRED' });
      return tx.counselingSession.create({
        data: { candidateId: candidate.id, topic: input.topic ?? null },
        include: SESSION_INCLUDE,
      });
    });
    await this.audit.record({
      actorId: user.id,
      action: 'counseling.request',
      resource: 'counseling_session',
      resourceId: session.id,
      ip: null,
    });
    return this.serialize(session, false);
  }

  async listMine(user: RequestUser): Promise<CounselingSession[]> {
    const rows = await this.prisma.withContext({ userId: user.id, roles: user.roles }, async (tx) => {
      const candidate = await tx.candidate.findUnique({ where: { userId: user.id } });
      if (!candidate) return [];
      return tx.counselingSession.findMany({
        where: { candidateId: candidate.id },
        orderBy: { requestedAt: 'desc' },
        include: SESSION_INCLUDE,
      });
    });
    return rows.map((s) => this.serialize(s, false));
  }

  /** Staff see the full queue; an assigned specialist without staff roles sees only their own. */
  async listQueue(user: RequestUser): Promise<CounselingSession[]> {
    const rows = await this.prisma.withContext({ userId: user.id, roles: user.roles }, (tx) =>
      tx.counselingSession.findMany({
        where: this.isStaff(user) ? {} : { specialistId: user.id },
        orderBy: { requestedAt: 'asc' },
        include: SESSION_INCLUDE,
      }),
    );
    return rows.map((s) => this.serialize(s, true));
  }

  async schedule(user: RequestUser, id: string, input: CounselingScheduleInput): Promise<CounselingSession> {
    const session = await this.prisma.withContext({ userId: user.id, roles: user.roles }, async (tx) => {
      const row = await tx.counselingSession.findUnique({ where: { id }, include: SESSION_INCLUDE });
      if (!row) throw new NotFoundException({ code: 'NOT_FOUND' });
      if (row.status !== 'REQUESTED' && row.status !== 'SCHEDULED') {
        throw new ConflictException({ code: 'INVALID_COUNSELING_STATE', message: `cannot schedule from ${row.status}` });
      }
      return tx.counselingSession.update({
        where: { id },
        data: { status: 'SCHEDULED', scheduledAt: new Date(input.scheduledAt), specialistId: user.id },
        include: SESSION_INCLUDE,
      });
    });
    await this.audit.record({
      actorId: user.id,
      action: 'counseling.schedule',
      resource: 'counseling_session',
      resourceId: id,
      ip: null,
    });
    await this.notifications.dispatch(session.candidate.userId, 'counseling_scheduled', {
      date: input.scheduledAt,
    });
    return this.serialize(session, true);
  }

  async complete(user: RequestUser, id: string, input: CounselingCompleteInput): Promise<CounselingSession> {
    const session = await this.prisma.withContext({ userId: user.id, roles: user.roles }, async (tx) => {
      const row = await tx.counselingSession.findUnique({ where: { id }, include: SESSION_INCLUDE });
      if (!row) throw new NotFoundException({ code: 'NOT_FOUND' });
      if (row.status !== 'SCHEDULED') {
        throw new ConflictException({ code: 'INVALID_COUNSELING_STATE', message: `cannot complete from ${row.status}` });
      }
      return tx.counselingSession.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          summary: input.summary,
          notes: input.notes ?? null,
        },
        include: SESSION_INCLUDE,
      });
    });
    await this.audit.record({
      actorId: user.id,
      action: 'counseling.complete',
      resource: 'counseling_session',
      resourceId: id,
      ip: null,
    });
    await this.notifications.dispatch(session.candidate.userId, 'counseling_completed');
    return this.serialize(session, true);
  }

  /** Candidate may cancel their own open session; staff may cancel any open session. */
  async cancel(user: RequestUser, id: string): Promise<CounselingSession> {
    const session = await this.prisma.withContext({ userId: user.id, roles: user.roles }, async (tx) => {
      const row = await tx.counselingSession.findUnique({ where: { id }, include: SESSION_INCLUDE });
      if (!row) throw new NotFoundException({ code: 'NOT_FOUND' });
      if (!this.isStaff(user) && row.candidate.userId !== user.id && row.specialistId !== user.id) {
        throw new NotFoundException({ code: 'NOT_FOUND' });
      }
      if (row.status === 'COMPLETED' || row.status === 'CANCELLED') {
        throw new ConflictException({ code: 'INVALID_COUNSELING_STATE', message: `cannot cancel from ${row.status}` });
      }
      return tx.counselingSession.update({
        where: { id },
        data: { status: 'CANCELLED' },
        include: SESSION_INCLUDE,
      });
    });
    await this.audit.record({
      actorId: user.id,
      action: 'counseling.cancel',
      resource: 'counseling_session',
      resourceId: id,
      ip: null,
    });
    return this.serialize(session, this.isStaff(user));
  }

  private serialize(s: SessionRow, viewerIsStaff: boolean): CounselingSession {
    return {
      id: s.id,
      candidateId: s.candidateId,
      candidateName: s.candidate.user.fullName,
      specialistId: s.specialistId,
      specialistName: s.specialist?.fullName ?? null,
      status: s.status,
      topic: s.topic,
      notes: viewerIsStaff ? s.notes : null,
      summary: s.summary,
      requestedAt: s.requestedAt.toISOString(),
      scheduledAt: s.scheduledAt?.toISOString() ?? null,
      completedAt: s.completedAt?.toISOString() ?? null,
    };
  }
}