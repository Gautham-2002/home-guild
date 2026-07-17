import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePayments1717000009000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE payments (
        id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        job_id                    UUID NOT NULL UNIQUE REFERENCES jobs(id) ON DELETE RESTRICT,
        customer_id               UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
        worker_id                 UUID NOT NULL REFERENCES workers(id) ON DELETE RESTRICT,

        -- Amounts (all in INR paise stored as decimal)
        gross_amount              DECIMAL(10,2) NOT NULL,
        platform_commission       DECIMAL(10,2) NOT NULL,
        worker_payout             DECIMAL(10,2) NOT NULL,
        gst_on_commission         DECIMAL(10,2) NOT NULL,
        razorpay_fee              DECIMAL(10,2),

        -- Razorpay references
        razorpay_order_id         VARCHAR(100) UNIQUE,
        razorpay_payment_id       VARCHAR(100),
        razorpay_transfer_id      VARCHAR(100),

        -- Status state machine
        status                    VARCHAR(30) NOT NULL DEFAULT 'pending'
                                  CHECK (status IN (
                                    'pending',
                                    'captured',
                                    'payout_pending',
                                    'paid_out',
                                    'refunded',
                                    'partially_refunded',
                                    'failed'
                                  )),

        dispute_window_expires_at TIMESTAMPTZ,
        payout_initiated_at       TIMESTAMPTZ,
        payout_settled_at         TIMESTAMPTZ,

        created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX idx_payments_worker         ON payments(worker_id, status);
      CREATE INDEX idx_payments_customer        ON payments(customer_id);
      CREATE INDEX idx_payments_razorpay_order  ON payments(razorpay_order_id);
      CREATE INDEX idx_payments_payout_pending  ON payments(status)
        WHERE status = 'payout_pending';
      CREATE INDEX idx_payments_dispute_window  ON payments(dispute_window_expires_at)
        WHERE status = 'captured';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_payments_dispute_window;
      DROP INDEX IF EXISTS idx_payments_payout_pending;
      DROP INDEX IF EXISTS idx_payments_razorpay_order;
      DROP INDEX IF EXISTS idx_payments_customer;
      DROP INDEX IF EXISTS idx_payments_worker;
      DROP TABLE IF EXISTS payments;
    `);
  }
}
