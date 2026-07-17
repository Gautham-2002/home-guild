import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateWorkerPortfolioPhotos1717000006000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE worker_portfolio_photos (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        worker_id     UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
        s3_key        VARCHAR(500) NOT NULL,
        thumbnail_key VARCHAR(500),
        caption       TEXT,
        category_id   UUID REFERENCES categories(id) ON DELETE SET NULL,
        sort_order    SMALLINT NOT NULL DEFAULT 0,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX idx_portfolio_worker ON worker_portfolio_photos(worker_id);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_portfolio_worker;
      DROP TABLE IF EXISTS worker_portfolio_photos;
    `);
  }
}
