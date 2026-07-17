import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Seeds the founding admin user.
 *
 * IMPORTANT: Replace '+91XXXXXXXXXX' with the actual founder phone number
 * before running this migration on any environment. This is the only way
 * to create an admin — there is no public API endpoint for this.
 *
 * Admin users cannot be created or promoted via the API under any circumstances.
 */
export class SeedAdminUser1717000018000 implements MigrationInterface {
  private readonly ADMIN_PHONE = process.env['SEED_ADMIN_PHONE'] ?? '+91XXXXXXXXXX';
  private readonly ADMIN_NAME  = process.env['SEED_ADMIN_NAME']  ?? 'CTO';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (this.ADMIN_PHONE === '+91XXXXXXXXXX') {
      console.warn(
        '[MIGRATION 018] WARNING: SEED_ADMIN_PHONE not set. ' +
        'Admin user created with placeholder phone. ' +
        'Set the env var and re-run, or update manually.'
      );
    }

    await queryRunner.query(
      `INSERT INTO users (id, phone, role, name, is_active)
       VALUES (gen_random_uuid(), $1, 'admin', $2, TRUE)
       ON CONFLICT (phone) DO UPDATE SET role = 'admin', name = EXCLUDED.name;`,
      [this.ADMIN_PHONE, this.ADMIN_NAME]
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM users WHERE phone = $1 AND role = 'admin';`,
      [this.ADMIN_PHONE]
    );
  }
}
