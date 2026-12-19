import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  allocateSplit,
  splitRuleInput,
  type Invoice,
  type Payment,
  type PaymentIntentInput,
  type SplitRuleInput,
} from '@job1838/contracts';
import { PrismaService } from '../prisma/prisma.service.js';
import { PAYMENT_GATEWAY, type PaymentGateway } from './gateway.js';
import type { SplitScope } from '../generated/prisma/client.js';

const PURPOSE_SCOPE: Record<PaymentIntentInput['purpose'], SplitScope> = {
  COURSE: 'COURSE',
  SUBSCRIPTION: 'SUBSCRIPTION',
  ASSESSMENT: 'ASSESSMENT',
  CONSULTING: 'CONSULTING',
  LEGAL: 'LEGAL',
  RECRUITMENT: 'RECRUITMENT',
};

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  private serializePayment(p: {
    id: string;
    userId: string;
    amountMinor: number;
    currency: Payment['currency'];
    status: Payment['status'];
    gateway: string;
    gatewayRef: string | null;
    createdAt: Date;
  }): Payment {
    return {
      id: p.id,
      userId: p.userId,
      amountMinor: p.amountMinor,
      currency: p.currency,
      status: p.status,
      gateway: p.gateway,
      gatewayRef: p.gatewayRef,
      createdAt: p.createdAt.toISOString(),
    };
  }

  async createIntent(userId: string, input: PaymentIntentInput): Promise<Payment> {
    const intent = await this.gateway.createIntent(input);
    const payment = await this.prisma.payment.create({
      data: {
        userId,
        amountMinor: input.amountMinor,
        currency: input.currency,
        purpose: input.purpose,
        referenceId: input.referenceId,
        gateway: this.gateway.name,
        gatewayRef: intent.gatewayRef,
      },
    });
    return this.serializePayment(payment);
  }

  /** Gateway callback → mark PAID, settle via the configured split rule, issue invoice. */
  async confirm(gatewayRef: string): Promise<{ payment: Payment; invoice: Invoice }> {
    const payment = await this.prisma.payment.findFirst({ where: { gatewayRef } });
    if (!payment) throw new NotFoundException({ code: 'NOT_FOUND' });

    const rule = await this.prisma.revenueSplitRule.findUnique({
      where: { scope: PURPOSE_SCOPE[payment.purpose] },
    });
    const entries = rule
      ? (rule.entries as { party: string; shareBps: number }[])
      : [{ party: 'HQ', shareBps: 10000 }];
    const expenseBps = rule?.expenseBps ?? 0;
    const { allocations, expenseMinor } = allocateSplit(payment.amountMinor, entries, expenseBps);

    const [updated, invoice] = await this.prisma.$transaction(async (tx) => {
      const p = await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'PAID' },
      });
      const inv = await tx.invoice.create({
        data: {
          paymentId: payment.id,
          number: `INV-${Date.now()}-${payment.id.slice(0, 8)}`,
          lines: [
            { label: payment.purpose, quantity: 1, unitMinor: payment.amountMinor },
            ...allocations.map((a) => ({ label: `settlement:${a.party}`, quantity: 1, unitMinor: a.amountMinor })),
            ...(expenseMinor > 0 ? [{ label: 'expenses', quantity: 1, unitMinor: expenseMinor }] : []),
          ] as object[],
          totalMinor: payment.amountMinor,
        },
      });
      return [p, inv] as const;
    });

    return {
      payment: this.serializePayment(updated),
      invoice: {
        id: invoice.id,
        paymentId: invoice.paymentId,
        number: invoice.number,
        lines: invoice.lines as Invoice['lines'],
        totalMinor: invoice.totalMinor,
        issuedAt: invoice.issuedAt.toISOString(),
      },
    };
  }

  async listSplitRules() {
    const rules = await this.prisma.revenueSplitRule.findMany({ orderBy: { scope: 'asc' } });
    return rules.map((r) => ({
      id: r.id,
      scope: r.scope,
      entries: r.entries,
      expenseBps: r.expenseBps,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  async upsertSplitRule(input: SplitRuleInput) {
    const parsed = splitRuleInput.parse(input);
    const rule = await this.prisma.revenueSplitRule.upsert({
      where: { scope: parsed.scope },
      create: { scope: parsed.scope, entries: parsed.entries as object[], expenseBps: parsed.expenseBps },
      update: { entries: parsed.entries as object[], expenseBps: parsed.expenseBps },
    });
    return {
      id: rule.id,
      scope: rule.scope,
      entries: rule.entries,
      expenseBps: rule.expenseBps,
      updatedAt: rule.updatedAt.toISOString(),
    };
  }
}
