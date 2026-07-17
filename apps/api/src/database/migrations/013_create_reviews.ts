import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateReviews1717000013000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE reviews (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        job_id        UUID NOT NULL REFERENCES jobs(id) ON DELETE RESTRICT,
        reviewer_id   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        reviewee_id   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        reviewer_role VARCHAR(10) NOT NULL CHECK (reviewer_role IN ('customer', 'worker')),

        rating        SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
        body          TEXT,
        photo_keys    TEXT[],

        -- Blind review: hidden until both parties submit or window expires
        is_visible    BOOLEAN NOT NULL DEFAULT FALSE,

        created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

        UNIQUE (job_id, reviewer_id)
      );

      CREATE INDEX idx_reviews_reviewee ON reviews(reviewee_id) WHERE is_visible = TRUE;
      CREATE INDEX idx_reviews_job       ON reviews(job_id);
      -- Used to check if both reviews are in for a job
      CREATE INDEX idx_reviews_visible   ON reviews(job_id, is_visible);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_reviews_visible;
      DROP INDEX IF EXISTS idx_reviews_job;
      DROP INDEX IF EXISTS idx_reviews_reviewee;
      DROP TABLE IF EXISTS reviews;
    `);
  }
}
