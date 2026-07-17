import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateKycRequests1717000015000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE kyc_requests (
        id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        worker_id           UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
        provider            VARCHAR(20) NOT NULL DEFAULT 'hyperverge',
        provider_request_id VARCHAR(100),
        status              VARCHAR(20) NOT NULL DEFAULT 'initiated'
                            CHECK (status IN ('initiated', 'pending', 'approved', 'rejected', 'expired')),
        result              JSONB,
        selfie_s3_key       VARCHAR(500),
        doc_s3_key          VARCHAR(500),
        created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        completed_at        TIMESTAMPTZ
      );

      CREATE INDEX idx_kyc_worker    ON kyc_requests(worker_id);
      CREATE INDEX idx_kyc_status    ON kyc_requests(status) WHERE status IN ('initiated', 'pending');
      CREATE INDEX idx_kyc_provider  ON kyc_requests(provider_request_id);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_kyc_provider;
      DROP INDEX IF EXISTS idx_kyc_status;
      DROP INDEX IF EXISTS idx_kyc_worker;
      DROP TABLE IF EXISTS kyc_requests;
    `);
  }
}
