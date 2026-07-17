# KaamWala — MVP Technical Architecture

## Document 1 of 2

**Role:** CTO · Principal Architect · Staff Engineer · Founder
**Constraint:** Pre-seed / Bootstrapped — every rupee matters
**Team:** 2 engineers (you + 1 hire), both JS/TS + Go capable
**Version:** 1.0 — June 2026

---

> **CTO's opening note before any architecture decision:**
>
> The temptation at a pre-seed startup is to build the architecture you _wish_ you had, not the one you _need_. I've seen founders spend 3 months setting up Kubernetes, Kafka, and microservices before writing a single line of business logic. They run out of money before the product finds users. The enemy of an MVP is sophistication.
>
> Our goal: ship a production-ready system in 10 weeks that can handle 10,000 users and 5,000 jobs/month. Not 1 million. Not 50 million. 10,000 users. Everything else is a distraction.
>
> This document is written as if we're spending our own money. Because we are.

---

## Table of Contents

1. Architecture Philosophy & Hard Constraints
2. System Overview
3. High-Level Design (HLD)
4. Low-Level Design (LLD)
5. Database Design
6. API Design
7. Authentication & Authorization
8. Worker Onboarding Flow
9. Customer Booking Flow
10. Matching Logic
11. Real-Time Chat
12. Notifications
13. Payments & Escrow
14. Reviews & Ratings
15. Admin Portal
16. Monitoring & Logging
17. Security
18. CI/CD Pipeline
19. Deployment Strategy
20. Infrastructure Cost Breakdown
21. Team Structure & Responsibilities
22. Development Roadmap (Week-by-Week)

---

## 1. Architecture Philosophy & Hard Constraints

### The Three Laws of MVP Architecture

**Law 1: Boring technology wins.**
React Native + Node.js/TypeScript + PostgreSQL is boring. That is the point. There are 10 million Stack Overflow answers, 500 tutorials, and a large India-based talent pool. We do not introduce technology we cannot debug at 2am when something breaks.

**Law 2: Monolith first, split never (until forced).**
We build one deployable unit. One codebase. One database. This is not a compromise — this is the correct engineering decision at our scale. A well-structured monolith is faster to build, easier to reason about, cheaper to operate, and trivially convertible to services later. Anyone who tells you to start with microservices at pre-seed has never had to debug a distributed system with two engineers.

**Law 3: Managed services over self-hosted.**
We do not run our own Redis cluster, our own Postgres primary-replica setup, or our own notification infrastructure. AWS manages it. We pay the premium. The premium is cheap compared to engineering hours.

### Hard Constraints

| Constraint                    | Value                              |
| ----------------------------- | ---------------------------------- |
| Monthly infrastructure budget | ≤ ₹40,000 (~$480)                  |
| Engineering team              | 2 people max                       |
| Target launch timeline        | 10 weeks                           |
| Initial scale target          | 500 workers, 5,000 jobs/month      |
| Maximum acceptable downtime   | < 4 hours/month                    |
| Mobile OS support             | Android (primary), iOS (secondary) |
| Minimum supported Android     | Android 10 (API 29)                |
| Network assumption            | 4G, intermittent — design for it   |

---

## 2. System Overview

KaamWala at MVP is a **single-region, monolithic backend** served over REST APIs, consumed by two React Native mobile apps (customer + worker) and one React web app (admin). There is no AI, no event streaming, no microservices, no distributed cache — just clean, well-structured code running on predictable infrastructure.

```
┌─────────────────────────────────────────────────────────────────┐
│                         INTERNET                                 │
└────────┬──────────────────────────────────┬────────────────────┘
         │                                  │
┌────────▼────────┐              ┌──────────▼──────────┐
│  Customer App   │              │    Worker App        │
│  React Native   │              │    React Native      │
│  (iOS/Android)  │              │    (iOS/Android)     │
└────────┬────────┘              └──────────┬──────────┘
         │                                  │
         │          ┌───────────────┐        │
         └──────────►  AWS ALB      ◄────────┘
                    │  (HTTPS/443)  │
                    └───────┬───────┘
                            │
                    ┌───────▼───────────────────────────┐
                    │         NestJS Monolith            │
                    │   (Single EC2 t3.medium instance)  │
                    │                                    │
                    │  ┌──────────────────────────────┐  │
                    │  │         Modules               │  │
                    │  │  Auth | Jobs | Workers        │  │
                    │  │  Bids | Payments | Reviews    │  │
                    │  │  Chat | Notifications | Admin │  │
                    │  └──────────────────────────────┘  │
                    └──┬──────────┬──────────┬───────────┘
                       │          │          │
              ┌────────▼──┐  ┌────▼────┐  ┌─▼──────────┐
              │ RDS        │  │ElastiC- │  │  S3 Bucket  │
              │ PostgreSQL │  │ache     │  │  (Photos,   │
              │ db.t3.med  │  │ Redis   │  │  Portfolios)│
              └────────────┘  └─────────┘  └────────────┘
                       │
              ┌────────▼─────────────────────────────────┐
              │              External Services            │
              │  Razorpay | HyperVerge KYC | FCM | SMS91 │
              └──────────────────────────────────────────┘
```

**Why no separate WebSocket server?** At MVP scale, Socket.IO can run within the same NestJS process. We do not need a separate real-time server until we have thousands of concurrent connections. The monolith handles it fine for 500 concurrent users.

**Why no separate worker for background jobs?** BullMQ runs in the same process with Redis as the queue backend. It handles our background jobs (payouts, notification dispatch, KYC callbacks) without a second deployment target.

**Why no CDN at launch?** S3 has a public URL. CloudFront adds latency for the first request (edge cold start) and costs money. At MVP, S3 direct is fine. We add CloudFront in Month 3 when portfolio photo load time becomes a complaint.

---

## 3. High-Level Design (HLD)

### Component Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                                   │
│  ┌─────────────────┐   ┌─────────────────┐   ┌───────────────────┐  │
│  │  Customer App   │   │   Worker App    │   │   Admin Panel     │  │
│  │  React Native   │   │  React Native   │   │   React (Web)     │  │
│  │  Expo           │   │  Expo           │   │   Next.js         │  │
│  └────────┬────────┘   └────────┬────────┘   └─────────┬─────────┘  │
└───────────┼─────────────────────┼─────────────────────┼─────────────┘
            │  HTTPS + WSS        │                      │ HTTPS
            └────────────────┬────┘                      │
                             │                            │
┌────────────────────────────▼───────────────────────────▼─────────────┐
│                        API GATEWAY LAYER                               │
│                  AWS Application Load Balancer                         │
│                  (SSL Termination, Rate Limiting)                      │
└────────────────────────────────────────────────────────────────────────┘
                                     │
┌────────────────────────────────────▼───────────────────────────────────┐
│                     APPLICATION LAYER (NestJS Monolith)                 │
│                                                                         │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                    NestJS Module Structure                        │  │
│  │                                                                   │  │
│  │  AuthModule        UsersModule         JobsModule                 │  │
│  │  ├── OTP login     ├── Customer CRUD   ├── Job CRUD               │  │
│  │  ├── JWT issue     ├── Worker CRUD     ├── Bid management         │  │
│  │  └── Guards        └── Profile mgmt   └── Status machine          │  │
│  │                                                                   │  │
│  │  PaymentsModule    ChatModule          NotificationsModule        │  │
│  │  ├── Razorpay      ├── Socket.IO       ├── FCM push               │  │
│  │  ├── Escrow logic  ├── Message store   ├── SMS via MSG91           │  │
│  │  └── Payouts       └── Job-scoped      └── Template engine        │  │
│  │                                                                   │  │
│  │  ReviewsModule     KYCModule           AdminModule                │  │
│  │  ├── Submit review ├── HyperVerge SDK  ├── Dashboard              │  │
│  │  ├── Blind system  ├── Webhook handler └── Ops tools              │  │
│  │  └── Rating calc   └── Manual review                              │  │
│  │                                                                   │  │
│  │  BullMQ Queues (in-process)                                       │  │
│  │  ├── notification.queue   (fire FCM/SMS after job events)         │  │
│  │  ├── payout.queue         (weekly payout batch)                   │  │
│  │  ├── kyc-callback.queue   (process async KYC results)             │  │
│  │  └── photo-resize.queue   (resize portfolio photos after upload)  │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                    │              │               │
         ┌──────────▼──┐   ┌──────▼──────┐  ┌────▼──────────┐
         │ PostgreSQL  │   │   Redis      │  │   AWS S3       │
         │ (RDS)       │   │ (ElastiCache)│  │  (ap-south-1)  │
         │ Primary DB  │   │ Sessions,    │  │  Photos, docs  │
         │             │   │ Cache, Queue │  │                │
         └─────────────┘   └─────────────┘  └───────────────┘
