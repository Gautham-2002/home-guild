import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateNotificationLog1717000014000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE notification_log (
        id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type    VARCHAR(50) NOT NULL,
        channel VARCHAR(20) NOT NULL CHECK (channel IN ('push', 'sms', 'in_app')),
        title   TEXT,
        body    TEXT,
        data    JSONB,
        status  VARCHAR(20) NOT NULL DEFAULT 'sent'
                CHECK (status IN ('sent', 'delivered', 'failed')),
        sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      -- Retention: truncate entries older than 90 days via scheduled cron
      CREATE INDEX idx_notif_user    ON notification_log(user_id, sent_at DESC);
      CREATE INDEX idx_notif_sent_at ON notification_log(sent_at DESC);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS idx_notif_sent_at;
      DROP INDEX IF EXISTS idx_notif_user;
      DROP TABLE IF EXISTS notification_log;
    `);
  }
}
