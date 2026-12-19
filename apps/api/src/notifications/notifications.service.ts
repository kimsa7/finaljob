import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Notification, NotificationListQuery, Page } from '@job1838/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import type { NotificationChannel } from '../generated/prisma/client.js';
import { EMAIL_PROVIDER, SMS_PROVIDER, type EmailProvider, type SmsProvider } from './channels.js';
import { renderTemplate, type NotificationTemplate } from './templates.js';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(EMAIL_PROVIDER) private readonly email: EmailProvider,
    @Inject(SMS_PROVIDER) private readonly sms: SmsProvider,
  ) {}

  /**
   * Fan-out to IN_APP (always) + EMAIL/SMS when the user has those contacts.
   * Never throws into the caller's business flow — delivery failures are logged
   * and leave sentAt null for later retry.
   */
  async dispatch(
    userId: string,
    template: NotificationTemplate,
    vars: Record<string, string> = {},
  ): Promise<void> {
    try {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user) return;

      const { title, body } = renderTemplate(template, user.locale, vars);
      const payload = { ...vars, title, body };
      const channels: NotificationChannel[] = ['IN_APP'];
      if (user.email) channels.push('EMAIL');
      if (user.phone) channels.push('SMS');

      const rows = await this.prisma.$transaction(
        channels.map((channel) =>
          this.prisma.notification.create({ data: { userId, channel, template, payload } }),
        ),
      );
      const now = new Date();
      const byChannel = new Map(rows.map((r) => [r.channel, r.id]));

      const inAppId = byChannel.get('IN_APP');
      if (inAppId) {
        await this.prisma.notification.update({ where: { id: inAppId }, data: { sentAt: now } });
      }

      if (user.email) {
        try {
          await this.email.send({ to: user.email, subject: title, text: body });
          const id = byChannel.get('EMAIL');
          if (id) await this.prisma.notification.update({ where: { id }, data: { sentAt: now } });
        } catch (err) {
          this.logger.warn(`email delivery failed (${template}, ${userId}): ${String(err)}`);
        }
      }

      if (user.phone) {
        try {
          await this.sms.send({ to: user.phone, text: `${title}\n${body}` });
          const id = byChannel.get('SMS');
          if (id) await this.prisma.notification.update({ where: { id }, data: { sentAt: now } });
        } catch (err) {
          this.logger.warn(`sms delivery failed (${template}, ${userId}): ${String(err)}`);
        }
      }
    } catch (err) {
      this.logger.warn(`notification dispatch failed (${template}, ${userId}): ${String(err)}`);
    }
  }

  private serialize(n: {
    id: string;
    channel: NotificationChannel;
    template: string;
    payload: unknown;
    readAt: Date | null;
    createdAt: Date;
  }): Notification {
    const p = (n.payload ?? {}) as { title?: unknown; body?: unknown };
    return {
      id: n.id,
      channel: n.channel,
      template: n.template,
      title: typeof p.title === 'string' ? p.title : '',
      body: typeof p.body === 'string' ? p.body : '',
      readAt: n.readAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
    };
  }

  /** Record-level isolation: a user only ever sees their own IN_APP rows. */
  async list(userId: string, query: NotificationListQuery): Promise<Page<Notification>> {
    const where = {
      userId,
      channel: 'IN_APP' as const,
      ...(query.unreadOnly ? { readAt: null } : {}),
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.notification.count({ where }),
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return {
      items: rows.map((n) => this.serialize(n)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async unreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: { userId, channel: 'IN_APP', readAt: null },
    });
  }

  async markRead(userId: string, id: string): Promise<void> {
    const result = await this.prisma.notification.updateMany({
      where: { id, userId, channel: 'IN_APP' },
      data: { readAt: new Date() },
    });
    if (result.count === 0) throw new NotFoundException({ code: 'NOT_FOUND' });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, channel: 'IN_APP', readAt: null },
      data: { readAt: new Date() },
    });
  }
}