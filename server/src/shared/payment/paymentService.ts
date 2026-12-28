import { randomUUID } from 'node:crypto';
import type { PaymentMethod } from '../../constants';

export interface PaymentRequest {
  amount: number;
  method: PaymentMethod;
  reference?: string;
}

export interface PaymentReceipt {
  reference: string;
  paidAt: Date;
}

export interface PaymentService {
  recordPayment(request: PaymentRequest): Promise<PaymentReceipt>;
}

/**
 * Planners pay vendors directly (UPI, bank, cash) and record it here; no money moves
 * through EventCraft. An online gateway can be added as another PaymentService.
 */
class ManualPaymentService implements PaymentService {
  async recordPayment({ reference }: PaymentRequest): Promise<PaymentReceipt> {
    return { reference: reference || `PAY-${randomUUID().slice(0, 8).toUpperCase()}`, paidAt: new Date() };
  }
}

export const paymentService: PaymentService = new ManualPaymentService();
