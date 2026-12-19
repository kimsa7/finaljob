import { z } from 'zod';
import { PAYMENT_STATUSES, SPLIT_PARTIES } from './enums.js';
import { isoDateTime, uuid } from './common.js';

/**
 * Admin-configurable revenue split — NEVER hardcoded (PRD §18).
 * Percentages are integer basis points (10000 = 100%) to avoid float drift.
 * Semantics: expenseBps is deducted from the gross amount first; entry shares
 * apply to the NET remainder and must sum to exactly 10000 bps.
 */
export const splitRuleEntry = z.object({
  party: z.enum(SPLIT_PARTIES),
  shareBps: z.number().int().min(0).max(10000),
});

export const splitRuleInput = z
  .object({
    scope: z.enum(['COURSE', 'ASSESSMENT', 'CONSULTING', 'LEGAL', 'RECRUITMENT', 'SUBSCRIPTION']),
    entries: z.array(splitRuleEntry).min(1).max(5),
    expenseBps: z.number().int().min(0).max(10000).default(0),
  })
  .refine((v) => v.entries.reduce((s, e) => s + e.shareBps, 0) === 10000, {
    message: 'SPLIT_INVALID',
  })
  .refine((v) => new Set(v.entries.map((e) => e.party)).size === v.entries.length, {
    message: 'SPLIT_DUPLICATE_PARTY',
  });
export type SplitRuleInput = z.infer<typeof splitRuleInput>;

export interface SplitAllocation {
  party: string;
  amountMinor: number;
}

/** Deterministic settlement: allocate by bps, remainder to HQ (largest stakeholder). */
export function allocateSplit(
  amountMinor: number,
  entries: { party: string; shareBps: number }[],
  expenseBps: number,
): { allocations: SplitAllocation[]; expenseMinor: number } {
  const expenseMinor = Math.floor((amountMinor * expenseBps) / 10000);
  const net = amountMinor - expenseMinor;
  let allocated = 0;
  const allocations = entries.map((e) => {
    const amount = Math.floor((net * e.shareBps) / 10000);
    allocated += amount;
    return { party: e.party, amountMinor: amount };
  });
  const remainder = net - allocated;
  const hq = allocations.find((a) => a.party === 'HQ');
  if (hq) hq.amountMinor += remainder;
  else if (allocations[0]) allocations[0].amountMinor += remainder;
  return { allocations, expenseMinor };
}

export const paymentIntentInput = z.object({
  amountMinor: z.number().int().positive(),
  currency: z.enum(['IRR', 'USD', 'AMD']),
  purpose: z.enum(['COURSE', 'SUBSCRIPTION', 'ASSESSMENT', 'CONSULTING', 'LEGAL', 'RECRUITMENT']),
  referenceId: uuid,
});
export type PaymentIntentInput = z.infer<typeof paymentIntentInput>;

export const payment = z.object({
  id: uuid,
  userId: uuid,
  amountMinor: z.number().int().positive(),
  currency: z.enum(['IRR', 'USD', 'AMD']),
  status: z.enum(PAYMENT_STATUSES),
  gateway: z.string(),
  gatewayRef: z.string().nullable(),
  createdAt: isoDateTime,
});
export type Payment = z.infer<typeof payment>;

export const invoiceLine = z.object({
  label: z.string(),
  quantity: z.number().int().positive(),
  unitMinor: z.number().int().nonnegative(),
});

export const invoice = z.object({
  id: uuid,
  paymentId: uuid,
  number: z.string(),
  lines: z.array(invoiceLine).min(1),
  totalMinor: z.number().int().nonnegative(),
  issuedAt: isoDateTime,
});
export type Invoice = z.infer<typeof invoice>;
