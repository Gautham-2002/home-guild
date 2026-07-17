import { writeFileSync } from "fs";

import { NestFactory } from "@nestjs/core";
import { ValidationPipe, VersioningType } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { Logger } from "nestjs-pino";
import helmet from "helmet";
import * as Sentry from "@sentry/node";
import { dump } from "js-yaml";
import { RAZORPAY_WEBHOOK_PATH } from "@kaamwala/shared-constants";

import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/filters/http-exception.filter";
import { LoggingInterceptor } from "./common/interceptors/logging.interceptor";

async function bootstrap(): Promise<void> {
  // Sentry must initialise before the app — it patches global error handlers
  // dsn is optional — omit entirely if not configured rather than passing undefined
  const sentryDsn = process.env["SENTRY_DSN"];
  Sentry.init({
    ...(sentryDsn !== undefined && { dsn: sentryDsn }),
    environment: process.env["NODE_ENV"] ?? "development",
    tracesSampleRate: process.env["NODE_ENV"] === "production" ? 0.1 : 1.0,
  });

  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  // Structured JSON logging via pino
  app.useLogger(app.get(Logger));

  // Security headers
  app.use(helmet());

  // CORS
  app.enableCors({
    origin: process.env["ALLOWED_ORIGINS"]?.split(",") ?? [
      "http://localhost:3000",
    ],
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    credentials: true,
  });

  // Raw body parser for Razorpay webhooks — MUST come before express json().
  // PE2 depends on this. Do NOT remove.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  app.use(
    RAZORPAY_WEBHOOK_PATH,
    require("express").raw({ type: "application/json" }),
  );

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip unknown properties
      forbidNonWhitelisted: true, // Throw on unknown properties
      transform: true, // Auto-transform payload to DTO classes
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global exception filter — unified error response format
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global logging interceptor
  app.useGlobalInterceptors(new LoggingInterceptor());

  // URI-based versioning — /v1/...
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: "1" });

  // Swagger (disabled in production)
  if (process.env["NODE_ENV"] !== "production") {
    const config = new DocumentBuilder()
      .setTitle("KaamWala API")
      .setDescription("KaamWala hyperlocal worker marketplace API")
      .setVersion("1.0")
      .addBearerAuth({ type: "http", scheme: "bearer", bearerFormat: "JWT" })
      .addTag("auth", "OTP-based authentication")
      .addTag("workers", "Worker profiles and KYC")
      .addTag("customers", "Customer profiles")
      .addTag("jobs", "Job posting and management")
      .addTag("bids", "Bid submission and acceptance")
      .addTag("payments", "Razorpay payment flow (PE2)")
      .addTag("chat", "Real-time chat (PE2)")
      .addTag("reviews", "Job reviews and ratings")
      .addTag("notifications", "Push and SMS notifications")
      .addTag("kyc", "KYC verification via HyperVerge")
      .addTag("disputes", "Dispute management")
      .addTag("admin", "Admin operations")
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup("docs", app, document, {
      swaggerOptions: { persistAuthorization: true },
    });

    // Export OpenAPI spec for PE3's Prism mock server
    writeFileSync("./openapi.yaml", dump(document));
  }

  const port = process.env["PORT"] ?? 3000;
  await app.listen(port);
  app.get(Logger).log(`API running on port ${port}`, "Bootstrap");
}

void bootstrap();
