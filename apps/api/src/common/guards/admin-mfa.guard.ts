import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MFA_REQUIRED_ROLES } from '@job1838/contracts';
import { REQUIRE_MFA_KEY } from '../decorators.js';
import type { AuthenticatedRequest } from '../request-types.js';

/** Admin/finance routes demand an enrolled TOTP second factor. */
@Injectable()
export class AdminMfaGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<boolean>(REQUIRE_MFA_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!required) return true;
    const user = ctx.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user) throw new ForbiddenException({ code: 'FORBIDDEN' });
    const isPrivileged = user.roles.some((r) => (MFA_REQUIRED_ROLES as readonly string[]).includes(r));
    if (isPrivileged && !user.mfaEnabled) {
      throw new ForbiddenException({ code: 'MFA_REQUIRED' });
    }
    return true;
  }
}
