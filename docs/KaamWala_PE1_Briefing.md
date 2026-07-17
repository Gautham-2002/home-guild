# KaamWala — Engineer Briefing: PE1

## Role: Foundation Owner → Backend Core Engineer

**Timeline:** 16 Weeks | **Stack:** NestJS, TypeScript, PostgreSQL, Terraform
**Prepared by:** Founder / CTO | **Date:** June 2026

---

> **Your role in one sentence:**
> You are the architect of the foundation that the other two engineers build on top of — and then you own the core business logic of the platform: jobs, bids, matching, reviews, notifications, and the admin API.

---

## Documents You Must Read First (in this order)

| Document                              | Why                                                                     |
| ------------------------------------- | ----------------------------------------------------------------------- |
| `KaamWala_Doc1_MVP_Architecture.md`   | Your primary technical reference — read every section                   |
| `KaamWala_Doc2_Scale_Architecture.md` | Read before making any foundation decision — ensures your choices scale |
| `KaamWala_FullScope_PRD_v2.md`        | Understand the full product so you make good API design decisions       |
| `KaamWala_Master_Dev_Plan.md`         | Understand how your work fits with PE2 and PE3                          |

**Read the architecture doc before writing a single line of code.** Every decision you make in Weeks 1-2 is load-bearing. The schema you design, the module structure you choose, the conventions you document — these are the rails PE2 and PE3 run on.

---

## Your Ownership Map

```
┌─────────────────────────────────────────────────────────┐
│  WEEKS 1-2: FOUNDATION (you alone)                       │
│  ├── Terraform infrastructure                            │
│  ├── Monorepo structure + tooling                        │
│  ├── Database schema (ALL tables)                        │
│  ├── NestJS scaffold (ALL module stubs)                  │
│  ├── Shared types package                                │
│  ├── CI/CD pipeline                                      │
│  └── Auth module (complete + tested)                     │
├─────────────────────────────────────────────────────────┤
│  WEEKS 3-10: BACKEND CORE (your domain)                  │
│  ├── Worker module (profile, KYC, categories, portfolio) │
│  ├── Customer module (profile)                           │
│  ├── Jobs module (full CRUD + state machine)             │
│  ├── Bids module (submit, withdraw, accept)              │
│  ├── Matching service (job feed algorithm)               │
│  ├── Reviews module (blind system, rating recalc)        │
│  ├── Notifications module (FCM + SMS, templates)         │
│  └── Admin API (KYC queue, disputes, analytics)          │
├─────────────────────────────────────────────────────────┤
│  WEEKS 11-14: INTEGRATION + ADMIN UI                     │
│  ├── Admin panel (Next.js) — functional screens          │
│  ├── Performance audit + query optimisation              │
│  └── Integration support for PE3                         │
└─────────────────────────────────────────────────────────┘
```

**What you do NOT own:**

- Payments, escrow, payouts → PE2
- Chat (Socket.IO) → PE2
- Media / S3 presigned URLs → PE2
- React Native apps → PE3

---

## Phase 1: Foundation (Weeks 1–2)

### Your Mandate

Everything you build in these two weeks must be **complete, stable, and documented** before Week 3 begins. PE2 and PE3 cannot start productive backend/mobile work until:

1. Infrastructure is running and accessible
2. Database schema is finalised
3. Auth is working end-to-end
4. All module stubs exist
5. OpenAPI spec is published

Do not let Week 3 begin until the exit checklist at the bottom of this section is fully checked off.

---

### Week 1, Days 1-2: Repository + Monorepo

**Create the monorepo structure:**

```bash
# Use pnpm workspaces
npx create-turbo@latest kaamwala --package-manager pnpm

# Final structure:
kaamwala/
├── apps/
│   ├── api/           # NestJS — you + PE2
│   ├── customer-app/  # React Native — PE3
│   ├── worker-app/    # React Native — PE3
│   └── admin/         # Next.js — you (Week 12-13)
├── packages/
│   ├── shared-types/  # DTOs, enums, interfaces
│   ├── shared-constants/
│   └── eslint-config/
├── infrastructure/    # Terraform
├── .github/workflows/
└── docs/              # Architecture docs committed here
```

**Tooling decisions — make these on Day 1, document in CONTRIBUTING.md, non-negotiable:**

```jsonc
// apps/api/tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "exactOptionalPropertyTypes": true,
    "noUncheckedIndexedAccess": true, // Forces null checks on array access
    "target": "ES2022",
    "module": "commonjs",
    "moduleResolution": "node",
    "emitDecoratorMetadata": true, // Required for NestJS
    "experimentalDecorators": true,
  },
}
```

```javascript
// .nvmrc
22.0.0

// .node-version (for tools that read this instead)
22.0.0
```

**CONTRIBUTING.md — write this on Day 2:**

