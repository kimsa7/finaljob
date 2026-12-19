import {
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  canTransition,
  RETENTION_CHECKPOINTS_DAYS,
  type Application,
  type ApplyInput,
  type TransitionInput,
} from '@job1838/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { RequestUser } from '../common/request-types.js';
import type { ApplicationStatus } from '../generated/prisma/client.js';

const REFERRAL_ROLES = ['SPECIALIST', 'HR', 'DEPARTMENT_ADMIN', 'SUPER_ADMIN'] as const;
const PIPELINE_ROLES = ['EMPLOYER', 'SPECIALIST', 'HR', 'DEPARTMENT_ADMIN', 'SUPER_ADMIN'] as const;

@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  private serialize(a: {
    id: string;
    jobId: string;
    candidateId: string;
    resumeId: string;
    status: ApplicationStatus;
    coverNote: string | null;
    createdAt: Date;
    history: { status: ApplicationStatus; note: string | null; changedById: string; at: Date }[];
  }): Application {
    return {
      id: a.id,
      jobId: a.jobId,
      candidateId: a.candidateId,
      resumeId: a.resumeId,
      status: a.status,
      coverNote: a.coverNote,
      history: a.history.map((h) => ({
        status: h.status,
        note: h.note,
        changedBy: h.changedById,
        at: h.at.toISOString(),
      })),
      createdAt: a.createdAt.toISOString(),
    };
  }

  private readonly include = { history: { orderBy: { at: 'asc' as const } } } as const;

  async apply(userId: string, input: ApplyInput): Promise<Application> {
    const candidate = await this.prisma.candidate.findUnique({ where: { userId } });
    if (!candidate) throw new ForbiddenException({ code: 'FORBIDDEN' });

    const [resume, job] = await Promise.all([
      this.prisma.resume.findUnique({ where: { id: input.resumeId } }),
      this.prisma.job.findUnique({
        where: { id: input.jobId },
        include: {
          organization: { select: { name: true } },
          employer: { select: { userId: true } },
        },
      }),
    ]);
    if (!resume || resume.candidateId !== candidate.id) {
      throw new NotFoundException({ code: 'NOT_FOUND' });
    }
    if (!job || job.status !== 'OPEN') throw new NotFoundException({ code: 'NOT_FOUND' });

    const existing = await this.prisma.application.findUnique({
      where: { jobId_candidateId: { jobId: input.jobId, candidateId: candidate.id } },
    });
    if (existing) throw new ConflictException({ code: 'CONFLICT' });

    const created = await this.prisma.application.create({
      data: {
        jobId: input.jobId,
        candidateId: candidate.id,
        resumeId: input.resumeId,
        coverNote: input.coverNote,
        history: { create: { status: 'SUBMITTED', changedById: userId } },
      },
      include: this.include,
    });
    void this.notifications.dispatch(userId, 'application_submitted', {
      job: job.title,
      org: job.organization.name,
    });
    void this.notifications.dispatch(job.employer.userId, 'new_application', { job: job.title });
    return this.serialize(created);
  }

  async listMine(userId: string): Promise<Application[]> {
    const candidate = await this.prisma.candidate.findUnique({ where: { userId } });
    if (!candidate) throw new ForbiddenException({ code: 'FORBIDDEN' });
    const rows = await this.prisma.application.findMany({
      where: { candidateId: candidate.id },
      include: this.include,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((a) => this.serialize(a));
  }

  async listForJob(user: RequestUser, jobId: string): Promise<Application[]> {
    const job = await this.prisma.job.findUnique({ where: { id: jobId }, include: { employer: true } });
    if (!job) throw new NotFoundException({ code: 'NOT_FOUND' });
    const isOwner = job.employer.userId === user.id;
    const isStaff = user.roles.some((r) => (PIPELINE_ROLES as readonly string[]).includes(r) && r !== 'EMPLOYER');
    if (!isOwner && !isStaff) throw new ForbiddenException({ code: 'FORBIDDEN' });
    const rows = await this.prisma.application.findMany({
      where: { jobId },
      include: this.include,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((a) => this.serialize(a));
  }

  async getResumeForApplication(user: RequestUser, applicationId: string) {
    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: { job: { include: { employer: true } }, resume: true },
    });
    if (!application) throw new NotFoundException({ code: 'NOT_FOUND' });
    const isEmployerOwner = application.job.employer.userId === user.id;
    const isStaff = user.roles.some((r) => (PIPELINE_ROLES as readonly string[]).includes(r) && r !== 'EMPLOYER');
    if (!isEmployerOwner && !isStaff) throw new ForbiddenException({ code: 'FORBIDDEN' });
    const r = application.resume;
    return {
      id: r.id,
      candidateId: r.candidateId,
      name: r.name,
      headline: r.headline,
      sections: r.sections,
      isDefault: r.isDefault,
      version: r.version,
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  async transition(user: RequestUser, applicationId: string, input: TransitionInput): Promise<Application> {
    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: { job: { include: { employer: true } }, candidate: true },
    });
    if (!application) throw new NotFoundException({ code: 'NOT_FOUND' });

    const isCandidateOwner = application.candidate.userId === user.id;
    const isEmployerOwner = application.job.employer.userId === user.id;
    const isStaff = user.roles.some((r) => (PIPELINE_ROLES as readonly string[]).includes(r) && r !== 'EMPLOYER');

    if (input.to === 'WITHDRAWN') {
      if (!isCandidateOwner) throw new ForbiddenException({ code: 'FORBIDDEN' });
    } else if (input.to === 'REFERRED') {
      if (!user.roles.some((r) => (REFERRAL_ROLES as readonly string[]).includes(r))) {
        throw new ForbiddenException({ code: 'FORBIDDEN' });
      }
    } else if (!isEmployerOwner && !isStaff) {
      throw new ForbiddenException({ code: 'FORBIDDEN' });
    }

    if (!canTransition(application.status, input.to)) {
      throw new HttpException({ code: 'INVALID_TRANSITION' }, 422);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const a = await tx.application.update({
        where: { id: applicationId },
        data: {
          status: input.to,
          history: { create: { status: input.to, note: input.note, changedById: user.id } },
        },
        include: this.include,
      });
      if (input.to === 'HIRED') {
        const now = Date.now();
        await tx.retentionCheckin.createMany({
          data: RETENTION_CHECKPOINTS_DAYS.map((days) => ({
            applicationId,
            checkpointDays: days,
            dueAt: new Date(now + days * 86_400_000),
          })),
          skipDuplicates: true,
        });
      }
      return a;
    });
    void this.notifications.dispatch(application.candidate.userId, 'application_status', {
      job: application.job.title,
      status: input.to,
    });
    return this.serialize(updated);
  }
}
