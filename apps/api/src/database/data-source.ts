import { join } from "path";

import { DataSource } from "typeorm";

/**
 * Canonical TypeORM DataSource used by:
 * - NestJS TypeOrmModule (via database.module.ts)
 * - typeorm CLI for running migrations (`pnpm migration:run`)
 *
 * Never import this directly in application code — use the injected
 * DataSource via NestJS DI instead.
 */
export const AppDataSource = new DataSource({
  type: "postgres",
  // Fallback to localhost for the migration CLI; real value comes from env
  url:
    process.env["DATABASE_URL"] ??
    "postgresql://kaamwala:kaamwala@localhost:5432/kaamwala",
  ssl:
    process.env["NODE_ENV"] === "production"
      ? { rejectUnauthorized: true }
      : false,
  migrations: [join(__dirname, "migrations", "*.{ts,js}")],
  entities: [join(__dirname, "..", "modules", "**", "*.entity.{ts,js}")],
  migrationsTableName: "migrations",
  synchronize: false,
  logging:
    process.env["NODE_ENV"] === "development" ? ["query", "error"] : ["error"],
});