```markdown
# Contributing to KaamWala API

## Branching

- `main` — production. Protected. No direct push.
- `develop` — integration. All feature branches merge here first.
- `feature/PE1-jobs-module` — format: feature/{engineer}-{description}
- Hotfixes: `hotfix/description` — branches from main, merges to both main + develop

## Commit Messages (Conventional Commits — enforced by commitlint)

feat: add job expiry background processor
fix: correct haversine distance calculation for edge latitudes
chore: add redis health check to /health endpoint
refactor: extract matching logic into dedicated service
test: add integration tests for blind review system

## Migration Rules (READ THIS)

1. One migration file per logical change. Never bundle unrelated changes.
2. Filename format: `{sequence}_{description}.ts` — e.g., `007_add_worker_location_index.ts`
3. Never edit a migration that has been run in ANY environment (staging or production)
4. Always write a `down()` method
5. Run `pnpm migration:verify` before raising a PR with migrations

## PR Rules

- Max 400 lines changed per PR. Split larger changes.
- All PRs require 1 approving review (not from author)
- CI must pass: lint + type-check + tests + build
- No merges on Fridays unless P0 fix
```

**Set up commitlint:**

```bash
pnpm add -D @commitlint/cli @commitlint/config-conventional husky
# Add to package.json scripts + .husky/commit-msg
```

---

### Week 1, Days 2-3: Terraform — Provision All Infrastructure

**Reference:** Architecture Doc 1, Section 19 (Deployment Strategy) for the complete Terraform code.

**Provision in this order (dependencies matter):**

1. VPC + subnets + security groups
2. RDS PostgreSQL (takes ~5 minutes to provision)
3. ElastiCache Redis
4. S3 bucket (media) + IAM role for EC2
5. ECR repository
6. EC2 instance
7. ALB + ACM certificate (certificate validation takes up to 30 minutes — kick this off early)
8. AWS Secrets Manager entries (create empty shells now, fill values manually)

**Secrets to create in Secrets Manager (all under `kaamwala/staging/`):**

```
kaamwala/staging/database-url       → postgresql://user:pass@host:5432/kaamwala
kaamwala/staging/redis-url          → redis://host:6379
kaamwala/staging/jwt-secret         → (generate: openssl rand -base64 64)
kaamwala/staging/jwt-refresh-secret → (generate: openssl rand -base64 64)
kaamwala/staging/msg91-api-key      → (fill when MSG91 account created)
kaamwala/staging/razorpay-key-id    → (fill when Razorpay approved — PE2 provides)
kaamwala/staging/razorpay-key-secret→ (fill when Razorpay approved — PE2 provides)
kaamwala/staging/razorpay-webhook-secret → (fill when Razorpay approved)
kaamwala/staging/hyperverge-app-id  → (fill when HyperVerge account created)
kaamwala/staging/hyperverge-app-key → (fill when HyperVerge account created)
kaamwala/staging/aes-encryption-key → (generate: openssl rand -hex 32)
kaamwala/staging/sentry-dsn         → (fill when Sentry project created)
```

**Output a `infrastructure/outputs.tf` that PE2 and PE3 can reference:**

```hcl
output "rds_endpoint" { value = aws_db_instance.postgres.endpoint }
output "redis_endpoint" { value = aws_elasticache_cluster.redis.cache_nodes[0].address }
output "s3_media_bucket" { value = aws_s3_bucket.media.bucket }
output "api_url" { value = "https://api.kaamwala.in" }
output "ecr_registry" { value = aws_ecr_repository.api.repository_url }
```

**Verify infrastructure is working:**

```bash
# From your local machine via SSH tunnel through bastion:
psql postgresql://kaamwala_user:@{rds_endpoint}:5432/kaamwala -c "SELECT 1"
redis-cli -h {redis_endpoint} PING
aws s3 ls s3://kaamwala-media-prod
```

Do not proceed to Day 4 until all three commands above return the expected output.

---

### Week 1, Days 3-5: Complete Database Schema + All Migrations

**This is the most consequential work in the entire 16 weeks.**

The complete schema is in Architecture Doc 1, Section 5. Your job is to translate it into TypeORM migrations exactly as specified. Do not improvise column names or types — the OpenAPI spec and shared types will be generated from this schema.

**Migration setup:**

```typescript
// apps/api/src/database/data-source.ts
import { DataSource } from "typeorm";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  migrations: ["src/database/migrations/*.ts"],
  entities: ["src/modules/**/entities/*.entity.ts"],
  migrationsTableName: "migrations",
});
```

**Migration sequence:**

```
001_create_users.ts
002_create_customers.ts
003_create_workers.ts
004_create_categories.ts
005_create_worker_categories.ts
006_create_worker_portfolio_photos.ts
007_create_jobs.ts
008_create_bids.ts
009_create_payments.ts
010_create_worker_payout_accounts.ts
011_create_chat_rooms.ts
012_create_messages.ts
013_create_reviews.ts
014_create_notification_log.ts
015_create_kyc_requests.ts
016_create_disputes.ts
017_seed_categories.ts
018_seed_admin_user.ts
```

**Seed categories (migration 017):**

```typescript
export class SeedCategories1717000017000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO categories (id, slug, name_en, name_te, name_hi, icon, is_active)
      VALUES
        (gen_random_uuid(), 'plumbing',    'Plumbing',    'ప్లంబింగ్',    'प्लंबिंग',    'tool',        true),
        (gen_random_uuid(), 'electrical',  'Electrical',  'ఎలక్ట్రికల్',  'इलेक्ट्रिकल', 'bolt',        true),
        (gen_random_uuid(), 'carpentry',   'Carpentry',   'వడ్రంగి',      'बढ़ईगीरी',    'armchair',    true)
    `);
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM categories WHERE slug IN ('plumbing', 'electrical', 'carpentry')`,
    );
  }
}
```

