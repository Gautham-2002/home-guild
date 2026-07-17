import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBids1717000008000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE bids (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        job_id      UUID NOT NULL REFERENCES jobs(id) ON DELETE RESTRICT,
        worker_id   UUID NOT NULL REFERENCES workers(id) ON DELETE RESTRICT,

        amount      DECIMAL(10,2) NOT NULL,
        note        VARCHAR(200),
        status      VARCHAR(20) NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn')),
        eta_minutes SMALLINT,

        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

        UNIQUE (job_id, worker_id)
      );

      CREATE INDEX idx_bids_job    ON bids(job_id);
      CREATE INDEX idx_bids_worker ON bids(worker_id);
      CREATE INDEX idx_bids_status ON bids(status) WHERE status = 'pending';

      -- Now that bids table exists, add the FK from jobs.accepted_bid_id
      ALTER TABLE jobs
        ADD CONSTRAINT fk_jobs_accepted_bid
        FOREIGN KEY (accepted_bid_id) REFERENCES bids(id) ON DELETE SET NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE jobs DROP CONSTRAINT IF EXISTS fk_jobs_accepted_bid;
      DROP INDEX IF EXISTS idx_bids_status;
      DROP INDEX IF EXISTS idx_bids_worker;
      DROP INDEX IF EXISTS idx_bids_job;
      DROP TABLE IF EXISTS bids;
    `);
  }
}
