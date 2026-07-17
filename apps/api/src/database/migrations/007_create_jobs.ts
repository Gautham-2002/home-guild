import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateJobs1717000007000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE jobs (
        id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        customer_id     UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
        category_id     UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,

        -- Job details
        title           VARCHAR(200),
        description     TEXT NOT NULL,
        photo_keys      TEXT[],
        budget_min      DECIMAL(10,2),
        budget_max      DECIMAL(10,2),
        urgency         VARCHAR(20) NOT NULL DEFAULT 'flexible'
                        CHECK (urgency IN ('asap', 'today', 'this_week', 'flexible')),

        -- Location
        address_text    TEXT NOT NULL,
        locality        VARCHAR(100),
        pincode         VARCHAR(10),
        lat             DECIMAL(9,6) NOT NULL,
        lng             DECIMAL(9,6) NOT NULL,

        -- Scheduling
        preferred_date  DATE,
        preferred_time  VARCHAR(20) CHECK (preferred_time IN ('morning', 'afternoon', 'evening')),

        -- State machine
        status          VARCHAR(20) NOT NULL DEFAULT 'posted'
                        CHECK (status IN (
                          'posted', 'bidding', 'matched', 'in_progress',
                          'completed', 'disputed', 'cancelled', 'expired'
                        )),
        accepted_bid_id UUID,
        expires_at      TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),

        -- Timestamps
        matched_at      TIMESTAMPTZ,
        started_at      TIMESTAMPTZ,
        completed_at    TIMESTAMPTZ,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at      TIMESTAMPTZ
      );

      -- Critical indexes for the matching query (see matching.service.ts)
      CREATE INDEX idx_jobs_status_category ON jobs(status, category_id) WHERE deleted_at IS NULL;
      CREATE INDEX idx_jobs_pincode         ON jobs(pincode)             WHERE deleted_at IS NULL;
      CREATE INDEX idx_jobs_lat_lng         ON jobs(lat, lng)            WHERE deleted_at IS NULL;
      CREATE INDEX idx_jobs_customer        ON jobs(customer_id);
      CREATE INDEX idx_jobs_expires         ON jobs(expires_at)          WHERE status IN ('posted', 'bidding');
      CREATE INDEX idx_jobs_updated_at      ON jobs(updated_at DESC);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_jobs_updated_at;
      DROP INDEX IF EXISTS idx_jobs_expires;
      DROP INDEX IF EXISTS idx_jobs_customer;
      DROP INDEX IF EXISTS idx_jobs_lat_lng;
      DROP INDEX IF EXISTS idx_jobs_pincode;
      DROP INDEX IF EXISTS idx_jobs_status_category;
      DROP TABLE IF EXISTS jobs;
    `);
  }
}