```

### Technology Decisions — with full justification

#### Backend: NestJS (TypeScript)

**Chosen because:**

- You already know TypeScript — zero learning curve
- NestJS's opinionated structure (modules, controllers, providers, guards) prevents the spaghetti that kills startup codebases at person 2 or 3
- Built-in dependency injection makes unit testing straightforward without extra setup
- Excellent ecosystem: Passport.js for auth, TypeORM for DB, BullMQ for queues, Socket.IO — all first-class NestJS integrations
- Strong Indian engineering community — easier to hire for

**Alternatives considered:**

- **Express.js** — Rejected. Too unopinionated. Two engineers will make inconsistent decisions and produce unmaintainable code within 2 months.
- **Fastify** — Rejected. Marginally faster, but smaller ecosystem, fewer NestJS-equivalent patterns, and you don't need the performance at MVP scale.
- **Go (Gin/Fiber)** — You know Go, and I considered it seriously. Rejected because: React Native + NestJS + TypeORM means one language across the stack. Sharing types between backend and mobile is a genuine productivity advantage. Go is better for performance-critical services later. Use it for the matching engine in Phase 2.
- **Hono on Cloudflare Workers** — Rejected. Edge computing introduces latency complexity for WebSocket connections (chat), and Workers have limitations for long-running jobs (payouts). Not the right tool at this stage.

**Cost implications:** $0 additional — it's open source.

#### Database: PostgreSQL on AWS RDS

**Chosen because:**

- ACID compliance is non-negotiable for payment data and escrow state
- PostgreSQL's JSONB columns give us schema flexibility for job descriptions, KYC metadata, and notification templates without a separate document store
- Mature full-text search via `tsvector` means we don't need Elasticsearch at MVP — we save $100/month
- TypeORM (our ORM) has first-class PostgreSQL support
- RDS handles automated backups, snapshots, and minor version upgrades — no ops overhead

**Chosen instance:** `db.t3.medium` (2 vCPU, 4GB RAM) — priced at approximately $80/month, single-AZ for MVP. Upgrade to Multi-AZ ($160/month) before city 2 launch.

**Why not Multi-AZ at launch?** An additional $80/month is real money pre-seed. The risk: if the AZ fails, we have ~5 minute downtime. At 50-100 jobs/day in Hyderabad, this is acceptable. We document the decision, set a trigger (Month 4 or Series A, whichever is first) to upgrade.

**Alternatives considered:**

- **MongoDB** — Rejected. Jobs, bids, and payments have clear relational structure. A job has bids. A bid belongs to one worker and one job. A payment belongs to one job. Forcing this into documents creates denormalization problems that bite hard when you need to query "all pending jobs in Gachibowli with at least 2 bids from workers rated above 4.5." That query is trivial in SQL. It is painful in Mongo.
- **PlanetScale (MySQL-compatible)** — Rejected. No foreign key enforcement by default (their branching model doesn't support them). For financial data, this is unacceptable.
- **Supabase (managed Postgres)** — Seriously considered. Good DX, built-in auth, realtime subscriptions. Rejected because: vendor lock-in on auth and realtime at a critical MVP stage. Also, Supabase's Mumbai region latency is slightly higher than RDS Mumbai. The extra control of vanilla RDS is worth it.
- **DynamoDB** — Rejected. NoSQL for financial escrow state is a bad idea. The access pattern flexibility isn't needed at MVP.

#### Caching: Redis on ElastiCache

**Chosen because:**

- Session storage (JWT refresh tokens blacklist)
- BullMQ queue backend (job queues for background processing)
- Rate limiting (OTP send limits, API rate limits per user)
- Simple caching for frequently-read data (worker profiles, job status)

**Instance:** `cache.t3.micro` (1GB) — approximately $18/month. Sufficient for MVP.

**Important:** We do NOT cache aggressively at MVP. We cache only:

1. OTP codes (TTL: 10 minutes)
2. Rate limit counters (TTL: 1 minute windows)
3. JWT blacklist (for logout)
4. Worker profile (TTL: 5 minutes — tolerate slight staleness)

**Alternatives considered:**

- **In-memory (Map/LRU)** — Rejected. Doesn't survive process restart. BullMQ requires Redis.
- **Memcached** — Rejected. No persistence, no Pub/Sub (needed for Socket.IO horizontal scaling later), no sorted sets (needed for leaderboards/rankings later).
- **Upstash (serverless Redis)** — Interesting. Pay-per-request, no idle cost. Rejected because latency per request is higher (HTTP-based), and BullMQ needs persistent connections. Revisit for Phase 2 caching layers.

#### Mobile: React Native with Expo

**Chosen because:**

- Single codebase for iOS and Android — two engineers cannot maintain two native codebases
- You know React — zero ramp-up
- Expo's managed workflow: OTA updates (no App Store review for bug fixes), EAS Build for CI, pre-built native modules for camera, location, push
- Expo's `expo-notifications` handles FCM (Android) and APNs (iOS) in one API

**Why not Expo Go / bare workflow?** Bare workflow gives more control. We start managed, eject if we hit a native module limitation. We likely won't — our native requirements are: camera (portfolio photos), location (GPS for matching), push notifications. All supported in managed Expo.

**Critical Expo decision:** We use **Expo SDK 52+** with the new architecture (Fabric + JSI). This is now stable and gives better performance on low-end Android devices. Non-negotiable given our target market.

**Alternatives considered:**

- **Flutter** — Rejected. Neither of us knows Dart. Learning a new language while building a startup is a luxury we can't afford.
- **Native iOS (Swift) + Native Android (Kotlin)** — Rejected. Doubles engineering cost for no user-visible benefit at MVP scale.
- **PWA / Web App** — Rejected. We need push notifications, camera access, and background location — all significantly worse in PWAs on Android compared to native apps. Indian Android users expect apps in the Play Store.

#### Admin Panel: Next.js

**Chosen because:**

- You know React
- Server-side rendering means the admin panel can hit the database-adjacent API without extra round trips
- Vercel free tier hosts it — zero cost
- We need maybe 10 screens for ops. This is not a complex product.

**Admin panel is NOT a priority for Month 1-2.** We start with direct database queries via a Postgres client (TablePlus/DBeaver). The admin panel is built in Month 3.

---

## 4. Low-Level Design (LLD)

### NestJS Module Structure

```
src/
├── main.ts                          # Bootstrap, Swagger, global pipes
├── app.module.ts                    # Root module - imports all feature modules
│
├── common/
│   ├── decorators/
│   │   ├── current-user.decorator.ts
│   │   └── roles.decorator.ts
│   ├── filters/
│   │   └── http-exception.filter.ts # Unified error format
│   ├── guards/
│   │   ├── jwt-auth.guard.ts
│   │   └── roles.guard.ts
│   ├── interceptors/
│   │   └── logging.interceptor.ts
│   ├── pipes/
│   │   └── validation.pipe.ts
│   └── utils/
│       ├── paginate.ts
│       ├── haversine.ts             # Distance calculation for matching
│       └── phone.ts                 # Indian phone number normalization
│
├── config/
│   ├── database.config.ts
│   ├── redis.config.ts
│   ├── jwt.config.ts
│   └── aws.config.ts
│
├── modules/
│   ├── auth/
│   │   ├── auth.module.ts
│   │   ├── auth.controller.ts       # POST /auth/otp/send, /auth/otp/verify
│   │   ├── auth.service.ts
│   │   ├── strategies/
│   │   │   └── jwt.strategy.ts
│   │   └── dto/
│   │       ├── send-otp.dto.ts
│   │       └── verify-otp.dto.ts
│   │
│   ├── users/
│   │   ├── users.module.ts
│   │   ├── users.service.ts
│   │   ├── entities/
│   │   │   ├── user.entity.ts
│   │   │   ├── customer.entity.ts
│   │   │   └── worker.entity.ts
│   │   └── dto/
│   │
│   ├── kyc/
│   │   ├── kyc.module.ts
│   │   ├── kyc.controller.ts
│   │   ├── kyc.service.ts           # HyperVerge integration
│   │   ├── kyc.processor.ts         # BullMQ processor for async callbacks
│   │   └── dto/
│   │
│   ├── jobs/
│   │   ├── jobs.module.ts
│   │   ├── jobs.controller.ts
│   │   ├── jobs.service.ts
│   │   ├── bids.controller.ts
│   │   ├── bids.service.ts
│   │   ├── matching.service.ts      # Core matching logic
│   │   ├── entities/
│   │   │   ├── job.entity.ts
│   │   │   └── bid.entity.ts
│   │   └── dto/
│   │
│   ├── payments/
│   │   ├── payments.module.ts
│   │   ├── payments.controller.ts   # Razorpay webhook receiver
│   │   ├── payments.service.ts      # Escrow logic
│   │   ├── payouts.processor.ts     # BullMQ weekly payout processor
│   │   ├── entities/
│   │   │   └── payment.entity.ts
│   │   └── dto/
│   │
│   ├── chat/
│   │   ├── chat.module.ts
│   │   ├── chat.gateway.ts          # Socket.IO gateway
│   │   ├── chat.service.ts
│   │   └── entities/
│   │       └── message.entity.ts
│   │
│   ├── notifications/
│   │   ├── notifications.module.ts
│   │   ├── notifications.service.ts # FCM + SMS dispatch
│   │   ├── notifications.processor.ts
│   │   └── templates/
│   │       ├── en/                  # English templates
│   │       └── te/                  # Telugu templates
│   │
│   ├── reviews/
│   │   ├── reviews.module.ts
│   │   ├── reviews.controller.ts
│   │   ├── reviews.service.ts
│   │   └── entities/
│   │       └── review.entity.ts
│   │
│   ├── media/
│   │   ├── media.module.ts
│   │   ├── media.controller.ts      # Presigned URL generation
│   │   ├── media.service.ts
│   │   └── media.processor.ts       # Photo resize via sharp
│   │
│   └── admin/
│       ├── admin.module.ts
│       ├── admin.controller.ts
│       └── admin.service.ts
│
└── database/
    ├── migrations/                  # TypeORM migrations - one per schema change
    │   ├── 001-initial-schema.ts
    │   ├── 002-add-worker-categories.ts
    │   └── ...
    └── seeds/                       # Dev/staging seed data
```

### Key Architectural Patterns

**Pattern 1: Job State Machine**

Every job transitions through a defined set of states. This is modeled as a TypeScript enum and enforced at the service layer — not at the database layer (no triggers). State transitions are the single most important correctness property in the system.

```typescript
enum JobStatus {
  POSTED = "POSTED", // Customer submitted, waiting for bids
  BIDDING = "BIDDING", // At least one bid received
  MATCHED = "MATCHED", // Customer accepted a bid, payment initiated
  IN_PROGRESS = "IN_PROGRESS", // Worker marked job started
  COMPLETED = "COMPLETED", // Customer marked job done, triggers payout
  DISPUTED = "DISPUTED", // Either party raised dispute
  CANCELLED = "CANCELLED", // Cancelled before match (no payment)
  EXPIRED = "EXPIRED", // 24 hours passed with no match
}

