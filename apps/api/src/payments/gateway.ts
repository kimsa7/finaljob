import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Currency, PaymentPurpose } from '../generated/prisma/client.js';

export interface PaymentIntentRequest {
  amountMinor: number;
  currency: Currency;
  purpose: PaymentPurpose;
  referenceId: string;
}

export interface PaymentGateway {
  readonly name: string;
  createIntent(req: PaymentIntentRequest): Promise<{ gatewayRef: string; redirectUrl: string }>;
}

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

/**
 * Dev/staging gateway. Production adapters (ZarinPal, IDPay, Stripe…) implement
 * the same interface and are selected via config — zero vendor lock-in.
 */
@Injectable()
export class MockGateway implements PaymentGateway {
  readonly name = 'mock';

  async createIntent(_req: PaymentIntentRequest): Promise<{ gatewayRef: string; redirectUrl: string }> {
    const gatewayRef = `mock_${randomUUID()}`;
    return { gatewayRef, redirectUrl: `/api/v1/payments/confirm/${gatewayRef}` };
  }
}
