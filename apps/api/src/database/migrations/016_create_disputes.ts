import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDisputes1717000016000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE disputes (
        id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        job_id          UUID NOT NULL REFERENCES jobs(id) ON DELETE RESTRICT,
        raised_by       UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        reason          VARCHAR(50) NOT NULL,
        description     TEXT,
        evidence_keys   TEXT[],
        status          VARCHAR(20) NOT NULL DEFAULT 'open'
                        CHECK (status IN ('open', 'in_review', 'resolved', 'closed')),
        resolution      VARCHAR(30) CHECK (resolution IN ('full_refund', 'partial_refund', 'no_action')),
        resolved_by     UUID REFERENCES users(id),
        resolution_note TEXT,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        resolved_at     TIMESTAMPTZ
      );

      CREATE INDEX idx_disputes_job    ON disputes(job_id);
      CREATE INDEX idx_disputes_status ON disputes(status) WHERE status IN ('open', 'in_review');
      CREATE INDEX idx_disputes_raised ON disputes(raised_by);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_disputes_raised;
      DROP INDEX IF EXISTS idx_disputes_status;
      DROP INDEX IF EXISTS idx_disputes_job;
      DROP TABLE IF EXISTS disputes;
    `);
  }
}
