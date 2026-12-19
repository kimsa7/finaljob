import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { NotificationsService } from '../src/notifications/notifications.service.js';
import { renderTemplate } from '../src/notifications/templates.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import type { EmailProvider, SmsProvider } from '../src/notifications/channels.js';

function mockPrisma() {
  return {
    user: { findUnique: vi.fn() },
    notification: {
      create: vi.fn(async ({ data }: { data: { channel: string } }) => ({
        id: `n-${data.channel}`,
        channel: data.channel,
      })),
      update: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      count: vi.fn().mockResolvedValue(0),
      findMany: vi.fn().mockResolvedValue([]),
    },
    $transaction: vi.fn((arg: unknown) =>
      Array.isArray(arg) ? Promise.all(arg) : Promise.resolve([]),
    ),
  };
}

const faUser = {
  id: 'u1',
  email: 'sara@example.com',
  phone: '09120000000',
  locale: 'fa',
  fullName: 'سارا',
};

describe('NotificationsService', () => {
  let prisma: ReturnType<typeof mockPrisma>;
  let email: { name: string; send: ReturnType<typeof vi.fn> };
  let sms: { name: string; send: ReturnType<typeof vi.fn> };
  let service: NotificationsService;

  beforeEach(() => {
    prisma = mockPrisma();
    email = { name: 'mock', send: vi.fn().mockResolvedValue(undefined) };
    sms = { name: 'mock', send: vi.fn().mockResolvedValue(undefined) };
    service = new NotificationsService(
      prisma as unknown as PrismaService,
      email as unknown as EmailProvider,
      sms as unknown as SmsProvider,
    );
  });

  it('fans out to IN_APP + EMAIL + SMS and renders the fa template', async () => {
    prisma.user.findUnique.mockResolvedValue(faUser);
    await service.dispatch('u1', 'welcome', { name: 'سارا' });

    expect(prisma.notification.create).toHaveBeenCalledTimes(3);
    const channels = prisma.notification.create.mock.calls.map(
      (c: [{ data: { channel: string } }]) => c[0].data.channel,
    );
    expect(channels).toEqual(['IN_APP', 'EMAIL', 'SMS']);
    const payload = prisma.notification.create.mock.calls[0][0].data.payload;
    expect(payload.title).toContain('خوش آمدید');
    expect(payload.body).toContain('سارا');
    expect(email.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'sara@example.com', subject: payload.title }),
    );
    expect(sms.send).toHaveBeenCalledWith(expect.objectContaining({ to: '09120000000' }));
  });

  it('skips SMS when the user has no phone', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...faUser, phone: null });
    await service.dispatch('u1', 'welcome', { name: 'سارا' });
    expect(prisma.notification.create).toHaveBeenCalledTimes(2);
    expect(sms.send).not.toHaveBeenCalled();
  });

  it('survives email delivery failure and leaves the EMAIL row unsent', async () => {
    prisma.user.findUnique.mockResolvedValue(faUser);
    email.send.mockRejectedValue(new Error('smtp down'));
    await expect(service.dispatch('u1', 'welcome', {})).resolves.toBeUndefined();
    const updatedIds = prisma.notification.update.mock.calls.map(
      (c: [{ where: { id: string } }]) => c[0].where.id,
    );
    expect(updatedIds).toContain('n-IN_APP');
    expect(updatedIds).not.toContain('n-EMAIL');
  });

  it('never throws into the business flow when persistence fails', async () => {
    prisma.user.findUnique.mockRejectedValue(new Error('db down'));
    await expect(service.dispatch('u1', 'welcome', {})).resolves.toBeUndefined();
  });

  it('lists only the user\'s own IN_APP rows, honoring unreadOnly', async () => {
    prisma.notification.count.mockResolvedValue(1);
    prisma.notification.findMany.mockResolvedValue([
      {
        id: 'n1',
        channel: 'IN_APP',
        template: 'welcome',
        payload: { title: 't', body: 'b' },
        readAt: null,
        createdAt: new Date('2026-12-19T00:00:00Z'),
      },
    ]);
    const page = await service.list('u1', { page: 1, pageSize: 20, unreadOnly: true });
    const expectedWhere = { userId: 'u1', channel: 'IN_APP', readAt: null };
    expect(prisma.notification.count).toHaveBeenCalledWith({ where: expectedWhere });
    expect(prisma.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expectedWhere }),
    );
    expect(page.total).toBe(1);
    expect(page.items[0]).toMatchObject({ id: 'n1', title: 't', body: 'b', readAt: null });
  });

  it('markRead rejects foreign notification ids with NOT_FOUND', async () => {
    prisma.notification.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.markRead('u1', 'foreign-id')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('markRead is record-scoped to the owner', async () => {
    await service.markRead('u1', 'n1');
    expect(prisma.notification.updateMany).toHaveBeenCalledWith({
      where: { id: 'n1', userId: 'u1', channel: 'IN_APP' },
      data: { readAt: expect.any(Date) },
    });
  });

  it('unreadCount counts only unread IN_APP rows', async () => {
    prisma.notification.count.mockResolvedValue(4);
    await expect(service.unreadCount('u1')).resolves.toBe(4);
    expect(prisma.notification.count).toHaveBeenCalledWith({
      where: { userId: 'u1', channel: 'IN_APP', readAt: null },
    });
  });
});

describe('renderTemplate', () => {
  it('localizes the {status} enum per recipient locale', () => {
    expect(renderTemplate('application_status', 'fa', { job: 'فروش', status: 'INTERVIEW' }).body)
      .toContain('مصاحبه');
    expect(renderTemplate('application_status', 'en', { job: 'Sales', status: 'INTERVIEW' }).body)
      .toContain('Interview');
    expect(renderTemplate('application_status', 'hy', { job: 'Sales', status: 'HIRED' }).body)
      .toContain('Ընդունված');
  });
});