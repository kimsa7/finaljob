import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from '../decorators.js';
import type { AuthenticatedRequest } from '../request-types.js';
import type { Role } from '../../generated/prisma/client.js';

interface AccessPayload {
  sub: string;
  roles: Role[];
  branchId: string | null;
  mfaEnabled: boolean;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = req.headers['authorization'];
    const token = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : null;

    if (token) {
      try {
        const payload = await this.jwt.verifyAsync<AccessPayload>(token);
        req.user = {
          id: payload.sub,
          roles: payload.roles,
          branchId: payload.branchId,
          mfaEnabled: payload.mfaEnabled,
        };
      } catch {
        if (!isPublic) throw new UnauthorizedException({ code: 'UNAUTHENTICATED' });
      }
    }
    if (isPublic) return true;
    if (!req.user) throw new UnauthorizedException({ code: 'UNAUTHENTICATED' });
    return true;
  }
}
