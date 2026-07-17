import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateWorkers1717000003000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE workers (
        id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id               UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,

        -- KYC
        kyc_status            VARCHAR(20) NOT NULL DEFAULT 'pending'
                              CHECK (kyc_status IN ('pending', 'in_review', 'approved', 'rejected')),
        aadhaar_last4         VARCHAR(4),
        kyc_provider_ref      VARCHAR(100),
        kyc_reviewed_at       TIMESTAMPTZ,
        kyc_reviewed_by       UUID REFERENCES users(id),

        -- Profile
        bio                   TEXT,
        years_experience      SMALLINT,
        service_radius_km     SMALLINT NOT NULL DEFAULT 10,
        home_lat              DECIMAL(9,6),
        home_lng              DECIMAL(9,6),
        city                  VARCHAR(50),

        -- Availability
        available_from        TIME,
        available_to          TIME,
        available_days        SMALLINT[] DEFAULT '{1,2,3,4,5,6}',

        -- Metrics (denormalised for fast read — updated by triggers in service layer)
        total_jobs_completed  INTEGER NOT NULL DEFAULT 0,
        avg_rating            DECIMAL(3,2),
        total_reviews         INTEGER NOT NULL DEFAULT 0,
        response_rate         DECIMAL(5,2),

        is_available          BOOLEAN NOT NULL DEFAULT TRUE,
        created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX idx_workers_user_id ON workers(user_id);
      CREATE INDEX idx_workers_kyc_status ON workers(kyc_status);
      CREATE INDEX idx_workers_city ON workers(city);
      CREATE INDEX idx_workers_available ON workers(is_available) WHERE kyc_status = 'approved';
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_workers_available;
      DROP INDEX IF EXISTS idx_workers_city;
      DROP INDEX IF EXISTS idx_workers_kyc_status;
      DROP INDEX IF EXISTS idx_workers_user_id;
      DROP TABLE IF EXISTS workers;
    `);
  }
}
