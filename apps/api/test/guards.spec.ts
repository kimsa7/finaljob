import { describe, expect, it, vi } from 'vitest';
import { ForbiddenException, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../src/common/guards/roles.guard.js';
import { AdminMfaGuard } from '../src/common/guards/admin-mfa.guard.js';
import { ZodValidationPipe } from '../src/common/pipes/zod-validation.pipe.js';
import { registerInput } from '@job1838/contracts';

function ctxWith(user: unknown, handlerMeta: Record<string, unknown> = {}): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
    getHandler: () => ({}),
    getClass: () => ({}),
    ...handlerMeta,
  } as unknown as ExecutionContext;
}

function reflectorWith(value: unknown): Reflector {
  return { getAllAndOverride: vi.fn().mockReturnValue(value) } as unknown as Reflector;
}

describe('RolesGuard', () => {
  it('allows when no roles are required', () => {
    const guard = new RolesGuard(reflectorWith(undefined));
    expect(guard.canActivate(ctxWith({ id: 'u', roles: ['CANDIDATE'] }))).toBe(true);
  });

  it('allows a matching role', () => {
    const guard = new RolesGuard(reflectorWith(['EMPLOYER']));
    expect(guard.canActivate(ctxWith({ id: 'u', roles: ['EMPLOYER'] }))).toBe(true);
  });

  it('rejects a non-matching role', () => {
    const guard = new RolesGuard(reflectorWith(['EMPLOYER']));
    expect(() => guard.canActivate(ctxWith({ id: 'u', roles: ['CANDIDATE'] }))).toThrow(
      ForbiddenException,
    );
  });

  it('super admin bypasses role requirements', () => {
    const guard = new RolesGuard(reflectorWith(['FINANCE_MANAGER']));
    expect(guard.canActivate(ctxWith({ id: 'u', roles: ['SUPER_ADMIN'] }))).toBe(true);
  });
});

describe('AdminMfaGuard', () => {
  it('blocks privileged users without enrolled MFA', () => {
    const guard = new AdminMfaGuard(reflectorWith(true));
    expect(() =>
      guard.canActivate(ctxWith({ id: 'u', roles: ['FINANCE_MANAGER'], mfaEnabled: false })),
    ).toThrow(ForbiddenException);
  });

  it('allows privileged users with MFA', () => {
    const guard = new AdminMfaGuard(reflectorWith(true));
    expect(
      guard.canActivate(ctxWith({ id: 'u', roles: ['SUPER_ADMIN'], mfaEnabled: true })),
    ).toBe(true);
  });

  it('does not burden non-privileged roles', () => {
    const guard = new AdminMfaGuard(reflectorWith(true));
    expect(guard.canActivate(ctxWith({ id: 'u', roles: ['CANDIDATE'], mfaEnabled: false }))).toBe(
      true,
    );
  });
});

describe('ZodValidationPipe', () => {
  it('parses valid input and applies defaults', () => {
    const pipe = new ZodValidationPipe(registerInput);
    const out = pipe.transform({
      email: 'sara@example.com',
      password: 'Passw0rd123',
      fullName: 'سارا احمدی',
      intent: 'CANDIDATE',
    });
    expect(out.locale).toBe('fa');
  });

  it('throws 422 VALIDATION_FAILED with issue details', () => {
    const pipe = new ZodValidationPipe(registerInput);
    try {
      pipe.transform({ password: 'x', fullName: 'a', intent: 'CANDIDATE' });
      expect.unreachable();
    } catch (err) {
      const e = err as { getStatus: () => number; getResponse: () => { code: string; details: unknown[] } };
      expect(e.getStatus()).toBe(422);
      expect(e.getResponse().code).toBe('VALIDATION_FAILED');
      expect(e.getResponse().details.length).toBeGreaterThan(0);
    }
  });
});