// Valid transitions — enforced in jobs.service.ts
const VALID_TRANSITIONS: Record<JobStatus, JobStatus[]> = {
  [JobStatus.POSTED]: [
    JobStatus.BIDDING,
    JobStatus.CANCELLED,
    JobStatus.EXPIRED,
  ],
  [JobStatus.BIDDING]: [
    JobStatus.MATCHED,
    JobStatus.CANCELLED,
    JobStatus.EXPIRED,
  ],
  [JobStatus.MATCHED]: [JobStatus.IN_PROGRESS, JobStatus.DISPUTED],
  [JobStatus.IN_PROGRESS]: [JobStatus.COMPLETED, JobStatus.DISPUTED],
  [JobStatus.COMPLETED]: [JobStatus.DISPUTED], // 24hr dispute window
  [JobStatus.DISPUTED]: [], // Terminal until ops resolves
  [JobStatus.CANCELLED]: [],
  [JobStatus.EXPIRED]: [],
};
```

**Pattern 2: Idempotency Keys for Payments**

Every payment operation gets an idempotency key. If Razorpay's webhook fires twice (it will), we must not process it twice. This is implemented as a unique constraint on `payment.razorpay_order_id` in PostgreSQL.

```typescript
// payments.service.ts
async handleWebhook(razorpayOrderId: string, event: string) {
  // This upsert is idempotent — safe to call multiple times
  return this.db.transaction(async (manager) => {
    const payment = await manager.findOneOrFail(Payment, {
      where: { razorpay_order_id: razorpayOrderId },
      lock: { mode: 'pessimistic_write' }  // Row lock prevents race condition
    });

    if (payment.status === PaymentStatus.CAPTURED) {
      return; // Already processed — idempotent return
    }
    // Process...
  });
}
```

**Pattern 3: Outbox Pattern for Notifications (Lightweight)**

We do NOT implement a full transactional outbox at MVP. Instead, we use a simpler approach: notifications are enqueued to BullMQ inside the same database transaction as the state change, with the queue backed by Redis. If the transaction fails, the queue item is not enqueued. If the process crashes after the transaction commits but before the queue processes, the notification may be missed — this is acceptable for MVP. We revisit with a proper outbox in Phase 2.

---

## 5. Database Design

### Design Principles

1. **Soft deletes everywhere** — never hard-delete users, jobs, or payments. Add `deleted_at TIMESTAMPTZ` column.
2. **UUID primary keys** — not sequential integers. Prevents enumeration attacks and simplifies future sharding.
3. **Audit columns on everything** — `created_at`, `updated_at` on every table. Use TypeORM's `@CreateDateColumn` and `@UpdateDateColumn`.
4. **No stored procedures or triggers** — all business logic in the application layer. Easier to test, debug, and reason about.
5. **Indexes on foreign keys and high-cardinality filter columns** — but not preemptively. Add indexes when a slow query is observed.

### Complete Schema

```sql
-- ============================================================
-- USERS & IDENTITY
-- ============================================================

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone           VARCHAR(15) NOT NULL UNIQUE,  -- +91XXXXXXXXXX format
    role            VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'worker', 'admin')),
    name            VARCHAR(100),
    fcm_token       TEXT,                          -- For push notifications
    language        VARCHAR(5) DEFAULT 'en',       -- 'en', 'te', 'hi'
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);

CREATE INDEX idx_users_phone ON users(phone) WHERE deleted_at IS NULL;

-- ------------------------------------------------
-- Customer-specific profile
-- ------------------------------------------------
CREATE TABLE customers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL UNIQUE REFERENCES users(id),
    city            VARCHAR(50),
    pincode         VARCHAR(10),
    -- Lat/Lng stored as floats — PostGIS not needed at MVP
    -- We use Haversine formula in application code for simple proximity
    default_lat     DECIMAL(9,6),
    default_lng     DECIMAL(9,6),
    address_text    TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------
-- Worker-specific profile
-- ------------------------------------------------
CREATE TABLE workers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL UNIQUE REFERENCES users(id),

    -- KYC
    kyc_status          VARCHAR(20) NOT NULL DEFAULT 'pending'
                        CHECK (kyc_status IN ('pending','in_review','approved','rejected')),
    aadhaar_last4       VARCHAR(4),                -- Store only last 4, never full
    kyc_provider_ref    VARCHAR(100),              -- HyperVerge request ID
    kyc_reviewed_at     TIMESTAMPTZ,
    kyc_reviewed_by     UUID REFERENCES users(id), -- Admin who reviewed

    -- Profile
    bio                 TEXT,
    years_experience    SMALLINT,
    service_radius_km   SMALLINT NOT NULL DEFAULT 10,
    home_lat            DECIMAL(9,6),
    home_lng            DECIMAL(9,6),
    city                VARCHAR(50),

    -- Availability
    available_from      TIME,                      -- Working hours start
    available_to        TIME,                      -- Working hours end
    available_days      SMALLINT[] DEFAULT '{1,2,3,4,5,6}',  -- ISO day numbers

    -- Metrics (denormalized for fast read)
    total_jobs_completed INTEGER NOT NULL DEFAULT 0,
    avg_rating           DECIMAL(3,2),
    total_reviews        INTEGER NOT NULL DEFAULT 0,
    response_rate        DECIMAL(5,2),             -- % of bids submitted within 30min

    is_available        BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------
