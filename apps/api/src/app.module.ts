import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { LoggerModule } from "nestjs-pino";

import { DatabaseModule } from "./database/database.module";
import { RedisModule } from "./common/redis/redis.module";
import { AuthModule } from "./modules/auth/auth.module";
import { WorkersModule } from "./modules/workers/workers.module";
import { CustomersModule } from "./modules/customers/customers.module";
import { JobsModule } from "./modules/jobs/jobs.module";
import { BidsModule } from "./modules/bids/bids.module";
import { PaymentsModule } from "./modules/payments/payments.module";
import { ChatModule } from "./modules/chat/chat.module";
import { ReviewsModule } from "./modules/reviews/reviews.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { KycModule } from "./modules/kyc/kyc.module";
import { DisputesModule } from "./modules/disputes/disputes.module";
import { AdminModule } from "./modules/admin/admin.module";
import { HealthModule } from "./modules/health/health.module";

@Module({
  imports: [
    // Config — must be first; all other modules depend on it
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env.local", ".env"],
      cache: true,
      expandVariables: true,
    }),

    // Structured JSON logging (pino)
    // Conditionally spread transport so we never pass `undefined` for a typed property
    // (required by exactOptionalPropertyTypes: true)
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env["NODE_ENV"] === "production" ? "info" : "debug",
        ...(process.env["NODE_ENV"] !== "production" && {
          transport: {
            target: "pino-pretty",
            options: { colorize: true, singleLine: true },
          },
        }),
        // Never log PII in request/response bodies
        serializers: {
          req: (req: { method: string; url: string }) => ({
            method: req.method,
            url: req.url,
          }),
          res: (res: { statusCode: number }) => ({
            statusCode: res.statusCode,
          }),
        },
        redact: [
          "req.headers.authorization",
          "req.body.otp",
          "req.body.password",
        ],
      },
    }),

    // Infrastructure
    DatabaseModule,
    RedisModule,

    // Feature modules (PE1 owns: Auth, Workers, Customers, Jobs, Bids, Reviews, Notifications, KYC, Disputes, Admin)
    // PE2 owns: Payments, Chat
    AuthModule,
    WorkersModule,
    CustomersModule,
    JobsModule,
    BidsModule,
    PaymentsModule,
    ChatModule,
    ReviewsModule,
    NotificationsModule,
    KycModule,
    DisputesModule,
    AdminModule,

    // Health check (no auth required)
    HealthModule,
  ],
})
export class AppModule {}
