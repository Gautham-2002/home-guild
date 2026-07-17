import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateChatRooms1717000011000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE chat_rooms (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        job_id      UUID NOT NULL UNIQUE REFERENCES jobs(id) ON DELETE RESTRICT,
        customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
        worker_id   UUID NOT NULL REFERENCES workers(id) ON DELETE RESTRICT,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX idx_chat_rooms_customer ON chat_rooms(customer_id);
      CREATE INDEX idx_chat_rooms_worker   ON chat_rooms(worker_id);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_chat_rooms_worker;
      DROP INDEX IF EXISTS idx_chat_rooms_customer;
      DROP TABLE IF EXISTS chat_rooms;
    `);
  }
}
