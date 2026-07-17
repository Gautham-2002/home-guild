import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMessages1717000012000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE messages (
        id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        room_id    UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
        sender_id  UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
        body       TEXT,
        photo_key  VARCHAR(500),
        msg_type   VARCHAR(20) NOT NULL DEFAULT 'text'
                   CHECK (msg_type IN ('text', 'photo', 'system')),
        read_at    TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

        -- Either body or photo_key must be present
        CONSTRAINT chk_message_content CHECK (
          (msg_type = 'text'   AND body IS NOT NULL) OR
          (msg_type = 'photo'  AND photo_key IS NOT NULL) OR
          (msg_type = 'system' AND body IS NOT NULL)
        )
      );

      -- Messages are append-only; this index supports paginated history fetches
      CREATE INDEX idx_messages_room ON messages(room_id, created_at DESC);
      CREATE INDEX idx_messages_unread ON messages(room_id, read_at)
        WHERE read_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_messages_unread;
      DROP INDEX IF EXISTS idx_messages_room;
      DROP TABLE IF EXISTS messages;
    `);
  }
}