**Seed admin user (migration 018):**

```typescript
// Create a user with role='admin' using the founder's phone number
// Admin users cannot be created via the public API — only via this migration
await queryRunner.query(`
  INSERT INTO users (id, phone, role, name, is_active)
  VALUES (gen_random_uuid(), '+91XXXXXXXXXX', 'admin', 'CTO', true)
`);
```

**After running all migrations, verify in psql:**

```sql
-- Check all tables exist
SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;

-- Check indexes exist
SELECT indexname, tablename FROM pg_indexes WHERE schemaname = 'public' ORDER BY tablename;

-- Check categories seeded
SELECT * FROM categories;
```

---

### Week 2, Days 6-7: NestJS Application Scaffold

**Bootstrap the NestJS app with all production-grade global setup:**

```typescript
// apps/api/src/main.ts
import { NestFactory } from "@nestjs/core";
import { ValidationPipe, VersioningType } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { Logger } from "nestjs-pino";
import helmet from "helmet";
import * as Sentry from "@sentry/node";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/filters/http-exception.filter";
import { LoggingInterceptor } from "./common/interceptors/logging.interceptor";

async function bootstrap() {
  // Sentry must initialise before app
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
  });

  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  // Structured logging via pino
  app.useLogger(app.get(Logger));

  // Security headers
  app.use(helmet());

  // CORS
  app.enableCors({
    origin: process.env.ALLOWED_ORIGINS?.split(",") ?? [
      "http://localhost:3000",
    ],
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    credentials: true,
  });

  // IMPORTANT: Raw body parser for Razorpay webhooks — MUST come before json()
  // PE2 depends on this — do not remove
  app.use(
    "/v1/payments/webhook",
    require("express").raw({ type: "application/json" }),
  );

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip unknown properties
      forbidNonWhitelisted: true, // Throw on unknown properties
      transform: true, // Auto-transform to DTO types
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global exception filter — unified error response format
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global logging interceptor
  app.useGlobalInterceptors(new LoggingInterceptor());

  // API versioning
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: "1" });

  // Swagger (disabled in production)
  if (process.env.NODE_ENV !== "production") {
    const config = new DocumentBuilder()
      .setTitle("KaamWala API")
      .setVersion("1.0")
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup("docs", app, document);

    // Export OpenAPI spec to file for PE3's Prism mock server
    const fs = require("fs");
    fs.writeFileSync("./openapi.yaml", require("js-yaml").dump(document));
  }

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
```

**Create all module stubs** — every module must exist as a folder with a controller, service, and module file. Each controller method returns `{ message: 'Not implemented', status: 501 }`. The stubs are not throwaway — they are the scaffolding PE2 fills in.

**The critical shared types package:**

```typescript
// packages/shared-types/src/index.ts
// Every DTO, enum, and interface that both backend and mobile need

export enum JobStatus {
  POSTED = "posted",
  BIDDING = "bidding",
  MATCHED = "matched",
  IN_PROGRESS = "in_progress",
  COMPLETED = "completed",
  DISPUTED = "disputed",
  CANCELLED = "cancelled",
  EXPIRED = "expired",
}

export enum UserRole {
  CUSTOMER = "customer",
  WORKER = "worker",
  ADMIN = "admin",
}

export enum KycStatus {
  PENDING = "pending",
  IN_REVIEW = "in_review",
  APPROVED = "approved",
  REJECTED = "rejected",
}

export enum Urgency {
  ASAP = "asap",
  TODAY = "today",
  THIS_WEEK = "this_week",
  FLEXIBLE = "flexible",
}

export enum NotificationChannel {
  PUSH = "push",
  SMS = "sms",
  IN_APP = "in_app",
}

export enum PaymentStatus {
  PENDING = "pending",
  CAPTURED = "captured",
  PAYOUT_PENDING = "payout_pending",
  PAID_OUT = "paid_out",
  REFUNDED = "refunded",
  FAILED = "failed",
}

// API response wrapper type (used by PE3 to type all API responses)
export interface ApiResponse<T> {
  data: T | null;
  error: ApiError | null;
  meta: PaginationMeta | null;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

export interface PaginationMeta {
  cursor: string | null;
  has_more: boolean;
  total?: number;
}

// Notification event types (used by both notifications module and mobile for deep links)
export enum NotificationEventType {
  BID_RECEIVED = "bid_received",
  JOB_MATCHED = "job_matched",
  PAYMENT_CAPTURED = "payment_captured",
  JOB_STARTED = "job_started",
  JOB_COMPLETED = "job_completed",
  REVIEW_READY = "review_ready",
  PAYOUT_COMPLETED = "payout_completed",
  DISPUTE_RAISED = "dispute_raised",
  KYC_APPROVED = "kyc_approved",
  KYC_REJECTED = "kyc_rejected",
  CHAT_MESSAGE = "chat_message",
}
```

