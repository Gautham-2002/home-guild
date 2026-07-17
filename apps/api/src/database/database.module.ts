import { join } from "path";

import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigService } from "@nestjs/config";

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: (config: ConfigService) => ({
        type: "postgres",
        url: config.getOrThrow<string>("DATABASE_URL"),
        ssl:
          config.get<string>("NODE_ENV") === "production"
            ? { rejectUnauthorized: true }
            : false,
        entities: [join(__dirname, "..", "modules", "**", "*.entity.{ts,js}")],
        migrations: [join(__dirname, "migrations", "*.{ts,js}")],
        migrationsTableName: "migrations",
        synchronize: false,
        logging:
          config.get<string>("NODE_ENV") === "development"
            ? (["query", "error"] as const)
            : (["error"] as const),
      }),
      inject: [ConfigService],
    }),
  ],
})
export class DatabaseModule {}
