import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { AuditService } from '../../audit/audit.service.js';
import type { AuthenticatedRequest } from '../request-types.js';

const MUTATING = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

/** Append-only audit trail on every mutating request (PRD §13). */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly audit: AuditService) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!MUTATING.has(req.method)) return next.handle();

    return next.handle().pipe(
      tap((body) => {
        const resourceId =
          req.params['id'] ??
          (typeof body === 'object' && body !== null && 'id' in body
            ? String((body as { id: unknown }).id)
            : undefined);
        void this.audit.record({
          actorId: req.user?.id ?? null,
          action: `${req.method} ${req.route?.path ?? 'unknown'}`,
          resource: ctx.getClass().name.replace(/Controller$/, ''),
          resourceId: resourceId ?? null,
          ip: req.ip ?? null,
        });
      }),
    );
  }
}
