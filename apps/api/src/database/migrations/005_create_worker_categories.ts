import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateWorkerCategories1717000005000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE worker_categories (
        worker_id   UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
        category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
        hourly_rate DECIMAL(10,2),
        fixed_rates JSONB,
        PRIMARY KEY (worker_id, category_id)
      );

      CREATE INDEX idx_worker_categories_category ON worker_categories(category_id);
      CREATE INDEX idx_worker_categories_worker ON worker_categories(worker_id);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_worker_categories_worker;
      DROP INDEX IF EXISTS idx_worker_categories_category;
      DROP TABLE IF EXISTS worker_categories;
    `);
  }
}
