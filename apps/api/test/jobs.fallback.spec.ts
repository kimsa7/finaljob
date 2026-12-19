import { describe, expect, it, vi } from 'vitest';
import { JobsService } from '../src/jobs/jobs.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import type { NotificationsService } from '../src/notifications/notifications.service.js';
import type { SearchService } from '../src/search/search.service.js';
import { jobFilterQuery } from '@job1838/contracts';

const filters = jobFilterQuery.parse({ q: 'فروش' });

function makeService(opts: { ready: boolean; searchThrows?: boolean }) {
  const prisma = {
    $transaction: vi.fn().mockResolvedValue([0, []]),
    job: { count: vi.fn(), findMany: vi.fn() },
  } as unknown as PrismaService;
  const notifications = {} as NotificationsService;
  const search = {
    isReady: () => opts.ready,
    searchJobs: vi.fn().mockImplementation(async () => {
      if (opts.searchThrows) throw new Error('cluster down');
      return { ids: [], total: 0 };
    }),
  } as unknown as SearchService;
  return { service: new JobsService(prisma, notifications, search), prisma, search };
}

describe('jobs search fallback', () => {
  it('uses the database when OpenSearch is not ready', async () => {
    const { service, prisma, search } = makeService({ ready: false });
    const page = await service.list(filters);
    expect(page.items).toEqual([]);
    expect(prisma.$transaction).toHaveBeenCalled();
    expect(search.searchJobs).not.toHaveBeenCalled();
  });

  it('falls back to the database when hybrid search throws', async () => {
    const { service, prisma, search } = makeService({ ready: true, searchThrows: true });
    const page = await service.list(filters);
    expect(page.items).toEqual([]);
    expect(search.searchJobs).toHaveBeenCalled();
    expect(prisma.$transaction).toHaveBeenCalled();
  });

  it('uses hybrid results without touching the database when search succeeds', async () => {
    const { service, prisma, search } = makeService({ ready: true });
    await service.list(filters);
    expect(search.searchJobs).toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});