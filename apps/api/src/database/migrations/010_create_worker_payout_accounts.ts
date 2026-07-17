import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateWorkerPayoutAccounts1717000010000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE worker_payout_accounts (
        id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        worker_id                   UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
        account_type                VARCHAR(20) NOT NULL CHECK (account_type IN ('bank', 'upi')),

        -- Bank details (AES-256 encrypted at application layer before storing)
        bank_account_no             VARCHAR(200),
        bank_ifsc                   VARCHAR(20),
        bank_name                   VARCHAR(100),
        account_holder              VARCHAR(100),

        -- UPI
        upi_id                      VARCHAR(100),

        is_primary                  BOOLEAN NOT NULL DEFAULT TRUE,
        razorpay_fund_account_id    VARCHAR(100),
        verified_at                 TIMESTAMPTZ,
        created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      -- Enforce only one primary account per worker
      CREATE UNIQUE INDEX idx_payout_accounts_primary
        ON worker_payout_accounts(worker_id)
        WHERE is_primary = TRUE;

      CREATE INDEX idx_payout_accounts_worker ON worker_payout_accounts(worker_id);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_payout_accounts_worker;
      DROP INDEX IF EXISTS idx_payout_accounts_primary;
      DROP TABLE IF EXISTS worker_payout_accounts;
    `);
  }
}
