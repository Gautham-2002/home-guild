import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUsers1717000001000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE users (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        phone         VARCHAR(15) NOT NULL UNIQUE,
        role          VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'worker', 'admin')),
        name          VARCHAR(100),
        fcm_token     TEXT,
        language      VARCHAR(5) NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'te', 'hi')),
        is_active     BOOLEAN NOT NULL DEFAULT TRUE,
        last_login_at TIMESTAMPTZ,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at    TIMESTAMPTZ
      );

      CREATE INDEX idx_users_phone ON users(phone) WHERE deleted_at IS NULL;
      CREATE INDEX idx_users_role ON users(role) WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_users_role;
      DROP INDEX IF EXISTS idx_users_phone;
      DROP TABLE IF EXISTS users;
    `);
  }
}