-- Worker categories (many-to-many via join table)
-- ------------------------------------------------
CREATE TABLE categories (
    id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug    VARCHAR(50) NOT NULL UNIQUE,  -- 'plumbing', 'electrical', 'carpentry'
    name_en VARCHAR(100) NOT NULL,
    name_te VARCHAR(100),
    name_hi VARCHAR(100),
    icon    VARCHAR(50),                  -- Tabler icon name
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE worker_categories (
    worker_id   UUID NOT NULL REFERENCES workers(id),
    category_id UUID NOT NULL REFERENCES categories(id),
    hourly_rate DECIMAL(10,2),           -- Worker's rate for this category
    fixed_rates JSONB,                   -- {service_name: price} for common jobs
    PRIMARY KEY (worker_id, category_id)
);

-- ------------------------------------------------
-- Worker portfolio photos
-- ------------------------------------------------
CREATE TABLE worker_portfolio_photos (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id   UUID NOT NULL REFERENCES workers(id),
    s3_key      VARCHAR(500) NOT NULL,
    thumbnail_key VARCHAR(500),
    caption     TEXT,
    category_id UUID REFERENCES categories(id),
    sort_order  SMALLINT NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_portfolio_worker ON worker_portfolio_photos(worker_id);

-- ================================================
-- JOBS & BIDS
-- ================================================

CREATE TABLE jobs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id     UUID NOT NULL REFERENCES customers(id),
    category_id     UUID NOT NULL REFERENCES categories(id),

    -- Job details
    title           VARCHAR(200),
    description     TEXT NOT NULL,
    photo_keys      TEXT[],               -- S3 keys of uploaded job photos
    budget_min      DECIMAL(10,2),
    budget_max      DECIMAL(10,2),
    urgency         VARCHAR(20) NOT NULL DEFAULT 'flexible'
                    CHECK (urgency IN ('asap', 'today', 'this_week', 'flexible')),

    -- Location
    address_text    TEXT NOT NULL,
    locality        VARCHAR(100),
    pincode         VARCHAR(10),
    lat             DECIMAL(9,6) NOT NULL,
    lng             DECIMAL(9,6) NOT NULL,

    -- Scheduling
    preferred_date  DATE,
    preferred_time  VARCHAR(20),           -- 'morning', 'afternoon', 'evening'

    -- State
    status          VARCHAR(20) NOT NULL DEFAULT 'posted'
                    CHECK (status IN ('posted','bidding','matched','in_progress',
                                       'completed','disputed','cancelled','expired')),
    accepted_bid_id UUID,                 -- FK set after customer accepts
    expires_at      TIMESTAMPTZ NOT NULL, -- auto-set to NOW() + 24h on insert

    -- Timestamps
    matched_at      TIMESTAMPTZ,
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at      TIMESTAMPTZ
);

-- Critical indexes for matching query
CREATE INDEX idx_jobs_status_category ON jobs(status, category_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_jobs_pincode ON jobs(pincode) WHERE deleted_at IS NULL;
CREATE INDEX idx_jobs_customer ON jobs(customer_id);
CREATE INDEX idx_jobs_expires ON jobs(expires_at) WHERE status IN ('posted', 'bidding');

-- ------------------------------------------------
-- Bids
-- ------------------------------------------------
CREATE TABLE bids (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id      UUID NOT NULL REFERENCES jobs(id),
    worker_id   UUID NOT NULL REFERENCES workers(id),

    amount      DECIMAL(10,2) NOT NULL,
    note        TEXT,                    -- Worker's pitch to customer (max 200 chars)
    status      VARCHAR(20) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','accepted','rejected','withdrawn')),
    eta_minutes SMALLINT,               -- Worker's estimated arrival time

    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (job_id, worker_id)           -- One bid per worker per job
);

CREATE INDEX idx_bids_job ON bids(job_id);
CREATE INDEX idx_bids_worker ON bids(worker_id);

-- ================================================
-- PAYMENTS & ESCROW
-- ================================================

CREATE TABLE payments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id              UUID NOT NULL UNIQUE REFERENCES jobs(id),
    customer_id         UUID NOT NULL REFERENCES customers(id),
    worker_id           UUID NOT NULL REFERENCES workers(id),

    -- Amounts
    gross_amount        DECIMAL(10,2) NOT NULL,  -- Full job amount
    platform_commission DECIMAL(10,2) NOT NULL,  -- 15% of gross
    worker_payout       DECIMAL(10,2) NOT NULL,  -- gross - commission
    gst_on_commission   DECIMAL(10,2) NOT NULL,  -- 18% GST on commission
    razorpay_fee        DECIMAL(10,2),           -- Deducted from platform commission

    -- Razorpay references
    razorpay_order_id   VARCHAR(100) UNIQUE,
    razorpay_payment_id VARCHAR(100),
    razorpay_transfer_id VARCHAR(100),           -- For Route (worker payout)

    status              VARCHAR(30) NOT NULL DEFAULT 'pending'
                        CHECK (status IN (
                            'pending',           -- Order created, awaiting payment
                            'captured',          -- Customer paid, in escrow
                            'payout_pending',    -- Job complete, payout queued
                            'paid_out',          -- Worker received money
                            'refunded',          -- Customer refunded
                            'partially_refunded',
                            'failed'
                        )),

    dispute_window_expires_at TIMESTAMPTZ,       -- 24h after completion
    payout_initiated_at TIMESTAMPTZ,
    payout_settled_at   TIMESTAMPTZ,

    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_worker ON payments(worker_id, status);
CREATE INDEX idx_payments_payout_pending ON payments(status)
    WHERE status = 'payout_pending';

-- Worker bank account / UPI details for payouts
CREATE TABLE worker_payout_accounts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id       UUID NOT NULL REFERENCES workers(id),
    account_type    VARCHAR(20) CHECK (account_type IN ('bank', 'upi')),
    -- Bank details (encrypted at app layer before storing)
    bank_account_no VARCHAR(200),        -- AES-256 encrypted
    bank_ifsc       VARCHAR(20),
    bank_name       VARCHAR(100),
    account_holder  VARCHAR(100),
    -- UPI
    upi_id          VARCHAR(100),
    is_primary      BOOLEAN NOT NULL DEFAULT TRUE,
    razorpay_fund_account_id VARCHAR(100), -- Razorpay's reference
    verified_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ================================================
-- CHAT
-- ================================================

CREATE TABLE chat_rooms (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id      UUID NOT NULL UNIQUE REFERENCES jobs(id),
    customer_id UUID NOT NULL REFERENCES customers(id),
    worker_id   UUID NOT NULL REFERENCES workers(id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE messages (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id     UUID NOT NULL REFERENCES chat_rooms(id),
    sender_id   UUID NOT NULL REFERENCES users(id),
    body        TEXT,                     -- NULL if photo message
    photo_key   VARCHAR(500),            -- S3 key if photo message
    msg_type    VARCHAR(20) NOT NULL DEFAULT 'text'
                CHECK (msg_type IN ('text', 'photo', 'system')),
    read_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Messages are append-only — no updates, no deletes
CREATE INDEX idx_messages_room ON messages(room_id, created_at DESC);

-- ================================================
-- REVIEWS
-- ================================================

CREATE TABLE reviews (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id          UUID NOT NULL REFERENCES jobs(id),
    reviewer_id     UUID NOT NULL REFERENCES users(id),
    reviewee_id     UUID NOT NULL REFERENCES users(id),
    reviewer_role   VARCHAR(10) CHECK (reviewer_role IN ('customer', 'worker')),

    rating          SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    body            TEXT,
    photo_keys      TEXT[],              -- Review photos (required from customer)

    -- Blind review: hidden until both parties submit
    is_visible      BOOLEAN NOT NULL DEFAULT FALSE,

    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (job_id, reviewer_id)         -- One review per party per job
);

CREATE INDEX idx_reviews_reviewee ON reviews(reviewee_id) WHERE is_visible = TRUE;

-- ================================================
-- NOTIFICATIONS (LOG)
-- ================================================

CREATE TABLE notification_log (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id),
    type        VARCHAR(50) NOT NULL,     -- 'bid_received', 'job_matched', etc.
    channel     VARCHAR(20) NOT NULL CHECK (channel IN ('push', 'sms', 'in_app')),
    title       TEXT,
    body        TEXT,
    data        JSONB,                    -- Deep link payload
    status      VARCHAR(20) DEFAULT 'sent',
    sent_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Retention: truncate this table after 90 days (set up a cron job)
CREATE INDEX idx_notif_user ON notification_log(user_id, sent_at DESC);

-- ================================================
-- KYC
-- ================================================

CREATE TABLE kyc_requests (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id           UUID NOT NULL REFERENCES workers(id),
    provider            VARCHAR(20) DEFAULT 'hyperverge',
    provider_request_id VARCHAR(100),
    status              VARCHAR(20) DEFAULT 'initiated',
    result              JSONB,           -- Full provider response (for audit)
    selfie_s3_key       VARCHAR(500),
    doc_s3_key          VARCHAR(500),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at        TIMESTAMPTZ
);

-- ================================================
-- DISPUTES
-- ================================================

CREATE TABLE disputes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id          UUID NOT NULL REFERENCES jobs(id),
    raised_by       UUID NOT NULL REFERENCES users(id),
    reason          VARCHAR(50) NOT NULL,
    description     TEXT,
    evidence_keys   TEXT[],              -- S3 keys of uploaded evidence
    status          VARCHAR(20) NOT NULL DEFAULT 'open'
                    CHECK (status IN ('open', 'in_review', 'resolved', 'closed')),
    resolution      VARCHAR(30),         -- 'full_refund', 'partial_refund', 'no_action'
    resolved_by     UUID REFERENCES users(id),
    resolution_note TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at     TIMESTAMPTZ
);
```

---

## 6. API Design

### Conventions

- Base URL: `https://api.kaamwala.in/v1`
- All responses: `{ data: T | null, error: ErrorShape | null, meta: PaginationMeta | null }`
- Error shape: `{ code: string, message: string, details?: Record<string, string[]> }`
- All timestamps: ISO 8601 with timezone (UTC, display in IST on client)
- Pagination: cursor-based (not offset) — `?cursor=<uuid>&limit=20`
- Auth: `Authorization: Bearer <jwt_access_token>`

### Complete Route Map

```
AUTH
  POST   /auth/otp/send             { phone: string }
  POST   /auth/otp/verify           { phone, otp, device_id, fcm_token }
  POST   /auth/refresh              { refresh_token }
  POST   /auth/logout               {}

WORKERS (worker-authenticated)
  POST   /workers/profile           Create/update profile
  GET    /workers/me                Get own profile + analytics
  PATCH  /workers/availability      { is_available, available_from, available_to }
  GET    /workers/jobs              Get job feed (open jobs near me)
  GET    /workers/bids              My bids (paginated)
  GET    /workers/jobs/:id          Job detail
  POST   /workers/jobs/:id/bids     Submit a bid { amount, note, eta_minutes }
  DELETE /workers/bids/:id          Withdraw bid
  PATCH  /workers/jobs/:id/start    Mark job started (triggers in_progress)
  GET    /workers/earnings          Earnings summary + breakdown
  GET    /workers/payout-account    Get payout account
  POST   /workers/payout-account    Add bank/UPI account

KYC
  POST   /kyc/initiate              Start KYC session (returns SDK token)
  GET    /kyc/status                Check KYC status
  POST   /kyc/webhook               HyperVerge callback (internal route)

PORTFOLIO
  POST   /portfolio/presigned-url   Get S3 presigned URL for upload
  POST   /portfolio/photos          Register uploaded photo metadata
  DELETE /portfolio/photos/:id      Remove photo
  PATCH  /portfolio/photos/sort     Reorder photos

CUSTOMERS (customer-authenticated)
  POST   /customers/profile         Create/update profile
  GET    /customers/me              Own profile

JOBS (customer-authenticated)
  POST   /jobs                      Post a job
  GET    /jobs                      My jobs (paginated)
  GET    /jobs/:id                  Job detail with bids
  DELETE /jobs/:id                  Cancel job (only if status = POSTED/BIDDING)
  POST   /jobs/:id/bids/:bid_id/accept  Accept a bid (triggers payment creation)
  POST   /jobs/:id/complete         Mark job complete (triggers payout)
  POST   /jobs/:id/dispute          Raise dispute

BROWSE (both roles)
  GET    /workers                   Browse workers { category, pincode, min_rating, max_rate }
  GET    /workers/:id               Public worker profile

CHAT
  WS     /chat                      Socket.IO namespace
  GET    /chat/rooms/:job_id        Get chat history (paginated)

REVIEWS
  POST   /reviews                   Submit review { job_id, rating, body, photo_keys[] }
  GET    /workers/:id/reviews       Worker's public reviews (paginated)

PAYMENTS
  POST   /payments/webhook          Razorpay webhook (HMAC verified)

NOTIFICATIONS
  PATCH  /notifications/token       Update FCM token

ADMIN (admin role only)
  GET    /admin/kyc/queue           Pending KYC reviews
  POST   /admin/kyc/:worker_id/approve
  POST   /admin/kyc/:worker_id/reject  { reason }
  GET    /admin/jobs/stuck          Jobs with no bid after 2 hours
  GET    /admin/disputes            Open disputes
  POST   /admin/disputes/:id/resolve  { resolution, note }
  GET    /admin/workers/:id/360     Full worker view
  POST   /admin/workers/:id/suspend { reason, duration_days }
  GET    /admin/analytics/daily     Daily job, revenue, match metrics
```

### Request/Response Examples

**POST /jobs**

```json
// Request
{
  "category_id": "uuid",
  "description": "Kitchen tap is leaking at the base, water dripping continuously",
  "photo_keys": ["jobs/tmp/abc123.jpg"],
  "urgency": "today",
  "address_text": "Flat 304, Vasavi Apartments, Kondapur",
  "locality": "Kondapur",
  "pincode": "500084",
  "lat": 17.4611,
  "lng": 78.3742,
  "budget_min": 500,
  "budget_max": 1000
}

// Response
{
  "data": {
    "id": "uuid",
    "status": "posted",
    "expires_at": "2026-06-03T14:22:00Z",
    "category": { "slug": "plumbing", "name_en": "Plumbing" }
  },
  "error": null,
  "meta": null
}
```

**GET /workers/jobs (Worker Job Feed)**

```json
// Response
{
  "data": [
    {
      "id": "uuid",
      "category": { "slug": "plumbing", "name_en": "Plumbing" },
      "description": "Kitchen tap is leaking...",
      "locality": "Kondapur",
      "distance_km": 1.4, // Computed via Haversine in service layer
      "urgency": "today",
      "budget_min": 500,
      "budget_max": 1000,
      "bid_count": 2, // How many bids already submitted
      "has_my_bid": false,
      "posted_at": "2026-06-03T12:22:00Z"
      // NOTE: Customer name, full address NOT returned here
      // Only revealed after bid is accepted
    }
  ],
  "error": null,
  "meta": { "cursor": "uuid", "has_more": true }
}
```

---

## 7. Authentication & Authorization

### OTP Flow

We use OTP-based authentication exclusively. No passwords. This is the correct choice for India — mobile-first, no password fatigue, works for low-digital-literacy workers.

```
Client                    Server                   MSG91/Twilio
  │                          │                         │
  ├──POST /auth/otp/send────►│                         │
  │  { phone: "+919876543210" }                         │
  │                          ├──generate 6-digit OTP   │
  │                          ├──store in Redis──────────┤
  │                          │  key: otp:{phone}        │
  │                          │  value: {otp, attempts:0}│
  │                          │  TTL: 10 minutes         │
  │                          ├──send SMS──────────────►│
  │◄─200 OK──────────────────┤                         │
  │  { expires_in: 600 }     │                         │
  │                          │                         │
  ├──POST /auth/otp/verify──►│                         │
  │  { phone, otp: "482910" }│                         │
  │                          ├──get from Redis          │
  │                          ├──compare OTP             │
  │                          ├──check attempts (max 5)  │
  │                          ├──delete from Redis       │
  │                          ├──find or create user     │
  │                          ├──generate JWT pair       │
  │◄─200 OK──────────────────┤                         │
  │  { access_token,         │                         │
  │    refresh_token,        │                         │
  │    user }                │                         │
```

### JWT Strategy

```typescript
// Two tokens: short-lived access + long-lived refresh
// Access token: 15 minutes — short to limit damage if stolen
// Refresh token: 30 days — stored in Redis for revocation capability

interface JWTPayload {
  sub: string; // user.id (UUID)
  role: "customer" | "worker" | "admin";
  phone: string;
  iat: number;
  exp: number;
}

// Refresh token stored in Redis:
// key: refresh:{user_id}:{token_id}
// value: { token_hash, device_id, created_at }
// TTL: 30 days
// This allows us to invalidate all sessions for a user (e.g., account compromise)
```

### Authorization Guards

```typescript
// Three guard levels:
// 1. JwtAuthGuard — any authenticated user
// 2. RolesGuard — specific role check
// 3. ResourceOwnerGuard — must own the resource

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('worker')
@Patch('/workers/jobs/:id/start')
async markJobStarted(@Param('id') jobId: string, @CurrentUser() user: User) {
  // Additional check: is this worker the accepted worker for this job?
  await this.jobsService.assertWorkerOwnsJob(jobId, user.worker.id);
  return this.jobsService.markStarted(jobId);
}
```

### Rate Limiting

```typescript
// OTP: 3 sends per phone per hour, 10 per day
// API: 100 requests per minute per user (authenticated)
// API: 20 requests per minute per IP (unauthenticated)
// Job posting: 5 per customer per hour (prevents spam)
// Bid submission: 20 per worker per hour

// Implemented via NestJS ThrottlerModule + Redis store
// Configured in main.ts with custom exception filter
```

---

## 8. Worker Onboarding Flow

This is the most complex user flow in the MVP. It is a multi-step form that can be abandoned and resumed. State is persisted server-side (in the `workers` table) so a worker can continue on a different device.

```
Step 1: Phone Verification (Auth)
  ├── Worker downloads app
  ├── Enters phone → OTP sent
  ├── Verifies OTP → JWT issued
  └── Account created with role='worker'

Step 2: Basic Profile
  ├── Name (required)
  ├── City (dropdown: Hyderabad / Bangalore / Delhi)
  ├── Years of experience
  └── Short bio (optional)
  [Auto-saved after each field — no "submit" button — resilient to crashes]

Step 3: Category Selection
  ├── Show grid of categories (max 3 for MVP)
  ├── For each selected category: set hourly rate
  └── Service area: pincode or auto-detect GPS + radius slider

Step 4: KYC — Aadhaar Verification
  ├── Explanation screen ("We verify ID to build trust with customers")
  ├── Initiate: POST /kyc/initiate → get HyperVerge SDK token
  ├── HyperVerge SDK: document capture (Aadhaar front/back via camera)
  ├── Liveness check: selfie capture
  ├── SDK submits to HyperVerge → webhook → our server updates kyc_status
  └── Result screen: "Under review" (manual ops review for first 500)

Step 5: Portfolio Upload
  ├── Explain why (builds trust, more bids won)
  ├── Camera/gallery picker (Expo ImagePicker)
  ├── Upload: POST /portfolio/presigned-url → put directly to S3
  ├── Resize job queued (BullMQ → sharp) → thumbnail generated
  └── "Add caption" optional per photo

Step 6: Rate Card + Availability
  ├── Hourly rate (if not set in Step 3)
  ├── Common job prices (e.g., "Tap repair: ₹400", "Pipe leak: ₹600")
  ├── Working hours: from/to time picker
  └── Working days: toggles for each day

Step 7: Bank/UPI Account
  ├── UPI ID (most workers prefer this)
  │   └── Verify via ₹1 penny drop (Razorpay Route)
  └── Bank account (alternative)

RESULT: Worker profile complete — status changes as KYC is reviewed
  ├── While KYC pending: "Profile under review, you'll be notified"
  └── KYC approved: "You're live! Start accepting jobs"
```

**Key implementation detail — KYC webhook handling:**

```typescript
// kyc.controller.ts
@Post('webhook')
async hypervergeCallback(@Body() body: HyperVergeWebhookDto, @Headers() headers) {
  // Verify HMAC signature from HyperVerge
  const isValid = this.kycService.verifyWebhookSignature(
    headers['x-hyperverge-signature'],
    JSON.stringify(body)
  );
  if (!isValid) throw new UnauthorizedException();

  // Enqueue to BullMQ — don't block the webhook response
  await this.kycQueue.add('process-callback', body, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 }
  });

  return { received: true };
}
```

---

## 9. Customer Booking Flow

```
Customer Journey                     Server                    Razorpay
     │                                  │                          │
     ├──Browse workers/Post job─────────►│                         │
     │  (GET /workers or POST /jobs)    │                          │
     │                                  ├──Create job record       │
     │                                  ├──Push notification to    │
     │                                  │  nearby workers          │
     │◄──Job posted (id)────────────────┤                          │
     │                                  │                          │
     ├──[Workers submit bids]──────────►│                          │
     │                                  ├──Update job.status=BIDDING│
     │◄──Push: "Ramesh bid ₹850"────────┤                          │
     │                                  │                          │
     ├──GET /jobs/:id (view bids)───────►│                         │
     │◄──Job with bids[] (without       │                          │
     │   other workers' prices shown)   │                          │
     │                                  │                          │
     ├──POST /jobs/:id/bids/:id/accept──►│                         │
     │                                  ├──Validate job is BIDDING │
     │                                  ├──Validate bid is pending │
     │                                  ├──Create Razorpay order───►│
     │                                  │◄──{ order_id, amount }───┤
     │◄──{ razorpay_order_id,           │                          │
     │    razorpay_key_id,              │                          │
     │    amount }──────────────────────┤                          │
     │                                  │                          │
     ├──[Razorpay checkout in app]──────►│                         ►│
     │  expo-razorpay SDK opens         │                          │
     │  payment sheet                   │                          │
     │                                  │◄──Webhook: payment.captured
     │                                  ├──Update payment.status=captured
     │                                  ├──Update job.status=MATCHED
     │                                  ├──Reject other bids       │
     │                                  ├──Create chat room        │
     │                                  ├──Notify worker: accepted │
     │◄──Push: "Payment confirmed"──────┤                          │
     │                                  │                          │
     ├──[Job happens]                   │                          │
     │                                  │                          │
     ├──POST /jobs/:id/complete─────────►│                         │
     │                                  ├──Update job=COMPLETED    │
     │                                  ├──Set dispute_window=+24h │
     │                                  ├──Enqueue payout (T+3)   │
     │◄──200 OK─────────────────────────┤                          │
     │  "Leave a review"                │                          │
```

**Important escrow detail:** Payment is captured (charged to customer) at bid acceptance, not at job completion. The worker only receives the money after job completion + 24-hour dispute window. This is the critical trust mechanism. If a worker doesn't show up, the customer raises a dispute and is refunded.

---

## 10. Matching Logic

At MVP, matching is **not AI** — it is a simple, deterministic geospatial query. This is the correct decision. We do not know enough about our data yet to train a meaningful model.

### The MVP Matching Algorithm

When a worker opens the job feed, we compute their personalized feed:

```typescript
// matching.service.ts
async getJobFeedForWorker(worker: Worker): Promise<Job[]> {
  const MAX_DISTANCE_KM = worker.service_radius_km ?? 10;

  // Step 1: Fetch open jobs in the worker's categories within bounding box
  // We use a bounding box first (fast index scan) then filter by Haversine (precise)
  const latDelta = MAX_DISTANCE_KM / 111;  // 1 degree lat ≈ 111km
  const lngDelta = MAX_DISTANCE_KM / (111 * Math.cos(worker.home_lat * Math.PI / 180));

  const jobs = await this.jobRepo
    .createQueryBuilder('j')
    .innerJoin('j.category', 'c')
    .where('j.status IN (:...statuses)', { statuses: ['posted', 'bidding'] })
    .andWhere('j.deleted_at IS NULL')
    .andWhere('j.expires_at > NOW()')
    .andWhere('c.id IN (:...categories)',
      { categories: worker.categories.map(c => c.category_id) })
    // Bounding box pre-filter (uses index)
    .andWhere('j.lat BETWEEN :minLat AND :maxLat',
      { minLat: worker.home_lat - latDelta, maxLat: worker.home_lat + latDelta })
    .andWhere('j.lng BETWEEN :minLng AND :maxLng',
      { minLng: worker.home_lng - lngDelta, maxLng: worker.home_lng + lngDelta })
    // Exclude jobs the worker already bid on
    .andWhere(qb => {
      const sub = qb.subQuery()
        .select('b.job_id').from(Bid, 'b')
        .where('b.worker_id = :wid', { wid: worker.id })
        .getQuery();
      return `j.id NOT IN ${sub}`;
    })
    .orderBy('j.created_at', 'DESC')
    .take(50)
    .getMany();

  // Step 2: Haversine filter (precise distance) + compute distance for each
  return jobs
    .map(job => ({
      ...job,
      distance_km: haversine(worker.home_lat, worker.home_lng, job.lat, job.lng)
    }))
    .filter(job => job.distance_km <= MAX_DISTANCE_KM)
    .sort((a, b) => {
      // Sorting priority:
      // 1. ASAP jobs first
      // 2. Then by (distance / urgency score)
      const urgencyScore = { asap: 3, today: 2, this_week: 1, flexible: 0 };
      const aScore = urgencyScore[a.urgency] * 10 - a.distance_km;
      const bScore = urgencyScore[b.urgency] * 10 - b.distance_km;
      return bScore - aScore;
    });
}
```

**Haversine implementation (no PostGIS needed at MVP):**

```typescript
// utils/haversine.ts
export function haversine(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
```

**Why not PostGIS?** PostGIS is a powerful PostgreSQL extension for geospatial queries. It is absolutely the right tool for Phase 2. At MVP — 500 workers, 5,000 jobs/month — the bounding box + Haversine approach handles our queries in <10ms. PostGIS adds migration complexity and operational overhead we don't need yet. We add it in Phase 2 with a clear migration path (add `location GEOGRAPHY(POINT)` column, populate from lat/lng, add spatial index).

---

## 11. Real-Time Chat

Chat is implemented via Socket.IO within the NestJS monolith. A chat room exists only between the customer and the accepted worker for a specific job. There is no general inbox.

```typescript
// chat.gateway.ts
@WebSocketGateway({
  namespace: "chat",
  cors: { origin: process.env.ALLOWED_ORIGINS },
  transports: ["websocket", "polling"], // Fallback for poor 4G
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  async handleConnection(socket: Socket) {
    // Authenticate via JWT in handshake query
    const token = socket.handshake.query.token as string;
    const user = await this.authService.verifyAccessToken(token);
    if (!user) {
      socket.disconnect();
      return;
    }

    socket.data.user = user;

    // Join all rooms the user has access to
    const rooms = await this.chatService.getUserRooms(user.id);
    rooms.forEach((room) => socket.join(`room:${room.id}`));
  }

  @SubscribeMessage("send_message")
  async handleMessage(
    @ConnectedSocket() socket: Socket,
    @MessageBody() dto: SendMessageDto,
  ) {
    const user = socket.data.user;

    // Verify user belongs to this room
    const room = await this.chatService.getRoomWithAuth(dto.room_id, user.id);
    if (!room) throw new WsException("Unauthorized");

    // Persist message
    const message = await this.chatService.saveMessage({
      room_id: dto.room_id,
      sender_id: user.id,
      body: dto.body,
      msg_type: "text",
    });

    // Emit to all room participants (including sender for confirmation)
    this.server.to(`room:${room.id}`).emit("message", {
      id: message.id,
      sender_id: message.sender_id,
      body: message.body,
      created_at: message.created_at,
    });

    // If recipient is offline, send push notification
    await this.notificationsQueue.add("chat-message", {
      recipient_id: room.other_user_id(user.id),
      sender_name: user.name,
      message_preview: dto.body.substring(0, 50),
    });
  }
}
```

**Offline message delivery:** If a user is offline when a message is sent, Socket.IO cannot deliver it. We handle this with push notifications (FCM). When a user reconnects, they call `GET /chat/rooms/:job_id?after=<last_message_id>` to fetch any messages they missed.

**Scaling consideration:** At MVP, we have one server. Socket.IO works perfectly. In Phase 2 when we add a second server, we add `@socket.io/redis-adapter` (backed by our ElastiCache Redis) — this allows Socket.IO to broadcast events across multiple server instances. This is a single line of configuration change. Zero rearchitecting.

---

## 12. Notifications

### Notification Architecture

```typescript
// notifications.service.ts
export class NotificationsService {
  async send(dto: SendNotificationDto) {
    const user = await this.usersService.findById(dto.user_id);
    const template = await this.getTemplate(dto.type, user.language);

    // Always persist to notification_log (for in-app notification center)
    await this.notifLogRepo.save({
      user_id: dto.user_id,
      type: dto.type,
      channel: "push",
      title: template.title,
      body: template.body,
      data: dto.data,
    });

    // Send push if FCM token exists
    if (user.fcm_token) {
      await this.sendFCM(user.fcm_token, template, dto.data);
    } else {
      // Fallback: SMS for critical notifications
      if (
        ["job_matched", "payment_captured", "dispute_raised"].includes(dto.type)
      ) {
        await this.sendSMS(user.phone, template.sms_body);
      }
    }
  }

  private async sendFCM(token: string, template: NotifTemplate, data: object) {
    try {
      await admin.messaging().send({
        token,
        notification: { title: template.title, body: template.body },
        data: { ...data, type: template.type },
        android: {
          priority: "high",
          notification: { channelId: "kaamwala_jobs", sound: "default" },
        },
        apns: {
          payload: { aps: { sound: "default", badge: 1 } },
        },
      });
    } catch (err) {
      if (err.code === "messaging/registration-token-not-registered") {
        // Token expired — clear it
        await this.usersService.clearFCMToken(userId);
      }
    }
  }
}
```

### Notification Templates (multilingual)

```typescript
// templates/en/templates.ts
export const templates = {
  bid_received: {
    title: (data) => `New bid from ${data.worker_name}`,
    body: (data) =>
      `${data.worker_name} bid ₹${data.amount} on your ${data.category} job`,
    sms_body: (data) =>
      `KaamWala: ${data.worker_name} bid ₹${data.amount}. View: kaamwala.in/jobs/${data.job_id}`,
    deep_link: (data) => `kaamwala://jobs/${data.job_id}`,
  },
  job_matched: {
    title: () => "Job Confirmed!",
    body: (data) =>
      `Your ${data.category} job is confirmed. ${data.worker_name} will arrive at ${data.time}`,
    sms_body: (data) =>
      `KaamWala: Job confirmed with ${data.worker_name}. Contact: ${data.worker_phone}`,
    deep_link: (data) => `kaamwala://jobs/${data.job_id}`,
  },
  // ... 12 more template types
};
```

FCM (Firebase Cloud Messaging) is free for unlimited push notification delivery across Android, iOS, and web, which makes it the clear choice. FCM is the universal push delivery rail in the Indian mobile ecosystem — the overwhelming majority of Indian Android apps either integrate FCM directly or use an engagement platform that uses FCM under the hood.

---

## 13. Payments & Escrow

This is the most business-critical part of the system. A bug here costs real money.

### Razorpay Cost Model

Razorpay charges 2% + GST per successful transaction across cards, UPI, wallets, and net banking, with no setup fee or AMC. This means for a ₹1,000 job:

- Razorpay fee: ₹20 + ₹3.6 GST = ₹23.60
- Our commission (15%): ₹150
- Net to platform: ₹150 - ₹23.60 = ₹126.40
- Worker receives: ₹850

### Razorpay Route (Worker Payouts)

We use Razorpay Route to disburse to workers. This avoids us touching worker money — Razorpay holds it and disburses on our instruction. Route has a ₹2 per transfer fee.

```typescript
// payments.service.ts

async initiateJobPayment(jobId: string, bidId: string) {
  const job = await this.jobRepo.findOneOrFail(jobId, { relations: ['bid', 'customer'] });
  const bid = await this.bidRepo.findOneOrFail(bidId);

  const gross = bid.amount;
  const commission = Math.round(gross * 0.15 * 100) / 100;  // 15%, rounded to paise
  const gstOnCommission = Math.round(commission * 0.18 * 100) / 100;
  const workerPayout = gross - commission;

  // Create Razorpay order
  const razorpayOrder = await this.razorpay.orders.create({
    amount: Math.round(gross * 100),  // Razorpay uses paise
    currency: 'INR',
    receipt: `job_${jobId}`,
    notes: { job_id: jobId, bid_id: bidId },
  });

  // Persist payment record
  await this.paymentRepo.save({
    job_id: jobId,
    customer_id: job.customer_id,
    worker_id: bid.worker_id,
    gross_amount: gross,
    platform_commission: commission,
    gst_on_commission: gstOnCommission,
    worker_payout: workerPayout,
    razorpay_order_id: razorpayOrder.id,
    status: 'pending',
  });

  return { razorpay_order_id: razorpayOrder.id, amount: gross };
}

// Called by BullMQ payout processor (T+3 from job completion)
async executeWorkerPayout(paymentId: string) {
  const payment = await this.paymentRepo.findOneOrFail(paymentId, {
    relations: ['worker', 'worker.payout_account']
  });

  if (payment.status !== 'payout_pending') {
    throw new Error(`Payment ${paymentId} not in payout_pending state`);
  }

  const transfer = await this.razorpay.transfers.create({
    account: payment.worker.payout_account.razorpay_fund_account_id,
    amount: Math.round(payment.worker_payout * 100),
    currency: 'INR',
    notes: { payment_id: paymentId, job_id: payment.job_id },
  });

  await this.paymentRepo.update(paymentId, {
    razorpay_transfer_id: transfer.id,
    status: 'paid_out',
    payout_settled_at: new Date(),
  });
}
```

### Webhook Signature Verification

```typescript
// payments.controller.ts
@Post('webhook')
async handleWebhook(
  @Body() body: Buffer,  // Raw body — signature computed on raw bytes
  @Headers('x-razorpay-signature') signature: string,
) {
  const isValid = createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(body)
    .digest('hex') === signature;

  if (!isValid) {
    throw new UnauthorizedException('Invalid webhook signature');
  }

  const event = JSON.parse(body.toString());
  await this.paymentsQueue.add('handle-event', event, {
    jobId: event.payload.payment?.entity?.order_id,  // Deduplication key
    attempts: 5,
    backoff: { type: 'exponential', delay: 10000 }
  });

  return { status: 'ok' };  // Must respond fast — Razorpay retries if slow
}
```

---

## 14. Reviews & Ratings

The blind review system is the most important trust feature in the MVP.

```typescript
// reviews.service.ts
async submitReview(dto: SubmitReviewDto, submitter: User) {
  const job = await this.jobRepo.findOneOrFail(dto.job_id, { relations: ['payment'] });

  // Validations
  if (job.status !== 'completed') throw new BadRequestException('Job not completed');
  if (new Date() > job.completed_at + 7 * 24 * 3600 * 1000) {
    throw new BadRequestException('Review window (7 days) has closed');
  }

  // Customer must upload ≥1 photo if they're the reviewer
  if (submitter.role === 'customer' && (!dto.photo_keys || dto.photo_keys.length === 0)) {
    throw new BadRequestException('Please upload at least one photo of the completed work');
  }

  const reviewee_id = submitter.role === 'customer'
    ? job.accepted_bid.worker_id
    : job.customer_id;

  await this.reviewRepo.save({
    job_id: dto.job_id,
    reviewer_id: submitter.id,
    reviewee_id,
    reviewer_role: submitter.role,
    rating: dto.rating,
    body: dto.body,
    photo_keys: dto.photo_keys,
    is_visible: false,  // Hidden until both submit
  });

  // Check if the other party has also reviewed
  const otherReview = await this.reviewRepo.findOne({
    job_id: dto.job_id,
    reviewer_id: reviewee_id,
  });

  if (otherReview) {
    // Both submitted — make both visible
    await this.reviewRepo.update(
      { job_id: dto.job_id },
      { is_visible: true }
    );

    // Update worker's denormalized rating
    await this.updateWorkerRating(job.accepted_bid.worker_id);
  }
}

private async updateWorkerRating(workerId: string) {
  // Recompute avg_rating from all visible reviews
  const { avg, count } = await this.reviewRepo
    .createQueryBuilder('r')
    .select('AVG(r.rating)', 'avg')
    .addSelect('COUNT(*)', 'count')
    .where('r.reviewee_id = :id', { id: workerId })
    .andWhere('r.is_visible = true')
    .andWhere('r.reviewer_role = :role', { role: 'customer' })
    .getRawOne();

  await this.workerRepo.update(workerId, {
    avg_rating: parseFloat(avg),
    total_reviews: parseInt(count),
  });
}
```

---

## 15. Admin Portal

At MVP, the admin portal is a Next.js app deployed to Vercel (free tier). It communicates with the same API, but uses an `admin` role JWT. The admin UI is not polished — it's functional.

### Admin Screens (Priority Order)

**Screen 1: KYC Review Queue** (needed from Day 1)

- Table of pending workers
- Click row → see selfie vs. Aadhaar photo side-by-side (from HyperVerge)
- Approve button → `POST /admin/kyc/:id/approve`
- Reject button → dialog for reason → `POST /admin/kyc/:id/reject`

**Screen 2: Live Job Monitor** (needed from Day 1)

- Table: job_id, category, locality, status, time since posted, bid_count
- Filter by city, category, status
- Rows >2 hours with no bids highlighted in red
- Click row → job detail + manual outreach button (triggers SMS to nearby workers)

**Screen 3: Dispute Queue** (needed from Week 3)

- Open disputes with job details, chat history link, photo evidence
- Resolution form: dropdown + notes
- Outcome: full refund / partial / close

**Screen 4: Worker 360** (needed from Month 2)

- All job history, all reviews, all KYC attempts, all flags

The admin portal is intentionally minimal. If a feature is needed and not built, the admin uses TablePlus directly connected to RDS via a bastion host.

---

## 16. Monitoring & Logging

### Logging Strategy

**We log with structure, not prose.**

```typescript
// logging.interceptor.ts — every HTTP request is logged
{
  "timestamp": "2026-06-03T10:22:11.432Z",
  "level": "info",
  "type": "http_request",
  "method": "POST",
  "path": "/v1/jobs",
  "user_id": "uuid",
  "role": "customer",
  "status": 201,
  "duration_ms": 43,
  "request_id": "uuid"  // X-Request-ID header — correlates logs across calls
}
```

**Structured logging via pino** (not Winston — pino is 5x faster and the JSON output is native):

```typescript
// main.ts
import { Logger } from "nestjs-pino";
app.useLogger(app.get(Logger));
```

**Log levels:**

- `error` — payment failures, KYC errors, unhandled exceptions → immediate alert
- `warn` — rate limit hits, invalid JWT attempts, OTP exhaustion
- `info` — all HTTP requests, job state transitions, payout executions
- `debug` — disabled in production (toggle per-module via env var)

**Log destination:** CloudWatch Logs (via AWS SDK — built into our EC2 IAM role). Cost: ~$0.50/GB ingestion, ~$0.03/GB storage. At MVP volume: <2GB/month = ~$1.06/month.

### Monitoring Stack

**At MVP, we use the minimum viable observability stack:**

**Sentry** — Error tracking (free tier: 5,000 errors/month)

```typescript
// main.ts
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  integrations: [new Sentry.Integrations.Http({ tracing: true })],
  tracesSampleRate: 0.1, // 10% of requests traced — sufficient at MVP
});
```

**AWS CloudWatch** — Infrastructure metrics (CPU, memory, disk, network)

- Alarms: CPU > 80% for 5 minutes → SNS email alert
- Alarms: RDS connections > 80 → email alert
- Alarms: BullMQ queue depth > 100 (backed-up jobs) → email alert
- Cost: free for basic metrics

**Uptime monitoring:** UptimeRobot (free tier) — pings `GET /health` every 5 minutes. If down, sends WhatsApp message to both founders. Yes, WhatsApp. It's more reliable than email at 3am.

**Health check endpoint:**

```typescript
// health.controller.ts
@Get('/health')
async health() {
  const dbOk = await this.db.query('SELECT 1').then(() => true).catch(() => false);
  const redisOk = await this.redis.ping().then(r => r === 'PONG').catch(() => false);
  return {
    status: dbOk && redisOk ? 'ok' : 'degraded',
    db: dbOk,
    redis: redisOk,
    uptime: process.uptime(),
    version: process.env.APP_VERSION,
  };
}
```

### What we deliberately skip at MVP:

- **Datadog** — $15/host/month minimum. Not needed. CloudWatch handles infrastructure. Sentry handles errors. Add in Month 6.
- **Distributed tracing (Jaeger/Zipkin)** — Not needed with one service. X-Request-ID correlation in logs is sufficient.
- **Custom dashboards (Grafana)** — Premature. CloudWatch dashboards cover our needs.

---

## 17. Security

### Application Security Checklist

**Input Validation:**

```typescript
// All DTOs use class-validator decorators
export class PostJobDto {
  @IsUUID() @IsNotEmpty() category_id: string;
  @IsString() @MinLength(20) @MaxLength(1000) description: string;
  @IsNumber() @Min(-90) @Max(90) lat: number;
  @IsNumber() @Min(-180) @Max(180) lng: number;
  @IsEnum(["asap", "today", "this_week", "flexible"]) urgency: string;
  @IsOptional() @IsNumber() @Min(0) @Max(50000) budget_min?: number;
}
// Global ValidationPipe with whitelist:true strips unknown fields
```

**SQL Injection:** TypeORM's parameterized queries. Never string interpolate user input into queries.

**Rate Limiting:** Already described in Auth section.

**CORS:**

```typescript
app.enableCors({
  origin: [
    "https://admin.kaamwala.in",
    "http://localhost:3000", // Dev only, gated by NODE_ENV
  ],
  methods: ["GET", "POST", "PATCH", "DELETE"],
  credentials: true,
});
```

**Helmet (HTTP security headers):**

```typescript
app.use(
  helmet({
    contentSecurityPolicy: true,
    hsts: { maxAge: 31536000, includeSubDomains: true },
  }),
);
```

**Sensitive Data Handling:**

- Aadhaar numbers: never stored. Only last 4 digits stored after KYC.
- Bank account numbers: AES-256 encrypted with key in AWS Secrets Manager.
- Payment data: never stored — tokenized by Razorpay.
- Phone numbers: stored in plaintext (needed for OTP). Masked in logs (`+91XXXXXXX210`).

**S3 Security:**

- Portfolio photos bucket: private (not public). Access via presigned URLs (15-minute expiry).
- No direct public access to any bucket.
- Bucket policy denies all non-presigned access.

**Secrets Management:** All secrets in AWS Secrets Manager. Never in environment variables committed to git. Never in .env files in production.

```typescript
// config/secrets.ts — fetched at startup, cached in memory
export async function loadSecrets() {
  const client = new SecretsManagerClient({ region: "ap-south-1" });
  const secrets = await client.send(
    new GetSecretValueCommand({
      SecretId: `kaamwala/${process.env.NODE_ENV}/app-secrets`,
    }),
  );
  return JSON.parse(secrets.SecretString);
}
```

---

## 18. CI/CD Pipeline

### Philosophy: Simple, Fast, Reliable

We use GitHub Actions. It's free for public repos and $0 for private repos up to 2,000 minutes/month. We won't exceed that.

```yaml
# .github/workflows/main.yml

