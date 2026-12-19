import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { hash } from '@node-rs/argon2';
import { generateSecret, generateSync } from 'otplib';
import { AuthService } from '../src/auth/auth.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import type { JwtService } from '@nestjs/jwt';
import type { ConfigService } from '@nestjs/config';
import type { NotificationsService } from '../src/notifications/notifications.service.js';

function mockPrisma() {
  const tx = {
    user: { create: vi.fn(), update: vi.fn() },
    resume: { updateMany: vi.fn() },
    application: { update: vi.fn() },
    retentionCheckin: { createMany: vi.fn() },
  };
  return {
    tx,
    user: { findFirst: vi.fn(), findUniqueOrThrow: vi.fn(), update: vi.fn(), create: vi.fn() },
    refreshToken: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    $transaction: vi.fn(async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
  };
}

const baseUser = {
  id: 'u1',
  email: 'sara@example.com',
  phone: null,
  fullName: 'سارا احمدی',
  locale: 'fa',
  roles: ['CANDIDATE'],
  branchId: null,
  mfaEnabled: false,
  mfaSecret: null,
};

describe('AuthService', () => {
  let prisma: ReturnType<typeof mockPrisma>;
  let jwt: { signAsync: ReturnType<typeof vi.fn> };
  let config: { get: ReturnType<typeof vi.fn> };
  let service: AuthService;

  beforeEach(() => {
    prisma = mockPrisma();
    jwt = { signAsync: vi.fn().mockResolvedValue('access-token') };
    config = { get: vi.fn((_k: string, d: string) => d) };
    service = new AuthService(
      prisma as unknown as PrismaService,
      jwt as unknown as JwtService,
      config as unknown as ConfigService,
      { dispatch: vi.fn().mockResolvedValue(undefined) } as unknown as NotificationsService,
    );
  });

  it('rejects duplicate registration with CONFLICT', async () => {
    prisma.user.findFirst.mockResolvedValue(baseUser);
    await expect(
      service.register({
        email: 'sara@example.com',
        password: 'Passw0rd123',
        fullName: 'سارا احمدی',
        locale: 'fa',
        intent: 'CANDIDATE',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('registers a candidate and issues rotating tokens', async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.tx.user.create.mockResolvedValue(baseUser);
    const res = await service.register({
      email: 'sara@example.com',
      password: 'Passw0rd123',
      fullName: 'سارا احمدی',
      locale: 'fa',
      intent: 'CANDIDATE',
    });
    expect(res.user.roles).toEqual(['CANDIDATE']);
    expect(res.tokens.accessToken).toBe('access-token');
    expect(prisma.refreshToken.create).toHaveBeenCalledOnce();
    const data = prisma.refreshToken.create.mock.calls[0][0].data;
    expect(data.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(data.tokenHash).not.toBe(res.tokens.refreshToken);
  });

  it('rejects wrong password', async () => {
    prisma.user.findFirst.mockResolvedValue({ ...baseUser, passwordHash: await hash('Correct0rrect') });
    await expect(
      service.login({ identifier: 'sara@example.com', password: 'WrongPass123' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns an MFA challenge when enabled and no TOTP provided', async () => {
    prisma.user.findFirst.mockResolvedValue({
      ...baseUser,
      passwordHash: await hash('Passw0rd123'),
      mfaEnabled: true,
      mfaSecret: generateSecret(),
    });
    const res = await service.login({ identifier: 'sara@example.com', password: 'Passw0rd123' });
    expect(res).toEqual({ mfaRequired: true });
  });

  it('accepts a valid TOTP and rejects an invalid one', async () => {
    const secret = generateSecret();
    prisma.user.findFirst.mockResolvedValue({
      ...baseUser,
      passwordHash: await hash('Passw0rd123'),
      mfaEnabled: true,
      mfaSecret: secret,
    });
    const ok = await service.login({
      identifier: 'sara@example.com',
      password: 'Passw0rd123',
      totp: generateSync({ secret }),
    });
    expect('tokens' in ok).toBe(true);
    await expect(
      service.login({ identifier: 'sara@example.com', password: 'Passw0rd123', totp: '000000' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('detects refresh-token reuse and revokes the whole family', async () => {
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt1',
      userId: 'u1',
      familyId: 'fam1',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 86_400_000),
      user: baseUser,
    });
    await expect(service.refresh('replayed-token')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { familyId: 'fam1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('rotates a valid refresh token within the same family', async () => {
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt1',
      userId: 'u1',
      familyId: 'fam1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 86_400_000),
      user: baseUser,
    });
    const res = await service.refresh('valid-token');
    expect(prisma.refreshToken.update).toHaveBeenCalledWith({
      where: { id: 'rt1' },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prisma.refreshToken.create.mock.calls[0][0].data.familyId).toBe('fam1');
    expect(res.tokens.refreshToken).toBeTruthy();
  });

  it('rejects expired refresh tokens', async () => {
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt1',
      userId: 'u1',
      familyId: 'fam1',
      revokedAt: null,
      expiresAt: new Date(Date.now() - 1000),
      user: baseUser,
    });
    await expect(service.refresh('expired-token')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
