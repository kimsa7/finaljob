import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { PaymentsService } from '../src/payments/payments.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import type { PaymentGateway } from '../src/payments/gateway.js';

const payment = {
  id: 'p1',
  userId: 'u1',
  amountMinor: 1_000_000,
  currency: 'IRR',
  purpose: 'COURSE',
  referenceId: 'course1',
  status: 'PENDING',
  gateway: 'mock',
  gatewayRef: 'mock_ref',
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('PaymentsService settlement', () => {
  let prisma: {
    payment: { findFirst: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> };
    revenueSplitRule: { findUnique: ReturnType<typeof vi.fn> };
    invoice: { create: ReturnType<typeof vi.fn> };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let tx: { payment: { update: ReturnType<typeof vi.fn> }; invoice: { create: ReturnType<typeof vi.fn> } };
  let service: PaymentsService;
  const gateway: PaymentGateway = {
    name: 'mock',
    createIntent: vi.fn().mockResolvedValue({ gatewayRef: 'g', redirectUrl: '/x' }),
  };

  beforeEach(() => {
    tx = {
      payment: { update: vi.fn().mockResolvedValue({ ...payment, status: 'PAID' }) },
      invoice: {
        create: vi.fn().mockImplementation(({ data }) => ({
          id: 'inv1',
          issuedAt: new Date(),
          ...data,
        })),
      },
    };
    prisma = {
      payment: { findFirst: vi.fn(), update: vi.fn() },
      revenueSplitRule: { findUnique: vi.fn() },
      invoice: { create: vi.fn() },
      $transaction: vi.fn(async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
    };
    service = new PaymentsService(prisma as unknown as PrismaService, gateway);
  });

  it('settles with the configured split rule and issues an invoice', async () => {
    prisma.payment.findFirst.mockResolvedValue(payment);
    prisma.revenueSplitRule.findUnique.mockResolvedValue({
      entries: [
        { party: 'INSTRUCTOR', shareBps: 7000 },
        { party: 'HQ', shareBps: 3000 },
      ],
      expenseBps: 0,
    });
    const { payment: p, invoice } = await service.confirm('mock_ref');
    expect(p.status).toBe('PAID');
    const lines = invoice.lines as { label: string; unitMinor: number }[];
    const instructor = lines.find((l) => l.label === 'settlement:INSTRUCTOR');
    const hq = lines.find((l) => l.label === 'settlement:HQ');
    expect(instructor?.unitMinor).toBe(700_000);
    expect(hq?.unitMinor).toBe(300_000);
    expect(invoice.totalMinor).toBe(1_000_000);
  });

  it('defaults to 100% HQ when no rule is configured', async () => {
    prisma.payment.findFirst.mockResolvedValue(payment);
    prisma.revenueSplitRule.findUnique.mockResolvedValue(null);
    const { invoice } = await service.confirm('mock_ref');
    const lines = invoice.lines as { label: string; unitMinor: number }[];
    expect(lines.find((l) => l.label === 'settlement:HQ')?.unitMinor).toBe(1_000_000);
  });

  it('404s on unknown gateway reference', async () => {
    prisma.payment.findFirst.mockResolvedValue(null);
    await expect(service.confirm('nope')).rejects.toBeInstanceOf(NotFoundException);
  });
});