---

### Week 2, Days 7-10: Auth Module (Complete + Tested)

This is the only module you fully complete in Week 2. Everything else is a stub.

**OTP flow — exact implementation:**

```typescript
// modules/auth/auth.service.ts

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @Inject(REDIS_CLIENT) private redis: Redis,
    private jwtService: JwtService,
    private smsService: SmsService,
  ) {}

  async sendOtp(phone: string): Promise<void> {
    // Normalise phone number
    const normalised = normaliseIndianPhone(phone); // '+91XXXXXXXXXX'

    // Rate limit: max 3 OTPs per phone per hour
    const hourKey = `otp:rate:${normalised}:${getHourBucket()}`;
    const count = await this.redis.incr(hourKey);
    await this.redis.expire(hourKey, 3600);
    if (count > 3) {
      throw new TooManyRequestsException(
        "OTP limit reached. Try again in an hour.",
      );
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store in Redis: key = otp:{phone}, value = JSON, TTL = 10 minutes
    const otpData = { otp, attempts: 0, created_at: Date.now() };
    await this.redis.setex(`otp:${normalised}`, 600, JSON.stringify(otpData));

    // Send SMS via MSG91
    await this.smsService.sendOtp(normalised, otp);
  }

  async verifyOtp(
    phone: string,
    otp: string,
    deviceId: string,
    fcmToken?: string,
  ): Promise<AuthTokensDto> {
    const normalised = normaliseIndianPhone(phone);
    const stored = await this.redis.get(`otp:${normalised}`);

    if (!stored) {
      throw new UnauthorizedException("OTP expired or not found");
    }

    const otpData = JSON.parse(stored);

    // Increment attempt count before checking (prevent timing attacks)
    otpData.attempts += 1;
    if (otpData.attempts > 5) {
      await this.redis.del(`otp:${normalised}`);
      throw new UnauthorizedException("Too many incorrect attempts");
    }
    await this.redis.setex(`otp:${normalised}`, 600, JSON.stringify(otpData));

    if (otpData.otp !== otp) {
      throw new UnauthorizedException("Incorrect OTP");
    }

    // OTP correct — delete it (single use)
    await this.redis.del(`otp:${normalised}`);

    // Find or create user
    let user = await this.userRepo.findOne({ where: { phone: normalised } });
    if (!user) {
      user = await this.userRepo.save(
        this.userRepo.create({ phone: normalised, role: UserRole.CUSTOMER }),
      );
      // New user: role will be updated when they choose customer or worker
    }

    // Update FCM token if provided
    if (fcmToken) {
      await this.userRepo.update(user.id, {
        fcm_token: fcmToken,
        last_login_at: new Date(),
      });
    }

    return this.generateTokenPair(user);
  }

  async generateTokenPair(user: User): Promise<AuthTokensDto> {
    const payload: JwtPayload = {
      sub: user.id,
      role: user.role,
      phone: user.phone,
    };

    const accessToken = this.jwtService.sign(payload, { expiresIn: "15m" });
    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: "30d",
    });

    // Store refresh token in Redis for revocation
    const tokenId = uuidv4();
    await this.redis.setex(
      `refresh:${user.id}:${tokenId}`,
      30 * 24 * 3600,
      JSON.stringify({ token: hashToken(refreshToken), device_id: tokenId }),
    );

    return { access_token: accessToken, refresh_token: refreshToken, user };
  }
}
```

**Tests you must write for Auth (target >80% coverage):**

```typescript
// modules/auth/auth.service.spec.ts
describe("AuthService", () => {
  describe("sendOtp", () => {
    it("should store OTP in Redis with 10-minute TTL");
    it("should throw TooManyRequests after 3 sends in one hour");
    it("should normalise phone number with +91 prefix");
    it("should call SMS service with correct phone and OTP");
  });

  describe("verifyOtp", () => {
    it("should return tokens on correct OTP");
    it("should throw on expired OTP (key not in Redis)");
    it("should throw after 5 incorrect attempts");
    it("should delete OTP from Redis after successful verification");
    it("should create new user if phone not seen before");
    it("should update FCM token if provided");
  });

  describe("refresh", () => {
    it("should issue new access token from valid refresh token");
    it("should throw on revoked refresh token");
  });
});

// Integration test: full OTP flow end-to-end
describe("Auth (integration)", () => {
  it("should complete full flow: send OTP → verify → get access token → access protected route", async () => {
    // Uses real Redis (test container or test instance)
    // Uses stubbed SMS service (capture OTP from Redis directly in test)
    const phone = "+919876543210";
    await request(app.getHttpServer())
      .post("/v1/auth/otp/send")
      .send({ phone })
      .expect(200);

    const otp = await getOtpFromRedis(phone); // test helper
    const { body } = await request(app.getHttpServer())
      .post("/v1/auth/otp/verify")
      .send({ phone, otp })
      .expect(200);

    expect(body.data.access_token).toBeDefined();

    // Use token to access protected route
    await request(app.getHttpServer())
      .get("/v1/workers/me")
      .set("Authorization", `Bearer ${body.data.access_token}`)
      .expect(501); // Not implemented yet — but NOT 401
  });
});
```