name: CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      redis:
        image: redis:7-alpine
        options: --health-cmd "redis-cli ping"

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: "npm"
      - run: npm ci
      - run: npm run typeorm:migrate # Run migrations on test DB
      - run: npm run test # Unit tests
      - run: npm run test:e2e # Integration tests against real PG + Redis

  build-and-deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ secrets.AWS_DEPLOY_ROLE_ARN }}
          aws-region: ap-south-1

      - name: Build Docker image
        run: |
          docker build -t kaamwala-api:${{ github.sha }} .
          docker tag kaamwala-api:${{ github.sha }} \
            ${{ secrets.ECR_REGISTRY }}/kaamwala-api:latest

      - name: Push to ECR
        run: |
          aws ecr get-login-password | docker login \
            --username AWS --password-stdin ${{ secrets.ECR_REGISTRY }}
          docker push ${{ secrets.ECR_REGISTRY }}/kaamwala-api:latest

      - name: Deploy to EC2 (zero-downtime)
        run: |
          # SSH to EC2 and run rolling restart via docker-compose
          ssh -i ${{ secrets.EC2_KEY }} ec2-user@${{ secrets.EC2_HOST }} '
            cd /opt/kaamwala
            aws ecr get-login-password | docker login --username AWS --password-stdin $ECR_REGISTRY
            docker pull $ECR_REGISTRY/kaamwala-api:latest
            docker compose up -d --no-deps --build api
            docker compose exec api npm run typeorm:migrate:run
            # Health check before routing traffic
            sleep 10
            curl -f http://localhost:3000/health || (docker compose restart api && exit 1)
          '

      - name: Notify on failure
        if: failure()
        uses: appleboy/telegram-action@v0.1.1
        with:
          to: ${{ secrets.TELEGRAM_CHAT_ID }}
          token: ${{ secrets.TELEGRAM_BOT_TOKEN }}
          message: "🚨 Deploy FAILED for commit ${{ github.sha }}"
