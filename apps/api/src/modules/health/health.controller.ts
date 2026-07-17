import {
  Controller,
  Get,
  Inject,
  ServiceUnavailableException,
  VERSION_NEUTRAL,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { DataSource } from "typeorm";
import type Redis from "ioredis";

import { REDIS_CLIENT } from "../../common/redis/redis.constants";

@ApiTags("health")
@Controller({ path: "health", version: VERSION_NEUTRAL })
export class HealthController {
  constructor(
    @InjectDataSource() private readonly db: DataSource,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  @Get()
  @ApiOperation({ summary: "Health check — checks DB and Redis connectivity" })
  async check(): Promise<{
    status: "ok";
    postgres: "ok";
    redis: "ok";
    uptime: number;
  }> {
    const errors: string[] = [];

    // Postgres
    try {
      await this.db.query("SELECT 1");
    } catch (err) {
      errors.push(`postgres: ${(err as Error).message}`);
    }

    // Redis
    try {
      const pong = await this.redis.ping();
      if (pong !== "PONG") errors.push("redis: unexpected response");
    } catch (err) {
      errors.push(`redis: ${(err as Error).message}`);
    }

    if (errors.length > 0) {
      throw new ServiceUnavailableException({ status: "error", errors });
    }

    return {
      status: "ok",
      postgres: "ok",
      redis: "ok",
      uptime: Math.floor(process.uptime()),
    };
  }
}
