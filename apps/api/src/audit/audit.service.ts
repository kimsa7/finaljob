import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface AuditEntry {
  actorId: string | null;
  action: string;
  resource: string;
  resourceId: string | null;
  ip: string | null;
  meta?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Fire-and-forget: an audit write failure must not break the business call, but is logged loudly. */
  async record(entry: AuditEntry): Promise<void> {
    try {
      // Trusted service context: audit_logs is append-only (UPDATE/DELETE revoked
      // for the app role) and its read policy allows admin roles only. Prisma's
      // INSERT ... RETURNING is subject to that SELECT policy, so the writer must
      // run with an admin context or every insert fails RLS.
      await this.prisma.withContext(
        { userId: entry.actorId ?? '00000000-0000-4000-8000-000000000000', roles: ['SUPER_ADMIN'] },
        (tx) =>
          tx.auditLog.create({
            data: {
              actorId: entry.actorId,
              action: entry.action,
              resource: entry.resource,
              resourceId: entry.resourceId,
              ip: entry.ip,
              meta: (entry.meta ?? {}) as object,
            },
          }),
      );
    } catch (err) {
      this.logger.error(`AUDIT WRITE FAILED: ${JSON.stringify(entry)}`, err as Error);
    }
  }
}