```

### Deployment Safety Rules

1. **No direct pushes to main.** All changes via PR, even founders.
2. **Tests must pass.** Pipeline blocks on test failure.
3. **Database migrations run automatically** after container starts — TypeORM handles this.
4. **Rollback:** `docker compose up -d` with previous image tag. Takes 30 seconds.
5. **Never deploy on Friday evening** — write this in the README.

---

## 19. Deployment Strategy

### Infrastructure as Code: Terraform

```hcl
# infrastructure/main.tf

provider "aws" {
  region = "ap-south-1"  # Mumbai
}

# VPC with public and private subnets
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "5.0.0"
  name    = "kaamwala-vpc"
  cidr    = "10.0.0.0/16"
  azs             = ["ap-south-1a", "ap-south-1b"]
  private_subnets = ["10.0.1.0/24", "10.0.2.0/24"]
  public_subnets  = ["10.0.101.0/24", "10.0.102.0/24"]
  enable_nat_gateway = true  # For EC2 in private subnet to reach internet
  single_nat_gateway = true  # Save cost at MVP — one NAT, not HA
}

# EC2 instance (monolith)
resource "aws_instance" "api" {
  ami           = "ami-0a7cf821b91bcccbc"  # Amazon Linux 2023, Mumbai
  instance_type = "t3.medium"
  subnet_id     = module.vpc.private_subnets[0]
  vpc_security_group_ids = [aws_security_group.api.id]
  iam_instance_profile   = aws_iam_instance_profile.api.name

  user_data = <<-EOF
    #!/bin/bash
    yum install -y docker
    systemctl start docker
    usermod -a -G docker ec2-user
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64" \
      -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
  EOF

  tags = { Name = "kaamwala-api" }
}

