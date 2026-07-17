import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCategories1717000004000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE categories (
        id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        slug      VARCHAR(50) NOT NULL UNIQUE,
        name_en   VARCHAR(100) NOT NULL,
        name_te   VARCHAR(100),
        name_hi   VARCHAR(100),
        icon      VARCHAR(50),
        is_active BOOLEAN NOT NULL DEFAULT TRUE
      );

      CREATE INDEX idx_categories_slug ON categories(slug) WHERE is_active = TRUE;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_categories_slug;
      DROP TABLE IF EXISTS categories;
    `);
  }
}