---

### Week 2, End of Day 10: OpenAPI Spec Publication

After Auth is complete and all other modules are stubbed:

```bash
# Start the server in development
pnpm dev

# The swagger auto-export in main.ts writes openapi.yaml
# Commit this file to the repo

# Verify PE3 can run a mock server:
npx @stoplight/prism-cli mock ./openapi.yaml --port 4010

# Test mock:
curl -X POST http://localhost:4010/v1/auth/otp/send \
  -H "Content-Type: application/json" \
  -d '{"phone": "+919876543210"}'
# Should return 200 with a mocked response
```

Notify PE3 in Slack: "OpenAPI spec published. Prism mock server works on port 4010. You can start building now."

---

### Foundation Phase Exit Checklist (must be 100% before Week 3)

```
Infrastructure:
[ ] All Terraform resources applied successfully
[ ] RDS accessible, all 18 migrations run, categories seeded
[ ] Redis accessible, PING returns PONG
[ ] S3 bucket created, presigned URL upload verified
[ ] ALB + ACM certificate active (HTTPS working on api.kaamwala.in/health)
[ ] CI/CD pipeline: push to main triggers build + deploy successfully
[ ] EC2 serving the stubbed API (all routes return 501 except Auth)

Code:
[ ] Monorepo structure in place, pnpm workspaces working
[ ] CONTRIBUTING.md written and committed
[ ] shared-types package published and importable from apps/api
[ ] All 16 module folders exist with stubs
[ ] Auth module complete: OTP send/verify/refresh/logout all working
[ ] Auth unit tests passing with >80% coverage
[ ] Auth integration test passing in CI
[ ] Global exception filter returning consistent error format
[ ] Global validation pipe stripping unknown fields
[ ] Pino logging producing structured JSON in CloudWatch

Coordination:
[ ] PE2 has confirmed local environment running (pnpm install + docker compose up)
[ ] PE3 has confirmed Prism mock server running on their machine
[ ] OpenAPI spec committed to repo and PE3 confirmed they can mock it
[ ] Razorpay application submitted (confirm PE2 has done this)
[ ] Daily standup time agreed (9am)
[ ] Slack channels created: #api-contracts, #deployments, #bugs, #standup
```

---

## Phase 2: Backend Core (Weeks 3–10)

### Interface Contract With PE2 (Establish by End of Week 4)

Before you build `jobs.service.ts` and need to call payment logic, agree this interface with PE2:

```typescript
// packages/shared-types/src/service-interfaces.ts
// PE1 defines this. PE2 implements it. PE1 calls it.

export interface IPaymentsService {
  /**
   * Creates a Razorpay order for a job.
   * Called from jobs.service.ts when customer accepts a bid.
   */
  initiateJobPayment(params: {
    jobId: string;
    workerId: string;
    customerId: string;
    amount: number; // In rupees (not paise)
  }): Promise<{
    razorpay_order_id: string;
    razorpay_key_id: string;
    amount: number;
  }>;

  /**
   * Queues worker payout after job completion + dispute window.
   * Called from jobs.service.ts when customer marks job complete.
   */
  queuePayout(paymentId: string): Promise<void>;

  /**
   * Issues refund to customer. Called from admin dispute resolution.
   */
  refundPayment(params: {
    paymentId: string;
    amount: number;
    reason: string;
  }): Promise<void>;
}

// Mock implementation for development (you use this in jobs.service.ts until PE2 delivers real one)
export class MockPaymentsService implements IPaymentsService {
  async initiateJobPayment(params) {
    return {
      razorpay_order_id: `order_test_${Date.now()}`,
      razorpay_key_id: "rzp_test_mock",
      amount: params.amount,
    };
  }
  async queuePayout(_paymentId: string) {
    return;
  }
  async refundPayment(_params) {
    return;
  }
}
```

Tell PE2: "I'm using `MockPaymentsService` injected via a `PAYMENTS_SERVICE` token. When you're ready, swap the provider in `payments.module.ts`."

---

### Week 3: Worker Profile + KYC Module

**Worker profile — key implementation details:**

```typescript
// modules/workers/workers.service.ts

async createOrUpdateProfile(userId: string, dto: UpdateWorkerProfileDto) {
  // Find or create worker record linked to user
  let worker = await this.workerRepo.findOne({ where: { user_id: userId } });

  if (!worker) {
    // First time: set user role to 'worker'
    await this.userRepo.update(userId, { role: UserRole.WORKER });
    worker = this.workerRepo.create({ user_id: userId });
  }

  Object.assign(worker, {
    bio: dto.bio,
    years_experience: dto.years_experience,
    city: dto.city,
    service_radius_km: dto.service_radius_km ?? 10,
    home_lat: dto.home_lat,
    home_lng: dto.home_lng,
  });

  return this.workerRepo.save(worker);
}

async updateCategories(workerId: string, categories: UpdateCategoriesDto[]) {
  // Delete existing, insert new (simpler than upsert for MVP)
  await this.workerCategoryRepo.delete({ worker_id: workerId });
  const records = categories.map(c => ({
    worker_id: workerId,
    category_id: c.category_id,
    hourly_rate: c.hourly_rate,
    fixed_rates: c.fixed_rates,
  }));
  return this.workerCategoryRepo.save(records);
}
```