# RDS PostgreSQL
resource "aws_db_instance" "postgres" {
  identifier     = "kaamwala-db"
  engine         = "postgres"
  engine_version = "16.2"
  instance_class = "db.t3.medium"
  allocated_storage = 20
  storage_type   = "gp3"
  db_name        = "kaamwala"
  username       = "kaamwala_user"
  password       = var.db_password  # From Terraform variable, stored in Secrets Manager

  vpc_security_group_ids = [aws_security_group.rds.id]
  db_subnet_group_name   = aws_db_subnet_group.main.name

  backup_retention_period = 7
  backup_window           = "03:00-04:00"  # 3am IST = late night India
  maintenance_window      = "Mon:04:00-Mon:05:00"
  skip_final_snapshot     = false
  deletion_protection     = true  # Never accidentally destroy
  multi_az                = false  # MVP cost saving — enable before city 2
}

# ElastiCache Redis
resource "aws_elasticache_cluster" "redis" {
  cluster_id      = "kaamwala-redis"
  engine          = "redis"
  engine_version  = "7.2"
  node_type       = "cache.t3.micro"
  num_cache_nodes = 1
  subnet_group_name = aws_elasticache_subnet_group.main.name
  security_group_ids = [aws_security_group.redis.id]
}

# Application Load Balancer (public)
resource "aws_lb" "main" {
  name               = "kaamwala-alb"
  internal           = false
  load_balancer_type = "application"
  subnets            = module.vpc.public_subnets
  security_groups    = [aws_security_group.alb.id]
}

