import { describe, expect, it } from 'vitest';
import {
  allocateSplit,
  APPLICATION_TRANSITIONS,
  canTransition,
  MFA_REQUIRED_ROLES,
  registerInput,
  ROLES,
  splitRuleInput,
} from '../src/index.js';

describe('roles', () => {
  it('defines exactly 14 roles', () => {
    expect(ROLES).toHaveLength(14);
  });
  it('requires MFA for admin/finance roles', () => {
    expect(MFA_REQUIRED_ROLES).toContain('SUPER_ADMIN');
    expect(MFA_REQUIRED_ROLES).toContain('FINANCE_MANAGER');
    expect(MFA_REQUIRED_ROLES).not.toContain('CANDIDATE');
  });
});

describe('registerInput', () => {
  const base = { password: 'Passw0rd123', fullName: 'سارا احمدی', intent: 'CANDIDATE' as const };
  it('accepts email or Iranian phone', () => {
    expect(registerInput.safeParse({ ...base, email: 'sara@example.com' }).success).toBe(true);
    expect(registerInput.safeParse({ ...base, phone: '09121234567' }).success).toBe(true);
    expect(registerInput.safeParse({ ...base, phone: '+989121234567' }).success).toBe(true);
  });
  it('rejects missing identifier and weak passwords', () => {
    expect(registerInput.safeParse(base).success).toBe(false);
    expect(registerInput.safeParse({ ...base, email: 'a@b.co', password: 'short' }).success).toBe(false);
  });
  it('defaults locale to fa', () => {
    const r = registerInput.parse({ ...base, email: 'sara@example.com' });
    expect(r.locale).toBe('fa');
  });
});

describe('application transitions', () => {
  it('allows the employment pipeline path', () => {
    expect(canTransition('SUBMITTED', 'SCREENING')).toBe(true);
    expect(canTransition('SCREENING', 'REFERRED')).toBe(true);
    expect(canTransition('REFERRED', 'INTERVIEW')).toBe(true);
    expect(canTransition('INTERVIEW', 'OFFER')).toBe(true);
    expect(canTransition('OFFER', 'HIRED')).toBe(true);
  });
  it('forbids skipping stages and leaving terminal states', () => {
    expect(canTransition('SUBMITTED', 'HIRED')).toBe(false);
    expect(canTransition('HIRED', 'REJECTED')).toBe(false);
    expect(canTransition('REJECTED', 'SCREENING')).toBe(false);
  });
  it('lets candidates withdraw from any active stage', () => {
    for (const s of ['SUBMITTED', 'SCREENING', 'REFERRED', 'INTERVIEW', 'OFFER'] as const) {
      expect(APPLICATION_TRANSITIONS[s]).toContain('WITHDRAWN');
    }
  });
});

describe('revenue split rules', () => {
  it('accepts net shares summing to 10000 bps with separate expense deduction', () => {
    const r = splitRuleInput.safeParse({
      scope: 'COURSE',
      entries: [
        { party: 'INSTRUCTOR', shareBps: 6000 },
        { party: 'HQ', shareBps: 4000 },
      ],
      expenseBps: 1000,
    });
    expect(r.success).toBe(true);
  });
  it('rejects non-100% splits and duplicate parties', () => {
    expect(
      splitRuleInput.safeParse({
        scope: 'COURSE',
        entries: [{ party: 'HQ', shareBps: 9000 }],
      }).success,
    ).toBe(false);
    expect(
      splitRuleInput.safeParse({
        scope: 'COURSE',
        entries: [
          { party: 'HQ', shareBps: 5000 },
          { party: 'HQ', shareBps: 5000 },
        ],
      }).success,
    ).toBe(false);
  });
});

describe('allocateSplit', () => {
  it('allocates deterministically and gives rounding remainder to HQ', () => {
    const { allocations, expenseMinor } = allocateSplit(
      1000003,
      [
        { party: 'INSTRUCTOR', shareBps: 6000 },
        { party: 'HQ', shareBps: 4000 },
      ],
      1000,
    );
    expect(expenseMinor).toBe(100000);
    const total = allocations.reduce((s, a) => s + a.amountMinor, 0) + expenseMinor;
    expect(total).toBe(1000003);
    const hq = allocations.find((a) => a.party === 'HQ');
    const instructor = allocations.find((a) => a.party === 'INSTRUCTOR');
    expect(instructor?.amountMinor).toBe(540001);
    expect(hq?.amountMinor).toBe(360002);
  });
});