**KYC module — the webhook must be bulletproof:**

```typescript
// modules/kyc/kyc.service.ts

async initiateKyc(workerId: string): Promise<{ sdk_token: string }> {
  // Create a HyperVerge session
  const response = await this.hyperverge.createSession({
    appId: process.env.HYPERVERGE_APP_ID,
    appKey: process.env.HYPERVERGE_APP_KEY,
    workflowId: 'aadhaar_selfie_match',
    transactionId: workerId,  // Use workerId as transaction reference
  });

  // Log the KYC initiation
  await this.kycRequestRepo.save({
    worker_id: workerId,
    provider: 'hyperverge',
    provider_request_id: response.transactionId,
    status: 'initiated',
  });

  return { sdk_token: response.token };
}

// Called by BullMQ processor after webhook received
async processKycCallback(payload: HyperVergeWebhookPayload) {
  const request = await this.kycRequestRepo.findOne({
    where: { provider_request_id: payload.transactionId }
  });
  if (!request) {
    this.logger.error({ transactionId: payload.transactionId }, 'KYC callback for unknown request');
    return;
  }

  const success = payload.status === 'auto_approved' || payload.status === 'manual_review';
  const kycStatus = success ? KycStatus.IN_REVIEW : KycStatus.REJECTED;
  // Note: IN_REVIEW means KYC passed auto-checks, now awaiting ops manual approval

  await this.kycRequestRepo.update(request.id, {
    status: payload.status,
    result: payload,  // Store full payload for audit
    completed_at: new Date(),
  });

  await this.workerRepo.update(request.worker_id, { kyc_status: kycStatus });

  if (kycStatus === KycStatus.REJECTED) {
    await this.notificationsService.send({
      user_id: request.worker_id,
      type: NotificationEventType.KYC_REJECTED,
      data: { reason: payload.rejectionReason },
    });
  }
}
```

---

### Week 4: Jobs Module

**The job state machine — implement as a service method that enforces all transitions:**

```typescript
// modules/jobs/jobs.service.ts

private readonly VALID_TRANSITIONS: Record<JobStatus, JobStatus[]> = {
  [JobStatus.POSTED]:      [JobStatus.BIDDING, JobStatus.CANCELLED, JobStatus.EXPIRED],
  [JobStatus.BIDDING]:     [JobStatus.MATCHED, JobStatus.CANCELLED, JobStatus.EXPIRED],
  [JobStatus.MATCHED]:     [JobStatus.IN_PROGRESS, JobStatus.DISPUTED],
  [JobStatus.IN_PROGRESS]: [JobStatus.COMPLETED, JobStatus.DISPUTED],
  [JobStatus.COMPLETED]:   [JobStatus.DISPUTED],
  [JobStatus.DISPUTED]:    [],
  [JobStatus.CANCELLED]:   [],
  [JobStatus.EXPIRED]:     [],
};

async transitionJob(jobId: string, to: JobStatus, actorId: string): Promise<Job> {
  return this.db.transaction(async (manager) => {
    // Pessimistic lock — prevents race conditions on concurrent transitions
    const job = await manager.findOneOrFail(Job, {
      where: { id: jobId },
      lock: { mode: 'pessimistic_write' },
    });

    const allowed = this.VALID_TRANSITIONS[job.status];
    if (!allowed.includes(to)) {
      throw new BadRequestException(
        `Cannot transition job from '${job.status}' to '${to}'`
      );
    }

    job.status = to;
    if (to === JobStatus.IN_PROGRESS) job.started_at = new Date();
    if (to === JobStatus.COMPLETED)   job.completed_at = new Date();
    if (to === JobStatus.MATCHED)     job.matched_at = new Date();

    return manager.save(job);
  });
}
```

**Job expiry background processor:**

```typescript
// modules/jobs/processors/job-expiry.processor.ts

@Processor("job-expiry")
export class JobExpiryProcessor {
  @Process()
  async handleExpiry() {
    // Run every 15 minutes (scheduled in jobs.module.ts)
    const expired = await this.jobRepo
      .createQueryBuilder("j")
      .where("j.status IN (:...statuses)", { statuses: ["posted", "bidding"] })
      .andWhere("j.expires_at < NOW()")
      .getMany();

    for (const job of expired) {
      await this.jobsService.transitionJob(job.id, JobStatus.EXPIRED, "system");
      // Notify customer
      await this.notificationsService.send({
        user_id: job.customer_id,
        type: NotificationEventType.JOB_EXPIRED,
        data: { job_id: job.id, category: job.category_id },
      });
    }

    this.logger.log(
      { expired_count: expired.length },
      "Job expiry run complete",
    );
  }
}
```

---

### Week 5: Matching Service

**This is the most technically interesting part of your work. Read it carefully.**

