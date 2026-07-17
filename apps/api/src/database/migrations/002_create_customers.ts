import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCustomers1717000002000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE customers (
        id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id      UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
        city         VARCHAR(50),
        pincode      VARCHAR(10),
        default_lat  DECIMAL(9,6),
        default_lng  DECIMAL(9,6),
        address_text TEXT,
        created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX idx_customers_user_id ON customers(user_id);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_customers_user_id;
      DROP TABLE IF EXISTS customers;
    `);
  }
}