# ACM certificate for HTTPS
resource "aws_acm_certificate" "main" {
  domain_name       = "api.kaamwala.in"
  validation_method = "DNS"
}

# S3 bucket for media
resource "aws_s3_bucket" "media" {
  bucket = "kaamwala-media-prod"
}

resource "aws_s3_bucket_public_access_block" "media" {
  bucket                  = aws_s3_bucket.media.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
```

### Docker Compose (on EC2)

```yaml
# /opt/kaamwala/docker-compose.yml

version: "3.8"

services:
  api:
    image: ${ECR_REGISTRY}/kaamwala-api:latest
    restart: always
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
      PORT: 3000
      DATABASE_URL: ${DATABASE_URL} # From AWS Secrets Manager at startup
      REDIS_URL: ${REDIS_URL}
      JWT_SECRET: ${JWT_SECRET}
      AWS_REGION: ap-south-1
    volumes:
      - /opt/kaamwala/logs:/app/logs
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    logging:
      driver: awslogs
      options:
        awslogs-region: ap-south-1
        awslogs-group: /kaamwala/api
        awslogs-stream: ${HOSTNAME}
```

---

## 20. Infrastructure Cost Breakdown

All prices in USD, approximate for AWS Mumbai (ap-south-1) region, as of June 2026:

| Service                            | Instance/Config         | Monthly Cost (USD) | Monthly Cost (INR) |
| ---------------------------------- | ----------------------- | ------------------ | ------------------ |
| EC2 t3.medium (API server)         | On-demand, 1 instance   | $33                | ₹2,750             |
| RDS db.t3.medium (PostgreSQL)      | Single-AZ, 20GB gp3     | $80                | ₹6,670             |
| ElastiCache cache.t3.micro (Redis) | Single node             | $18                | ₹1,500             |
| ALB (Application Load Balancer)    | ~5,000 requests/day     | $18                | ₹1,500             |
| S3 (Media storage)                 | 100GB photos + requests | $5                 | ₹420               |
| CloudWatch (Logs + Metrics)        | MVP volume              | $3                 | ₹250               |
| NAT Gateway                        | MVP traffic             | $35                | ₹2,920             |
| ECR (Container registry)           | <1GB images             | $1                 | ₹85                |
| Data transfer out                  | 10GB/month              | $1                 | ₹85                |
| **Total AWS**                      |                         | **$194**           | **₹16,180**        |

| Third-Party Services                                              | Monthly Cost (USD) | Monthly Cost (INR) |
| ----------------------------------------------------------------- | ------------------ | ------------------ |
| HyperVerge KYC (500 workers onboarded over 3 months = ~170/month) | $20                | ₹1,670             |
| MSG91 SMS (OTPs: ~5,000/month @ ₹0.15 each)                       | $9                 | ₹750               |
| Sentry (Free tier)                                                | $0                 | ₹0                 |
| UptimeRobot (Free tier)                                           | $0                 | ₹0                 |
| GitHub Actions (Free tier)                                        | $0                 | ₹0                 |
| Vercel (Admin panel, Free tier)                                   | $0                 | ₹0                 |
| Google Maps API (5,000 calls/day free tier)                       | $0                 | ₹0                 |
| FCM (Push notifications — unlimited free)                         | $0                 | ₹0                 |
| **Total Third-Party**                                             | **$29**            | **₹2,420**         |

| **Total Monthly Infrastructure** | **$223** | **~₹18,600** |

**Cost per job at 5,000 jobs/month:** ₹18,600 / 5,000 = **₹3.72 per job** in infrastructure costs.

**Revenue per job at 15% commission on avg ₹900 job:** ₹135 in revenue.

**Infrastructure as % of revenue:** 2.75% — extremely healthy. Even at 500 jobs/month, infrastructure is ₹37 per job vs ₹135 revenue per job — still viable.

**Biggest cost surprises to watch:**

1. **NAT Gateway** ($35) is our most expensive line item after RDS. This is because our EC2 is in a private subnet and all outbound traffic (to Razorpay, HyperVerge, FCM, SMS APIs) goes through NAT. **Alternative:** Put EC2 in a public subnet with EIP — saves $35/month. Trade-off: slightly less secure (no private subnet protection). At MVP with proper security groups, this is acceptable. Revisit at Phase 2.
2. **Google Maps API** — 5,000 free requests/day = 150,000/month. We use Maps for address autocomplete in job posting. At 100 jobs/day, we use ~300 requests/day. Well within free tier.

---

## 21. Team Structure & Responsibilities

### Pre-seed Team (Months 1-6)

**You (Co-founder + CTO):**

- Backend (NestJS modules: Auth, Jobs, Payments, Chat)
- Infra/DevOps (Terraform, CI/CD, AWS)
- Admin panel (Next.js)
- Architecture decisions

**Engineer #1 (Full-Stack, primarily mobile):**

- React Native: Customer app
- React Native: Worker app (can share 60-70% of code via shared components)
- Integration with backend APIs

**Operations (Part-time, non-technical, Month 2 onwards):**

- KYC review queue (manual approvals via admin panel)
- Dispute resolution
- Worker onboarding support (phone calls)

**What you do NOT hire at pre-seed:**

- Dedicated DevOps — you handle it
- QA Engineer — founders test manually + write critical integration tests
- Data Scientist — no data yet
- Product Manager — founder IS the PM

### Development Principles

- **Code review mandatory** for all production-bound code — even solo commits
- **No PR merges on Fridays** without explicit exception
- **Feature flags via environment variables** — deploy dark features before enabling
- **Database migrations reviewed by both engineers** — one bad migration destroys data

---

## 22. Development Roadmap (Week-by-Week)

### Month 1: Foundation

| Week | Backend                                                        | Mobile                                       | Infra                                              |
| ---- | -------------------------------------------------------------- | -------------------------------------------- | -------------------------------------------------- |
| 1    | Auth module (OTP, JWT), User entities, DB migrations           | Expo project setup, Navigation, Auth screens | Terraform: VPC, EC2, RDS, Redis. GitHub Actions CI |
| 2    | Worker module (profile CRUD), Category seeding, KYC initiation | Worker onboarding flow (Steps 1-4)           | ECR setup, Docker build, first deploy              |
| 3    | Job module (CRUD, state machine), Bid module, Matching service | Job posting flow, Worker job feed, Bidding   | CloudWatch alarms, Sentry setup                    |
| 4    | Portfolio upload (S3 presigned URLs, photo resize queue)       | Portfolio upload screens, Worker Step 5-7    | Admin panel skeleton (Next.js) deployed to Vercel  |

### Month 2: Core Flows

| Week | Backend                                                         | Mobile                                       | Infra                        |
| ---- | --------------------------------------------------------------- | -------------------------------------------- | ---------------------------- |
| 5    | Payment module (Razorpay order creation, webhook), Escrow logic | Customer browse + job post flow, Bid viewing | RDS backup verification      |
| 6    | Chat (Socket.IO gateway, message persistence)                   | In-app chat, Job acceptance + payment sheet  | Load testing (k6) — baseline |
| 7    | Reviews module (blind system, photo requirement, rating recalc) | Review submission screens                    | Admin KYC queue screen       |
| 8    | Notifications (FCM, SMS templates — EN + TE), Payout processor  | Push notification handling, Deep links       | Admin job monitor screen     |

### Month 3: Polish + Soft Launch

| Week | Backend                                                           | Mobile                                                | Infra                                          |
| ---- | ----------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------- |
| 9    | Bug fixes from internal testing, Rate limiting tuning             | Bug fixes, App Store + Play Store submission prep     | CloudFront for S3 (portfolio photos), SSL cert |
| 10   | Admin dispute module, Worker payout accounts, Performance testing | Soft launch build, TestFlight / Play Internal Testing | Production smoke tests, Monitoring review      |

### Month 3, End: Soft Launch

- 5 localities in Hyderabad
- 50 pre-verified workers (onboarded before app launch)
- 200 beta customers (apartment complex partnerships)
- All critical flows tested in production with real transactions

---

_End of Document 1: MVP Architecture_
