import { ForbiddenException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import type { Job, JobCreateInput, JobFilterQuery } from '@job1838/contracts';
import type { Page } from '@job1838/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { SearchService } from '../search/search.service.js';
import type { RequestUser } from '../common/request-types.js';

type JobWithRelations = {
  id: string;
  employerId: string;
  title: string;
  description: string;
  city: string;
  employmentType: Job['employmentType'];
  salaryMin: number | null;
  salaryMax: number | null;
  currency: Job['currency'];
  status: Job['status'];
  publishedAt: Date | null;
  createdAt: Date;
  organization: { name: string };
  skills: { skill: { id: string; name: string } }[];
};

@Injectable()
export class JobsService implements OnModuleInit {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly search: SearchService,
  ) {}

  /** Keep the search index consistent with the DB after restarts (dev-scale bulk). */
  async onModuleInit(): Promise<void> {
    if (!this.search.isReady()) return;
    try {
      const open = await this.prisma.job.findMany({ where: { status: 'OPEN' }, include: this.include });
      await this.search.reindexAll(open.map((j) => this.serialize(j)));
    } catch (err) {
      this.logger.warn(`startup reindex skipped: ${(err as Error).message}`);
    }
  }

  private indexInBackground(job: Job): void {
    if (!this.search.isReady()) return;
    void this.search.indexJob(job).catch((err: Error) => {
      this.logger.warn(`job index failed (${job.id}): ${err.message}`);
    });
  }

  private serialize(j: JobWithRelations): Job {
    return {
      id: j.id,
      employerId: j.employerId,
      organizationName: j.organization.name,
      title: j.title,
      description: j.description,
      city: j.city,
      employmentType: j.employmentType,
      salaryMin: j.salaryMin,
      salaryMax: j.salaryMax,
      currency: j.currency,
      status: j.status,
      skills: j.skills.map((s) => ({ id: s.skill.id, name: s.skill.name })),
      publishedAt: j.publishedAt?.toISOString() ?? null,
      createdAt: j.createdAt.toISOString(),
    };
  }

  private readonly include = {
    organization: { select: { name: true } },
    skills: { include: { skill: { select: { id: true, name: true } } } },
  } as const;

  async create(user: RequestUser, input: JobCreateInput): Promise<Job> {
    const employer = await this.prisma.employer.findUnique({ where: { userId: user.id } });
    if (!employer) throw new ForbiddenException({ code: 'FORBIDDEN' });
    const job = await this.prisma.job.create({
      data: {
        employerId: employer.id,
        organizationId: employer.organizationId,
        title: input.title,
        description: input.description,
        city: input.city,
        employmentType: input.employmentType,
        salaryMin: input.salaryMin,
        salaryMax: input.salaryMax,
        currency: input.currency,
        skills: { create: input.skillIds.map((skillId) => ({ skillId })) },
      },
      include: this.include,
    });
    const serialized = this.serialize(job);
    this.indexInBackground(serialized);
    return serialized;
  }

  async publish(user: RequestUser, jobId: string): Promise<Job> {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { employer: true },
    });
    if (!job) throw new NotFoundException({ code: 'NOT_FOUND' });
    if (job.employer.userId !== user.id && !user.roles.includes('SUPER_ADMIN')) {
      throw new ForbiddenException({ code: 'FORBIDDEN' });
    }
    const updated = await this.prisma.job.update({
      where: { id: jobId },
      data: { status: 'OPEN', publishedAt: new Date() },
      include: this.include,
    });
    void this.notifications.dispatch(job.employer.userId, 'job_published', { job: job.title });
    const serialized = this.serialize(updated);
    this.indexInBackground(serialized);
    return serialized;
  }

  async list(filters: JobFilterQuery): Promise<Page<Job>> {
    if (filters.q && this.search.isReady()) {
      try {
        return await this.listHybrid(filters as JobFilterQuery & { q: string });
      } catch (err) {
        this.logger.warn(`hybrid search failed, falling back to database: ${(err as Error).message}`);
      }
    }
    return this.listFromDb(filters);
  }

  /** Hybrid ranking from OpenSearch; Postgres stays the source of truth for hydration. */
  private async listHybrid(filters: JobFilterQuery & { q: string }): Promise<Page<Job>> {
    const { ids, total } = await this.search.searchJobs(filters);
    if (ids.length === 0) {
      return { items: [], total, page: filters.page, pageSize: filters.pageSize };
    }
    const rows = await this.prisma.job.findMany({
      where: { id: { in: ids }, status: 'OPEN' },
      include: this.include,
    });
    const byId = new Map(rows.map((j) => [j.id, j]));
    const items = ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [this.serialize(row)] : [];
    });
    return { items, total, page: filters.page, pageSize: filters.pageSize };
  }

  private async listFromDb(filters: JobFilterQuery): Promise<Page<Job>> {
    const where = {
      status: 'OPEN' as const,
      ...(filters.q
        ? { OR: [{ title: { contains: filters.q, mode: 'insensitive' as const } }, { description: { contains: filters.q, mode: 'insensitive' as const } }] }
        : {}),
      ...(filters.city ? { city: filters.city } : {}),
      ...(filters.employmentType ? { employmentType: filters.employmentType } : {}),
      ...(filters.salaryMin ? { salaryMax: { gte: filters.salaryMin } } : {}),
      ...(filters.skillId ? { skills: { some: { skillId: filters.skillId } } } : {}),
    };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.job.count({ where }),
      this.prisma.job.findMany({
        where,
        include: this.include,
        orderBy: { publishedAt: 'desc' },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
    ]);
    return { items: items.map((j) => this.serialize(j)), total, page: filters.page, pageSize: filters.pageSize };
  }

  async listMine(user: RequestUser): Promise<Job[]> {
    const employer = await this.prisma.employer.findUnique({ where: { userId: user.id } });
    if (!employer) throw new ForbiddenException({ code: 'FORBIDDEN' });
    const items = await this.prisma.job.findMany({
      where: { employerId: employer.id },
      include: this.include,
      orderBy: { createdAt: 'desc' },
    });
    return items.map((j) => this.serialize(j));
  }

  async get(jobId: string, user?: RequestUser): Promise<Job> {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { ...this.include, employer: true },
    });
    if (!job) throw new NotFoundException({ code: 'NOT_FOUND' });
    const isOwner = user && job.employer.userId === user.id;
    const isAdmin = user?.roles.includes('SUPER_ADMIN');
    if (job.status !== 'OPEN' && !isOwner && !isAdmin) {
      throw new NotFoundException({ code: 'NOT_FOUND' });
    }
    return this.serialize(job);
  }
}
