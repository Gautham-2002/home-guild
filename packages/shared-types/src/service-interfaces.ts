/**
 * Cross-module service interfaces.
 * PE1 defines these. PE2 implements them. PE1 calls them.
 * All modules that need to call across domains use these interfaces
 * to avoid tight coupling.
 */

// ============================================================
// PAYMENTS SERVICE INTERFACE
// Defined by PE1. Implemented by PE2. Called by jobs.service.ts.
// ============================================================

export interface IPaymentsService {
  /**
   * Creates a Razorpay order for a job.
   * Called from jobs.service.ts when customer accepts a bid.
   */
  initiateJobPayment(params: {
    jobId: string;
    workerId: string;
    customerId: string;
    amount: number; // In rupees (not paise)
  }): Promise<{
    razorpay_order_id: string;
    razorpay_key_id: string;
    amount: number;
  }>;

  /**
   * Queues worker payout after job completion + dispute window.
   * Called from jobs.service.ts when customer marks job complete.
   */
  queuePayout(paymentId: string): Promise<void>;

  /**
   * Issues refund to customer. Called from admin dispute resolution.
   */
  refundPayment(params: {
    paymentId: string;
    amount: number;
    reason: string;
  }): Promise<void>;
}

/**
 * Mock implementation for development.
 * PE1 uses this in jobs.service.ts until PE2 delivers the real one.
 * Swap the provider in payments.module.ts when PE2 is ready.
 */
export class MockPaymentsService implements IPaymentsService {
  async initiateJobPayment(params: {
    jobId: string;
    workerId: string;
    customerId: string;
    amount: number;
  }): Promise<{
    razorpay_order_id: string;
    razorpay_key_id: string;
    amount: number;
  }> {
    return {
      razorpay_order_id: `order_test_${Date.now()}`,
      razorpay_key_id: "rzp_test_mock",
      amount: params.amount,
    };
  }

  async queuePayout(_paymentId: string): Promise<void> {
    return;
  }

  async refundPayment(_params: {
    paymentId: string;
    amount: number;
    reason: string;
  }): Promise<void> {
    return;
  }
}

export const PAYMENTS_SERVICE = "PAYMENTS_SERVICE";