```typescript
// modules/jobs/matching.service.ts

@Injectable()
export class MatchingService {
  async getJobFeedForWorker(worker: Worker): Promise<JobFeedItemDto[]> {
    const radius = worker.service_radius_km ?? 10;

    // STEP 1: Bounding box pre-filter (fast index scan)
    // 1 degree latitude ≈ 111km everywhere
    // 1 degree longitude ≈ 111km × cos(latitude) — varies by location
    const latDelta = radius / 111;
    const lngDelta =
      radius / (111 * Math.cos((worker.home_lat * Math.PI) / 180));

    const workerCategoryIds = worker.categories.map((c) => c.category_id);
    if (workerCategoryIds.length === 0) return [];

    const jobs = await this.jobRepo
      .createQueryBuilder("j")
      .innerJoinAndSelect("j.category", "cat")
      .leftJoin("j.bids", "b", "b.worker_id = :wid", { wid: worker.id })
      .addSelect("COUNT(j.bids)", "bid_count") // All bids count
      .addSelect(
        "CASE WHEN b.id IS NOT NULL THEN true ELSE false END",
        "has_my_bid",
      )
      .where("j.status IN (:...statuses)", { statuses: ["posted", "bidding"] })
      .andWhere("j.deleted_at IS NULL")
      .andWhere("j.expires_at > NOW()")
      .andWhere("j.category_id IN (:...cats)", { cats: workerCategoryIds })
      // Bounding box (uses idx_jobs_lat_lng index)
      .andWhere("j.lat BETWEEN :minLat AND :maxLat", {
        minLat: worker.home_lat - latDelta,
        maxLat: worker.home_lat + latDelta,
      })
      .andWhere("j.lng BETWEEN :minLng AND :maxLng", {
        minLng: worker.home_lng - lngDelta,
        maxLng: worker.home_lng + lngDelta,
      })
      .groupBy("j.id, cat.id, b.id")
      .orderBy("j.created_at", "DESC")
      .take(100) // Fetch more than needed, we'll filter + re-sort
      .getMany();

    // STEP 2: Precise distance calculation + scoring
    const urgencyWeight: Record<Urgency, number> = {
      asap: 30,
      today: 20,
      this_week: 10,
      flexible: 0,
    };

    return jobs
      .map((job) => {
        const distanceKm = haversine(
          worker.home_lat,
          worker.home_lng,
          job.lat,
          job.lng,
        );
        const score = urgencyWeight[job.urgency] - distanceKm * 2;
        return { job, distanceKm, score };
      })
      .filter(({ distanceKm }) => distanceKm <= radius)
      .sort((a, b) => b.score - a.score)
      .slice(0, 50) // Return top 50
      .map(({ job, distanceKm }) => ({
        id: job.id,
        category: { slug: job.category.slug, name_en: job.category.name_en },
        description: job.description.substring(0, 150), // Preview only
        locality: job.locality,
        distance_km: Math.round(distanceKm * 10) / 10,
        urgency: job.urgency,
        budget_min: job.budget_min,
        budget_max: job.budget_max,
        bid_count: parseInt(job["bid_count"] ?? "0"),
        has_my_bid: job["has_my_bid"] === "true",
        posted_at: job.created_at,
        // NOTE: customer name, full address NOT included here
      }));
  }
}
```

---

### Week 6: Job Acceptance Flow

The most critical endpoint in the system — the one where money changes hands. Implement with maximum care:

```typescript
async acceptBid(jobId: string, bidId: string, customerId: string) {
  return this.db.transaction(async (manager) => {
    // 1. Lock the job row
    const job = await manager.findOneOrFail(Job, {
      where: { id: jobId, customer_id: customerId },
      lock: { mode: 'pessimistic_write' },
      relations: ['bids'],
    });

    // 2. Validate state
    if (!['posted', 'bidding'].includes(job.status)) {
      throw new BadRequestException('Job is no longer accepting bids');
    }

    // 3. Find and validate the accepted bid
    const acceptedBid = job.bids.find(b => b.id === bidId && b.status === 'pending');
    if (!acceptedBid) {
      throw new NotFoundException('Bid not found or already withdrawn');
    }

    // 4. Initiate payment BEFORE updating job status
    // If payment creation fails, job remains in bidding state — correct behaviour
    const paymentDetails = await this.paymentsService.initiateJobPayment({
      jobId,
      workerId: acceptedBid.worker_id,
      customerId,
      amount: acceptedBid.amount,
    });

    // 5. Update job (only after payment order successfully created)
    job.status = JobStatus.MATCHED;
    job.matched_at = new Date();
    job.accepted_bid_id = bidId;
    await manager.save(job);

    // 6. Accept the winning bid
    await manager.update(Bid, bidId, { status: 'accepted' });

    // 7. Reject all other pending bids
    await manager.update(
      Bid,
      { job_id: jobId, status: 'pending' },
      { status: 'rejected' },
    );

    // 8. Create chat room (worker and customer can now message each other)
    await manager.save(ChatRoom, {
      job_id: jobId,
      customer_id: customerId,
      worker_id: acceptedBid.worker_id,
    });

    // 9. Notify rejected workers (enqueued, not awaited)
    void this.notifyRejectedWorkers(job.bids, acceptedBid.worker_id);

    return paymentDetails; // Return Razorpay order details to mobile
  });
}
```

---

### Weeks 7-10: Reviews, Notifications, Admin

