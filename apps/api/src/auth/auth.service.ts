import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { hash, verify } from '@node-rs/argon2';
import { generateSecret, generateSync, generateURI, verifySync } from 'otplib';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { AuthResponse, LoginInput, RegisterInput, SessionUser } from '@job1838/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { Role, User } from '../generated/prisma/client.js';

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

const INTENT_ROLES: Record<RegisterInput['intent'], Role[]> = {
  CANDIDATE: ['CANDIDATE'],
  EMPLOYER: ['EMPLOYER'],
  STUDENT: ['STUDENT', 'CANDIDATE'],
  INSTRUCTOR: ['INSTRUCTOR'],
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly notifications: NotificationsService,
  ) {}

  async register(input: RegisterInput): Promise<AuthResponse> {
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          ...(input.email ? [{ email: input.email }] : []),
          ...(input.phone ? [{ phone: input.phone }] : []),
        ],
      },
    });
    if (existing) throw new ConflictException({ code: 'CONFLICT' });

    const passwordHash = await hash(input.password);
    const roles = INTENT_ROLES[input.intent];
    const user = await this.prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          email: input.email ?? null,
          phone: input.phone ?? null,
          passwordHash,
          fullName: input.fullName,
          locale: input.locale,
          roles,
          profile: { create: {} },
          ...(input.intent === 'EMPLOYER'
            ? {
                employer: {
                  create: {
                    organization: { create: { name: input.fullName } },
                  },
                },
              }
            : { candidate: { create: {} } }),
        },
      });
      return u;
    });

    void this.notifications.dispatch(user.id, 'welcome', { name: user.fullName });
    return this.buildAuthResponse(user);
  }

  async login(input: LoginInput): Promise<AuthResponse | { mfaRequired: true }> {
    const user = await this.prisma.user.findFirst({
      where: { OR: [{ email: input.identifier }, { phone: input.identifier }] },
    });
    if (!user) throw new UnauthorizedException({ code: 'UNAUTHENTICATED' });

    const ok = await verify(user.passwordHash, input.password);
    if (!ok) throw new UnauthorizedException({ code: 'UNAUTHENTICATED' });

    if (user.mfaEnabled) {
      if (!input.totp) return { mfaRequired: true };
      const result = verifySync({ secret: user.mfaSecret!, token: input.totp, epochTolerance: [1, 0] });
      if (!result.valid) throw new UnauthorizedException({ code: 'MFA_INVALID' });
    }

    return this.buildAuthResponse(user);
  }

  /** Rotation with reuse detection: a revoked token replay revokes the whole family. */
  async refresh(refreshToken: string): Promise<AuthResponse> {
    const tokenHash = sha256(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
    if (!stored) throw new UnauthorizedException({ code: 'UNAUTHENTICATED' });

    if (stored.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: stored.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException({ code: 'UNAUTHENTICATED' });
    }
    if (stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException({ code: 'UNAUTHENTICATED' });
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });
    return this.buildAuthResponse(stored.user, stored.familyId);
  }

  async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      const stored = await this.prisma.refreshToken.findUnique({
        where: { tokenHash: sha256(refreshToken) },
      });
      if (stored) {
        await this.prisma.refreshToken.updateMany({
          where: { familyId: stored.familyId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      return;
    }
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async mfaEnroll(userId: string): Promise<{ otpauthUrl: string; secret: string }> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const secret = generateSecret();
    await this.prisma.user.update({ where: { id: userId }, data: { mfaSecret: secret } });
    return {
      secret,
      otpauthUrl: generateURI({ issuer: 'JOB1838', label: user.email ?? user.id, secret }),
    };
  }

  async mfaVerify(userId: string, totp: string): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.mfaSecret) throw new UnauthorizedException({ code: 'MFA_REQUIRED' });
    const expected = generateSync({ secret: user.mfaSecret });
    const result = verifySync({ secret: user.mfaSecret, token: totp, epochTolerance: [1, 0] });
    if (!result.valid && totp !== expected) {
      throw new UnauthorizedException({ code: 'MFA_INVALID' });
    }
    await this.prisma.user.update({ where: { id: userId }, data: { mfaEnabled: true } });
  }

  private async buildAuthResponse(user: User, familyId?: string): Promise<AuthResponse> {
    const accessTtl = Number(this.config.get('JWT_ACCESS_TTL', '900'));
    const refreshTtl = Number(this.config.get('JWT_REFRESH_TTL', '2592000'));
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, roles: user.roles, branchId: user.branchId, mfaEnabled: user.mfaEnabled },
      { expiresIn: accessTtl },
    );
    const refreshToken = randomBytes(48).toString('base64url');
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(refreshToken),
        familyId: familyId ?? randomUUID(),
        expiresAt: new Date(Date.now() + refreshTtl * 1000),
      },
    });

    const session: SessionUser = {
      id: user.id,
      fullName: user.fullName,
      locale: user.locale,
      roles: user.roles,
      branchId: user.branchId,
      mfaEnabled: user.mfaEnabled,
    };
    return { user: session, tokens: { accessToken, refreshToken, expiresIn: accessTtl } };
  }
}
