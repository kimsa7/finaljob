import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators.js';
import type { AuthenticatedRequest } from '../request-types.js';
import type { Role } from '../../generated/prisma/client.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!required || required.length === 0) return true;
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = req.user;
    if (!user) throw new ForbiddenException({ code: 'FORBIDDEN' });
    if (user.roles.includes('SUPER_ADMIN')) return true;
    if (!required.some((r) => user.roles.includes(r))) {
      throw new ForbiddenException({ code: 'FORBIDDEN' });
    }
    return true;
  }
}