**See Master Dev Plan for week-by-week details. Key points:**

**Reviews — the blind system integrity rule:**

```typescript
async submitReview(dto: SubmitReviewDto, submitter: User) {
  // Customer MUST have photo — enforce strictly
  if (submitter.role === UserRole.CUSTOMER) {
    if (!dto.photo_keys?.length) {
      throw new BadRequestException(
        'Please upload at least one photo of the completed work to submit a review'
      );
    }
    // Verify photos actually exist in S3
    for (const key of dto.photo_keys) {
      const exists = await this.s3.headObject({ Bucket: process.env.S3_BUCKET, Key: key })
        .promise().then(() => true).catch(() => false);
      if (!exists) throw new BadRequestException(`Photo ${key} not found`);
    }
  }
  // ... rest of implementation
}
```

**Notifications — the template engine:**

```typescript
// modules/notifications/templates/index.ts
// Type-safe template system

type TemplateData = Record<string, string | number>;
type Template = {
  title: (data: TemplateData) => string;
  body: (data: TemplateData) => string;
  sms?: (data: TemplateData) => string;
};

const TEMPLATES: Record<
  NotificationEventType,
  Record<"en" | "te" | "hi", Template>
> = {
  [NotificationEventType.BID_RECEIVED]: {
    en: {
      title: (d) => `New bid from ${d.worker_name}`,
      body: (d) =>
        `${d.worker_name} bid ₹${d.amount} on your ${d.category} job`,
      sms: (d) =>
        `KaamWala: ${d.worker_name} bid ₹${d.amount}. Open app to review.`,
    },
    te: {
      title: (d) => `${d.worker_name} నుండి కొత్త బిడ్`,
      body: (d) =>
        `${d.worker_name} మీ ${d.category} పనికి ₹${d.amount} బిడ్ చేశారు`,
      sms: (d) => `KaamWala: ${d.worker_name} ₹${d.amount} బిడ్. యాప్ తెరవండి.`,
    },
    hi: {
      title: (d) => `${d.worker_name} से नई बोली`,
      body: (d) =>
        `${d.worker_name} ने आपके ${d.category} काम के लिए ₹${d.amount} की बोली लगाई`,
      sms: (d) =>
        `KaamWala: ${d.worker_name} ने ₹${d.amount} बोली लगाई। ऐप खोलें।`,
    },
  },
  // ... all other event types
};
```

---

### Weeks 12-13: Admin Panel (Next.js)

Build the admin panel in Next.js. It is functional, not beautiful. Use Tailwind CSS. Every screen must be usable by a non-technical ops team member.

**Priority order:**

1. KYC Queue (needed from Day 1 of soft launch)
2. Job Monitor (needed from Day 1)
3. Dispute Queue (needed from Week 3 of soft launch)
4. Worker 360 (needed for support queries)
5. Analytics Dashboard (can be rough — just numbers)

**Admin panel connects to the same API.** It is not a direct database client. Every action goes through `POST /v1/admin/...` endpoints. The admin panel is just a UI over those endpoints.

---

### Week 14: Performance Audit

Run this query to find your slowest endpoints after 2 weeks of integration testing:

```sql
-- Enable query logging in RDS parameter group first
-- Then check pg_stat_statements:
SELECT
  query,
  calls,
  mean_exec_time,
  total_exec_time,
  rows
FROM pg_stat_statements
WHERE mean_exec_time > 50  -- Queries averaging >50ms
ORDER BY mean_exec_time DESC
LIMIT 20;
```

For every slow query: run `EXPLAIN ANALYZE` and add an index if a sequential scan is found where an index scan is possible.

---

## Your Quality Bar

- All endpoints you write must have at least one integration test
- All business logic (state machines, matching algorithm, review rules) must have unit tests
- No `console.log` — use `this.logger` (pino) everywhere
- No `any` in TypeScript — ever. If you're tempted to use `any`, spend 5 more minutes finding the right type.
- Every error must be logged with context: `{ job_id, user_id, error }` — never just the error message

---

## Your Weekly Deliverable Summary

| Week  | Must Ship                                                          |
| ----- | ------------------------------------------------------------------ |
| 1     | Infrastructure live, schema + migrations done                      |
| 2     | Auth complete + tested, all stubs in place, OpenAPI spec published |
| 3     | Worker profile CRUD + KYC initiation working                       |
| 4     | Jobs module (post, browse) + Customer profile                      |
| 5     | Bids module + Matching service (job feed)                          |
| 6     | Job acceptance → payment initiation → chat room creation           |
| 7     | Reviews module complete with blind system                          |
| 8     | Notifications module complete (FCM + SMS, all templates EN + TE)   |
| 9     | Admin API complete (KYC queue, disputes, worker suspension)        |
| 10    | Earnings API + query performance audit                             |
| 11    | Full stack integration support                                     |
| 12-13 | Admin panel (Next.js) — all 5 screens working                      |
| 14    | Performance hardening + security review                            |
| 15-16 | QA support + soft launch                                           |

---

_PE1 Briefing — KaamWala MVP — v1.0 — June 2026_
_Primary contacts: CTO (architecture questions), PE2 (payment interface questions), PE3 (API contract questions)_
