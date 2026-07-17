# KaamWala — Master MVP Development Plan

**Version:** 1.0 | **Timeline:** 16 Weeks | **Team:** 3 Principal Engineers
**Author:** Founder / CTO
**Date:** June 2026

---

## How to Read This Document

This document is the single source of truth for the entire 16-week MVP build. It covers:

- Why the work is split the way it is
- What is a dependency vs. what can be parallelised
- The week-by-week plan for all three engineers
- Integration checkpoints and handoff protocols
- Definition of done for each phase

Each engineer also receives their own dedicated briefing document (shared separately). This master plan is for the founder/CTO to track, unblock, and coordinate.

---

## Team Structure

| Engineer             | Code Name | Primary Ownership                                     | Stack                                           |
| -------------------- | --------- | ----------------------------------------------------- | ----------------------------------------------- |
| Principal Engineer 1 | **PE1**   | Foundation (Weeks 1-2) → Backend Core (Weeks 3-14)    | NestJS, TypeScript, PostgreSQL, Terraform       |
| Principal Engineer 2 | **PE2**   | Payments, Chat, Media, Infra (Weeks 3-14)             | NestJS, TypeScript, Razorpay, Socket.IO, BullMQ |
| Principal Engineer 3 | **PE3**   | React Native — Customer App + Worker App (Weeks 3-14) | React Native, Expo, TypeScript                  |

**You (Founder/CTO):**

- Weeks 1-2: Pair with PE1 on foundation — your decisions on schema and structure last forever
- Weeks 3-14: Daily standups, unblocking, API contract arbitration, product decisions
- Weeks 15-16: Lead integration testing and soft launch

---

## The Core Dependency Problem (Why You Cannot Parallelise From Day 1)

Before work can split across three engineers, three things must exist and be stable:

```
┌──────────────────────────────────────────────────────────────┐
│  BLOCKER 1: Infrastructure must be running                    │
│  PE2 and PE3 cannot test against a real database if there    │
│  is no database. RDS, Redis, S3 must be provisioned.         │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│  BLOCKER 2: Database schema must be finalised                 │
│  PE2's payment tables reference PE1's jobs table.            │
│  If the schema changes, PE2's migrations break.              │
│  Schema must be complete before Week 3.                      │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│  BLOCKER 3: Auth must be complete and tested                  │
│  PE3 cannot build a single app screen that requires login    │
│  without a working OTP → JWT flow. PE2's payment webhook     │
│  needs the user context from Auth. Auth is the root.         │
└──────────────────────────────────────────────────────────────┘
```

These three blockers are why **PE1 works alone for the first two weeks**. PE2 and PE3 are not idle — they use Weeks 1-2 for environment setup, design work, and reading documentation. But they do not write production code that touches the shared backend until Week 3.

---

## Phase Overview

```
WEEKS 1-2 │ FOUNDATION          │ PE1 builds everything others depend on
──────────┼─────────────────────┼────────────────────────────────────────
WEEKS 3-6 │ CORE BUILD          │ All 3 engineers in parallel
WEEKS 7-10│ FEATURE BUILD       │ All 3 engineers in parallel
WEEKS11-14│ INTEGRATION BUILD   │ All 3 engineers, increasing cross-work
──────────┼─────────────────────┼────────────────────────────────────────
WEEKS15-16│ QA + SOFT LAUNCH    │ All 3 converge, end-to-end, fix + ship
```

---

## Phase 1: Foundation (Weeks 1–2)

### Owner: PE1 (with CTO pairing)

### PE2 and PE3: Preparation only

### Why PE1 Does This Alone

The foundation is not just scaffolding — it encodes architectural decisions that are expensive to reverse. Every module structure, every naming convention, every migration pattern PE1 establishes becomes the law PE2 must follow when they write the Payments module. Consistency requires a single author for the foundation.

---

### Week 1 — Infrastructure, Repo, DB Schema

#### PE1 Deliverables

**Day 1-2: Repository + Monorepo Structure**

```
kaamwala/
├── apps/
│   ├── api/                  ← NestJS backend (PE1 + PE2 own this)
│   ├── customer-app/         ← React Native (PE3 owns this)
│   ├── worker-app/           ← React Native (PE3 owns this)
│   └── admin/                ← Next.js (PE1 builds minimal version)
├── packages/
│   ├── shared-types/         ← DTOs, enums, interfaces shared across apps
│   ├── shared-constants/     ← Category slugs, status enums, error codes
│   └── eslint-config/        ← Shared lint rules
├── infrastructure/           ← Terraform (PE1 owns this)
├── .github/workflows/        ← CI/CD (PE1 owns this)
└── docs/                     ← Architecture docs live here
```

**Tooling decisions (PE1 makes, documents, non-negotiable after Day 2):**

- Package manager: `pnpm` workspaces (faster than npm, native monorepo support)
- Node version: 22 LTS (specify in `.nvmrc`)
- TypeScript: strict mode, `"exactOptionalPropertyTypes": true`
- Linting: ESLint + Prettier, enforced in CI (no merge without clean lint)
- Git branching: `main` (production), `develop` (integration), `feature/*` (daily work)
- Commit convention: Conventional Commits (`feat:`, `fix:`, `chore:`) — enforced via commitlint

**Day 2-3: Terraform — Provision All Infrastructure**

PE1 provisions everything in one Terraform apply:

- VPC (2 AZs, public + private subnets)
- EC2 t3.medium (API server) in private subnet
- RDS db.t3.medium PostgreSQL 16 (single-AZ for MVP)
- ElastiCache cache.t3.micro Redis 7
- S3 bucket (media, private)
- ALB with ACM certificate for `api.kaamwala.in`
- ECR repository for Docker images
- All security groups with minimal required access
- AWS Secrets Manager entries (empty shells — values filled manually)
- IAM role for EC2 (S3 access, Secrets Manager access, CloudWatch logs)

**Output PE1 must produce by end of Day 3:**

- Running PostgreSQL accessible from dev machines via bastion/tunnel
- Running Redis accessible from dev machines
- S3 bucket accessible via presigned URLs
- All connection strings documented in Notion/internal wiki
- Terraform state stored in S3 backend (not local)

**Day 3-5: Complete Database Schema + All Migrations**

This is the most critical output of the entire foundation phase. PE1 writes every single migration for the full MVP schema — all tables, all indexes, all constraints. No table is added after Week 2 without a full team review.

Tables to create (reference Architecture Doc 1, Section 5):

- `users`
- `customers`
- `workers`
- `categories` + seed data (plumbing, electrical, carpentry)
- `worker_categories`
- `worker_portfolio_photos`
- `jobs`
- `bids`
- `payments`
- `worker_payout_accounts`
- `chat_rooms`
- `messages`
- `reviews`
- `notification_log`
- `kyc_requests`
- `disputes`

**Migration rules PE1 establishes (document in CONTRIBUTING.md):**

- One migration file per logical change, never bundled
- Migration filenames: `001_initial_schema.ts`, `002_seed_categories.ts`
- Never edit a migration that has been run in any environment
- Always write a `down()` method — even for MVP
- Run `npm run migration:verify` before merging any migration PR

---

### Week 2 — NestJS Scaffold + Auth Module (Complete)

**Day 6-7: NestJS Application Scaffold**

PE1 creates the full module structure with stubs — every module exists, every controller exists, but most return `501 Not Implemented`. The goal: PE2 can open the repo, find `src/modules/payments/`, and start filling in real logic without deciding where files go.

```
src/
├── main.ts                    ← Bootstrap (global pipes, Helmet, CORS, Swagger)
├── app.module.ts              ← Root module
├── common/                    ← All shared utilities (guards, filters, decorators)
│   ├── decorators/
│   ├── filters/               ← GlobalExceptionFilter → unified error format
│   ├── guards/                ← JwtAuthGuard, RolesGuard
│   ├── interceptors/          ← LoggingInterceptor (pino)
│   └── utils/                 ← haversine.ts, phone.ts, paginate.ts
├── config/                    ← database.config, redis.config, jwt.config, aws.config
└── modules/
    ├── auth/                  ← PE1 COMPLETES this
    ├── users/                 ← PE1 COMPLETES this
    ├── kyc/                   ← PE1 COMPLETES this (Week 3-4)
    ├── jobs/                  ← PE1 COMPLETES this (Week 3-6)
    ├── bids/                  ← PE1 COMPLETES this (Week 3-6)
    ├── matching/              ← PE1 COMPLETES this (Week 5-6)
    ├── reviews/               ← PE1 COMPLETES this (Week 7-8)
    ├── notifications/         ← PE1 COMPLETES this (Week 7-8)
    ├── admin/                 ← PE1 COMPLETES this (Week 9-10)
    ├── payments/              ← PE2 OWNS (stub only from PE1)
    ├── chat/                  ← PE2 OWNS (stub only from PE1)
    └── media/                 ← PE2 OWNS (stub only from PE1)
```

**Day 7-10: Auth Module — Complete, Tested, Documented**

Auth is the only module PE1 fully completes in Week 2. It must be done, not stubbed.

Deliverables:

- `POST /v1/auth/otp/send` — working, rate-limited (3/hour/phone via Redis)
- `POST /v1/auth/otp/verify` — working, returns `access_token` + `refresh_token`
- `POST /v1/auth/refresh` — working
- `POST /v1/auth/logout` — working (blacklists refresh token in Redis)
- `JwtAuthGuard` — working, applied globally, overridable per route with `@Public()`
- `RolesGuard` + `@Roles()` decorator — working
- `@CurrentUser()` decorator — working
- Unit tests: >80% coverage on Auth module
- Integration test: full OTP → JWT → protected route flow passing in CI

**Day 10: OpenAPI Specification Published**

By end of Week 2, PE1 publishes the complete OpenAPI spec for all routes — including PE2's payment/chat stubs and PE1's own job/bid routes. All routes return `501` except Auth, but the spec is complete.

PE3 uses this spec to:

1. Generate a Prism mock server: `prism mock openapi.yaml`
2. Build all app screens against the mock from Day 1 of Week 3
3. Never be blocked by backend being incomplete

PE1 also creates a Postman collection from the spec and commits it to the repo.

---

### Week 2 — PE2 and PE3 Preparation (Not Idle)

#### PE2 Preparation (Week 1-2)

- Read Architecture Doc 1 (MVP) in full — take notes, raise questions in Notion
- Study Razorpay Route documentation — specifically the fund account creation flow and penny drop verification
- Study Razorpay webhook documentation — understand all payment events
- Set up local dev environment (clone repo, pnpm install, Docker for local PG + Redis)
- Apply for Razorpay account (this takes 3-5 business days for KYC approval — start immediately)
- Read Socket.IO documentation for NestJS Gateway
- Prototype Razorpay order creation in a throwaway script — understand the SDK

**Critical PE2 action in Week 1:** Apply for Razorpay business account on Day 1. The approval process requires company registration documents and can block Week 5 if started late.

#### PE3 Preparation (Week 1-2)

- Read Architecture Doc 1, Section 8 (Worker Onboarding Flow) and Section 9 (Customer Booking Flow) in full
- Read the Full Scope PRD (Doc 2) Sections 4 and 5 (Customer App + Worker App full scope)
- Set up Expo development environment — Expo SDK 52, EAS CLI, both iOS Simulator and Android Emulator
- Design all app screens in Figma (or equivalent) — get founder sign-off before building
- Create React Native project with Expo (managed workflow) — basic navigation structure
- Install and verify: `expo-router`, `react-native-mmkv` (storage), `@tanstack/react-query` (server state), `zustand` (client state), `react-native-reanimated`
- Install Prism: `npm install -g @stoplight/prism-cli` — ready to mock once PE1 publishes OpenAPI spec

**Critical PE3 decision in Week 1:** Agree on the design system before writing a single component. Options: NativeWind (Tailwind for RN) or StyleSheet API with a design token file. Decision must be locked by end of Week 1 — it cannot change mid-build.

---

### Foundation Phase Exit Checklist

PE1 must verify every item before Week 3 begins:

- [ ] All infrastructure provisioned via Terraform, state committed
- [ ] All migrations run successfully on staging DB
- [ ] Auth endpoints live and tested via Postman
- [ ] OpenAPI spec published and Prism mock server verified working
- [ ] CI/CD pipeline passing (lint + test + build + deploy to staging)
- [ ] All module stubs in place — PE2 can open `payments/` and start
- [ ] `shared-types` package published with all DTOs and enums
- [ ] CONTRIBUTING.md written: migration rules, branching strategy, PR checklist
- [ ] Both PE2 and PE3 have confirmed local environment working
- [ ] Razorpay account application submitted (PE2)
- [ ] App design screens in Figma approved by founder (PE3)

**Gate:** Week 3 does not start until this checklist is complete. If PE1 finishes early (Day 8-9), PE1 starts Jobs module stub ahead of schedule.

---

## Phase 2: Core Build (Weeks 3–6)

### All 3 engineers in parallel

At the start of Week 3, the team runs a 2-hour kickoff meeting:

- PE1 walks PE2 and PE3 through the codebase structure
- PE1 demos a working Auth request in Postman
- PE3 confirms Prism mock server is running against the OpenAPI spec
- Team agrees on the daily sync format (15 minutes, 9am, no slides)
- Team agrees on the contract change protocol (see below)

### API Contract Change Protocol (critical)

Any change to an existing API contract (adding a required field, changing a response shape, renaming a route) must:

1. Be raised in the team Slack channel with 4-hour notice
2. Be approved by PE1 (backend owner) + PE3 (consumer)
3. Be reflected in OpenAPI spec before the code change merges
4. PE3 updates mock server the same day

---

### Weeks 3-6: PE1 — Backend Core

#### Week 3: Worker Profile + KYC Module

**Worker Profile (users + workers tables):**

- `POST /v1/workers/profile` — create/update worker profile
- `GET /v1/workers/me` — full profile with categories, portfolio, rate card
- `PATCH /v1/workers/availability` — toggle availability, update hours
- Worker categories: add/remove/update rates
- Service area: set radius + home coordinates

**KYC Module:**

- `POST /v1/kyc/initiate` — create HyperVerge session, return SDK token to mobile
- `POST /v1/kyc/webhook` — receive HyperVerge callback, verify HMAC, enqueue to BullMQ
- `GET /v1/kyc/status` — worker checks their current KYC status
- KYC processor (BullMQ): handle webhook payload, update `workers.kyc_status`
- Manual review flag: if `auto_approve` is false (all workers in MVP), set status to `in_review` after KYC passes, wait for admin approval

**Tests PE1 writes:**

- Unit: KYC HMAC verification, status transition logic
- Integration: Full KYC initiate → webhook → status update flow

**Dependency PE2 needs from PE1 by end of Week 3:**

- `worker_payout_accounts` repository injectable — PE2 needs to write payout account endpoints
- Confirmed: `workers.id` FK is what PE2 references in `payments` table

#### Week 4: Jobs Module (Post + Browse)

- `POST /v1/jobs` — full validation, create job, set `expires_at = NOW() + 24h`
- `GET /v1/jobs` — customer's own jobs, paginated (cursor-based)
- `GET /v1/jobs/:id` — job detail with bids (customer view: sees all bids; worker view: sees only own bid + count of others)
- `DELETE /v1/jobs/:id` — cancel (only if status POSTED or BIDDING)
- `GET /v1/workers` — browse workers (category + pincode filter, rating sort)
- `GET /v1/workers/:id` — public worker profile
- Background job: `job-expiry.processor.ts` — BullMQ cron every 15 minutes, marks expired jobs
- Customer profile: `POST /v1/customers/profile`, `GET /v1/customers/me`

**Dependency PE3 needs from PE1 by end of Week 4:**

- `/v1/jobs` POST and GET working on staging (not just mock) — PE3 wants to replace mock with real for these two endpoints to begin real integration testing

#### Week 5: Bids Module + Matching Service

- `POST /v1/workers/jobs/:id/bids` — submit bid (validate worker is approved, not already bid, job not expired)
- `DELETE /v1/workers/bids/:id` — withdraw bid (only if job not matched)
- `GET /v1/workers/bids` — worker's bid history
- `GET /v1/workers/jobs` — **the job feed** — matching service powers this

**Matching service (the most complex endpoint):**

- Bounding box pre-filter using lat/lng index
- Haversine precise distance filter
- Exclude jobs already bid on
- Sort by urgency score × distance
- Paginated, cursor-based
- Response includes `distance_km`, `bid_count`, `has_my_bid` — no customer PII

**Tests PE1 writes:**

- Integration: 50 workers seeded at various coordinates, confirm correct workers see correct jobs
- Edge cases: worker with no categories set, expired job not in feed, cancelled job not in feed

#### Week 6: Job Acceptance + State Machine

- `POST /v1/jobs/:id/bids/:bid_id/accept` — customer accepts bid
  - Validates job is BIDDING state
  - Validates bid is pending
  - Calls `PaymentsService.initiateJobPayment()` — **this is the interface PE1 and PE2 must agree on by end of Week 4**
  - On payment order creation success: update job to MATCHED, create chat room, reject other bids
  - Returns Razorpay order details to mobile
- `POST /v1/jobs/:id/complete` — customer marks job done
  - Validates job is IN_PROGRESS
  - Sets `completed_at`, opens 24h dispute window
  - Calls `PaymentsService.queuePayout()`
  - Publishes `job.completed` event (to trigger review prompt)
- `PATCH /v1/workers/jobs/:id/start` — worker marks job started
  - Validates worker is the accepted worker
  - Transitions to IN_PROGRESS

**The PE1 ↔ PE2 interface contract (must be agreed by Week 4):**

```typescript
// payments.service.ts — PE2 implements this interface
// PE1 calls these methods from jobs.service.ts

interface IPaymentsService {
  initiateJobPayment(
    jobId: string,
    workerId: string,
    customerId: string,
    amount: number,
  ): Promise<{ razorpay_order_id: string; amount: number }>;

  queuePayout(paymentId: string): Promise<void>;

  refundPayment(
    paymentId: string,
    amount: number,
    reason: string,
  ): Promise<void>;
}
```

PE1 writes a mock implementation of this interface for Week 3-5. PE2 replaces the mock with real Razorpay logic. No Jobs module code changes when PE2 finishes.

---

### Weeks 3-6: PE2 — Payments, Chat, Media

#### Week 3: Payout Accounts + Media Module

**Payout Accounts:**

- `POST /v1/workers/payout-account` — add UPI or bank account
- `GET /v1/workers/payout-account` — get current payout method
- Penny drop verification: create Razorpay fund account → initiate ₹1 transfer → verify success
- AES-256 encrypt bank account number before storing (key from AWS Secrets Manager)
- Razorpay fund account ID stored against worker for future Route transfers

**Media Module (S3 Presigned URLs):**

- `POST /v1/media/presigned-url` — generate presigned PUT URL for client-side upload
  - Accepts: `{ file_type: 'portfolio_photo' | 'job_photo' | 'review_photo' | 'kyc_doc', content_type: string }`
  - Returns: `{ upload_url, s3_key, expires_in: 900 }`
  - Validates content type is image (jpeg/png/webp only)
  - Key format: `{type}/{user_id}/{uuid}.{ext}`
- `POST /v1/media/confirm` — client calls after upload to register the S3 key in DB
- Photo resize processor (BullMQ): triggered on confirm, uses `sharp` to create 400px thumbnail
  - Original: kept at original resolution
  - Thumbnail: 400px wide, 80% quality WebP
  - Both stored in S3, thumbnail key stored alongside original

**Why client-side upload to S3 (not upload through API):**

- API server is not in the hot path for large file transfers
- EC2 t3.medium has limited bandwidth — a 5MB photo upload through the API consumes it
- S3 presigned URLs allow the mobile app to upload directly to S3
- The API only handles the small metadata, not the bytes

#### Week 4: Razorpay Core Integration

- `PaymentsService.initiateJobPayment()` — implement the interface PE1 expects
  - Create Razorpay order
  - Persist payment record with escrow status
  - Return order details
- `POST /v1/payments/webhook` — Razorpay event receiver
  - HMAC signature verification (raw body required — configure NestJS body parser carefully)
  - Idempotent handler using `razorpay_order_id` unique constraint
  - Enqueue to BullMQ (`payment-events.queue`) — return 200 immediately
- Payment events processor (BullMQ):
  - `payment.captured` → update payment status, update job to MATCHED, notify both parties
  - `payment.failed` → update payment, notify customer, revert job to BIDDING

**Critical note on raw body for Razorpay webhooks:**

```typescript
// main.ts — must be set before app.use(json())
app.use("/v1/payments/webhook", express.raw({ type: "application/json" }));
```

This is a common integration mistake. The HMAC must be computed on the raw bytes, not the parsed JSON. PE2 must verify this works before Week 5.

#### Week 5: Escrow Logic + Payout Processor

- `PaymentsService.queuePayout()` — implement: set payment to `payout_pending`, enqueue BullMQ job with delay of 24 hours (dispute window)
- Payout processor (BullMQ):
  - Check dispute window has passed
  - Check no open disputes on this job
  - Call Razorpay Route to transfer to worker's fund account
  - Update payment to `paid_out`
  - Notify worker: "₹X credited to your account"
- `PaymentsService.refundPayment()` — implement: Razorpay refund API + update payment status
- `POST /v1/jobs/:id/dispute` — raise dispute (PE2 owns this, not PE1 — it's payment-adjacent)
  - Cancels pending payout BullMQ job
  - Creates dispute record
  - Sets job to DISPUTED
  - Notifies both parties + ops (email/SMS)

**Edge cases PE2 must handle:**

- Worker's payout account deleted/changed between job completion and payout — fall back to manual payout queue
- Razorpay Route transfer fails — retry 3 times with exponential backoff, then alert ops via Slack webhook
- Duplicate webhook delivery — idempotent: second call is a no-op with 200 response

#### Week 6: Chat (Socket.IO Gateway)

- Socket.IO gateway on `/chat` namespace
- Authentication: JWT in handshake query param (not cookie — mobile apps)
- Room joining: on connect, join all chat rooms the user belongs to
- `send_message` event handler: persist to DB, emit to room, queue push notification for offline recipient
- `mark_read` event handler: update `messages.read_at`
- `GET /v1/chat/rooms/:job_id` — fetch message history, paginated (newest first), cursor-based
  - 50 messages per page
  - Returns: `{ messages[], cursor, has_more }`
- Photo messages: client uploads photo via media module, sends S3 key as message body with `msg_type: 'photo'`
- Offline delivery: if recipient has no active socket connection, enqueue push notification via BullMQ

**Testing Chat:**
PE2 writes an integration test using `socket.io-client` that:

1. Opens two socket connections (customer + worker)
2. Sends a message from one
3. Verifies the other receives it in <100ms
4. Disconnects one, sends a message — verifies push notification queued

---

### Weeks 3-6: PE3 — React Native Apps

#### Week 3: Project Structure + Auth Screens

**Project setup (both apps share a `packages/ui` component library):**

```
apps/customer-app/
├── app/                      ← expo-router file-based routing
│   ├── (auth)/               ← Auth screens (no nav bar)
│   │   ├── index.tsx         ← Phone entry screen
│   │   └── otp.tsx           ← OTP verification screen
│   ├── (tabs)/               ← Main app (bottom tab nav)
│   │   ├── home.tsx
│   │   ├── my-jobs.tsx
│   │   └── profile.tsx
│   └── jobs/
│       ├── [id].tsx          ← Job detail
│       └── post.tsx          ← Post a job
├── components/               ← App-specific components
├── hooks/                    ← Custom hooks (useAuth, useJob, etc.)
├── services/                 ← API client functions
│   └── api.ts                ← Axios instance with JWT interceptor
└── store/                    ← Zustand stores

packages/ui/                  ← SHARED between customer and worker app
├── components/
│   ├── Button.tsx
│   ├── Input.tsx
│   ├── Card.tsx
│   ├── Avatar.tsx
│   ├── StarRating.tsx
│   ├── Badge.tsx
│   └── ...
└── tokens/
    └── theme.ts              ← Colors, spacing, typography
```

**Auth screens (working against Prism mock):**

- Phone entry: `+91` prefix locked, 10-digit input, "Send OTP" button
- OTP entry: 6-digit input, auto-advance on last digit, resend timer (60 seconds)
- On success: store `access_token` + `refresh_token` in MMKV (encrypted storage)
- Axios interceptor: attach `Authorization: Bearer <token>` to every request
- Axios interceptor: on 401, attempt refresh — if refresh fails, redirect to login
- Deep link handler: `kaamwala://jobs/:id` → navigates to job detail when app opens from notification

**PE3 Rule:** Every API call goes through `services/api.ts`. No raw `fetch()` anywhere. This ensures consistent error handling and token refresh in one place.

#### Week 4: Worker App — Onboarding Flow

This is PE3's most complex screen sequence. Seven steps, resumable, state persisted server-side.

- **Step 1:** Phone/OTP (shared with customer app — reuse auth screens)
- **Step 2:** Basic profile — name, city dropdown, years experience, bio
- **Step 3:** Category selection grid (3 categories displayed, max 3 selectable), then rate card per category
- **Step 4:** KYC screen
  - "Start Verification" button calls `POST /v1/kyc/initiate` (mock)
  - Integrates HyperVerge React Native SDK
  - On SDK completion: poll `GET /v1/kyc/status` every 5 seconds (up to 2 minutes)
  - Show appropriate state: pending, in_review, approved, rejected
- **Step 5:** Portfolio upload
  - ImagePicker (expo-image-picker) — gallery + camera
  - Shows picked images in a grid
  - On "Upload": calls `POST /v1/media/presigned-url` → PUT directly to S3 → calls `POST /v1/media/confirm`
  - Progress indicator per image
  - Caption input per image (optional)
- **Step 6:** Availability — time picker (from/to), day toggles (M/T/W/T/F/S/S)
- **Step 7:** Payout account — UPI ID input with format validation, or bank details form
- Progress stepper at top showing current step
- "Save & Continue" auto-saves current step — resumable on next open

#### Week 5: Customer App — Core Screens

- **Home screen:** Category grid (6 categories with icons), "Post a Job" CTA, "My Recent Jobs" list
- **Browse Workers screen:**
  - Search bar with category filter chips
  - Worker cards: avatar, name, rating (stars), jobs done, starting price, distance
  - Filter bottom sheet: min rating slider, max rate input, availability toggle
  - Tap card → Worker Profile screen
- **Worker Profile screen:**
  - Header: photo, name, rating, verified badge
  - Portfolio photo grid (tap → full screen)
  - Rate card section
  - Reviews list (paginated)
  - "Post a Job" CTA (pre-fills category from worker's profile)
- **Post a Job screen:**
  - Category picker (if not pre-filled)
  - Description text area (min 20 chars, live character count)
  - Photo attach: up to 3 photos (same upload flow as portfolio)
  - Urgency selector: ASAP / Today / This Week / Flexible
  - Location: auto-detect GPS + editable address text field + locality input
  - Budget range: optional, two sliders (min/max)
  - Submit → confirmation screen with job ID

#### Week 6: Worker App — Job Feed + Bidding

- **Job Feed screen (worker home):**
  - Tab bar: "Open Jobs" | "My Bids" | "My Jobs"
  - Job cards: category badge, locality, distance, urgency tag, description preview, budget range, bid count
  - Empty state with helpful text ("No jobs near you right now. Expand your service radius?")
  - Pull to refresh
  - Tap card → Job Detail (worker view)
- **Job Detail (worker view):**
  - Full description, photos, locality (NOT full address), urgency, budget
  - "Submit Bid" button → Bid modal
- **Bid modal:**
  - Amount input (numeric keyboard, ₹ prefix)
  - Short note textarea (max 200 chars, "What makes you the right choice?")
  - ETA picker (15min / 30min / 1hr / 2hrs / Tomorrow)
  - "Submit Bid" → optimistic UI update → show in "My Bids" tab
- **My Bids tab:**
  - List of submitted bids with status (pending / accepted / rejected / withdrawn)
  - Tap accepted → Job Detail (active job view)
- **Availability toggle:** Prominent switch on home screen — "I'm Available" / "Off Duty"

---

## Phase 3: Feature Build (Weeks 7–10)

### All 3 engineers in parallel — building on top of working core

By end of Week 6, the critical loop is functional: job posted → bid submitted → bid accepted → payment initiated. Weeks 7-10 complete the loop (payment captured → job done → payout → review) and add the remaining MVP features.

---

### Weeks 7-10: PE1 — Reviews, Notifications, Admin

#### Week 7: Reviews Module

- `POST /v1/reviews` — submit review
  - Customer: requires ≥1 photo_key (S3 key already uploaded)
  - Worker: no photo required
  - Blind system: `is_visible = false` until both parties submit
  - Review window: 7 days from job completion
  - On both submitted: set both `is_visible = true`, trigger `updateWorkerRating()`
  - `updateWorkerRating()`: recompute `workers.avg_rating` + `total_reviews` from visible reviews
- `GET /v1/workers/:id/reviews` — public reviews for a worker profile (paginated)
  - Only returns `is_visible = true` reviews
  - Returns: reviewer first name, rating, body, photo thumbnails, `created_at`
  - Sort: newest first

**Review integrity edge cases:**

- Customer tries to review before job is COMPLETED → 400
- Review submitted after 7-day window → 400
- Duplicate review (already submitted) → 409 with clear message
- Photo key provided but doesn't exist in S3 → validate via AWS SDK HeadObject before accepting

#### Week 8: Notifications Module

This module is called by PE1's own job/review events AND by PE2's payment events. PE2 calls `NotificationsService.send()` — it must be ready.

- `NotificationsService` — injectable service
- FCM integration: Firebase Admin SDK, send to `users.fcm_token`
- SMS fallback: MSG91 API for critical notifications when no FCM token
- Template engine: load templates from `modules/notifications/templates/{lang}/`
- `PATCH /v1/notifications/token` — update FCM token (called by mobile app on login)
- Notification log: every sent notification persisted to `notification_log`
- Invalid token handling: catch `messaging/registration-token-not-registered`, clear `users.fcm_token`

**Notification events PE1 wires up (PE2 wires the payment ones):**

- `job.bid_received` → notify customer
- `job.bid_accepted` → notify worker (also: notify rejected workers)
- `job.started` → notify customer
- `job.completed` → notify worker ("payment processing")
- `review.both_submitted` → notify both parties ("your review is now visible")

#### Week 9: Admin API

- `GET /v1/admin/kyc/queue` — pending KYC reviews (workers with `kyc_status = 'in_review'`)
  - Returns: worker basic info, KYC request details, HyperVerge result (pass/fail), selfie thumbnail
- `POST /v1/admin/kyc/:worker_id/approve` — set `kyc_status = 'approved'`, notify worker
- `POST /v1/admin/kyc/:worker_id/reject` — set `kyc_status = 'rejected'`, notify worker with reason
- `GET /v1/admin/jobs/stuck` — jobs in POSTED/BIDDING with no bids for >2 hours
- `GET /v1/admin/disputes` — open disputes, paginated
- `POST /v1/admin/disputes/:id/resolve` — `{ resolution: 'full_refund' | 'partial_refund' | 'no_action', note: string }`
  - Calls `PaymentsService.refundPayment()` if refund chosen
  - Updates dispute status, notifies both parties
- `GET /v1/admin/workers/:id/360` — everything about a worker in one response
- `POST /v1/admin/workers/:id/suspend` — suspend worker, set `is_active = false`, optionally time-limited
- `GET /v1/admin/analytics/daily` — daily snapshot: jobs_posted, jobs_completed, revenue, avg_match_time

**Admin route protection:** All `/admin/*` routes require `role = 'admin'`. Admin users are created directly in the database — no public registration for admin role.

#### Week 10: Polish + Worker Earnings API

- `GET /v1/workers/earnings` — earnings summary
  - Response: `{ today, this_week, this_month, all_time, recent_jobs[] }`
  - Computed from `payments` table where `worker_id = me` and `status = 'paid_out'`
- `GET /v1/workers/jobs` (active/history) — worker's accepted and completed jobs
- `PATCH /v1/workers/jobs/:id/start` — already specced, wire up notification
- Ensure all background jobs have proper error handling and dead-letter queue logging
- API response time audit: identify any route >200ms, add query optimization or caching
- Add missing indexes identified from slow query log

---

### Weeks 7-10: PE2 — Notifications Wiring + Full Payment Flow + Chat Polish

#### Week 7: Wire Notifications into Payment Events

PE2 wires the notifications module (built by PE1 in Week 8, but PE2 needs it in Week 7 — **coordinate: PE1 must have `NotificationsService` injectable by end of Week 6 even if templates are incomplete**):

- `payment.captured` event → notify customer ("Payment confirmed, worker is on the way") + worker ("Job accepted, payment secured")
- `payment.failed` event → notify customer ("Payment failed, please retry")
- `payout.completed` event → notify worker ("₹X has been credited to your account")
- `dispute.raised` event → notify both parties + send email to ops

Also: `PATCH /v1/workers/payout-account` — update/change payout account (requires re-verification via penny drop)

#### Week 8: Full Payout Flow Testing + Razorpay Route Live Test

By Week 8, Razorpay account should be fully approved. PE2 runs the full end-to-end payment flow on staging:

1. Create job → post bid → accept bid → Razorpay order created
2. Pay via Razorpay test card → webhook fires → payment captured
3. Mark job complete → payout queued (24-hour BullMQ delay, set to 1 minute in staging)
4. BullMQ fires → Razorpay Route transfer → worker's UPI receives ₹X
5. Worker's `earned` balance updates

All edge cases tested:

- Webhook fires twice (idempotent test)
- Payment capture then dispute raised (payout cancelled)
- Refund issued after dispute resolution
- Worker's fund account invalid at payout time

#### Week 9: Chat Polish + Offline Delivery

- Reconnection handling: client reconnects after network drop → fetches missed messages via REST endpoint
- Typing indicator: `typing_start` / `typing_stop` events → displayed in chat UI
- Unread count: `GET /v1/chat/rooms/:job_id` returns `unread_count` for the requesting user
- System messages: when job status changes (matched, started, completed), insert a system message in the chat room so both parties see a timeline in the chat view
  - "✓ Job confirmed and payment secured" (on MATCHED)
  - "🔧 Ramesh has started the job" (on IN_PROGRESS)
  - "✅ Job marked complete" (on COMPLETED)
- Message character limit: 1,000 chars enforced server-side

#### Week 10: Security Hardening + Rate Limit Audit

PE2 owns security for the payment surface:

- Verify all payment endpoints require auth (no accidental `@Public()`)
- Webhook endpoint: confirm raw body parser not conflicting with global JSON parser
- Rate limit: payment initiation max 3 per customer per hour (prevents order spam)
- Sensitive field masking in logs: ensure `bank_account_no`, `upi_id` never appear in CloudWatch logs
- Verify AES-256 encryption working correctly for stored bank details
- Test: confirm Sentry captures payment processing errors with full context (job_id, payment_id) but not PII

---

### Weeks 7-10: PE3 — Complete Both Apps

#### Week 7: Customer App — Job Flow + Bids

- **My Jobs screen:** List of customer's posted jobs by status — tabs for Active / Completed / Cancelled
- **Job Detail (customer view):**
  - Job info: description, photos, locality, urgency, status badge
  - Bids section (when status = BIDDING):
    - Sorted by: rating (default), price, response time
    - Each bid card: worker avatar, name, rating, jobs done, bid amount, note, ETA
    - "View Profile" → Worker Profile screen
    - "Accept Bid" → confirmation bottom sheet → calls `accept` endpoint
  - Payment section (when status = MATCHED):
    - "Pay Now" button → opens Razorpay checkout sheet (expo-razorpay)
    - After payment: screen transitions to "Waiting for worker" state
  - Active job section (when status = IN_PROGRESS):
    - Worker info card with "Chat" button
    - "Mark Complete" button (prominent, with confirmation dialog)
  - Completed section: rating prompt if not yet reviewed

**Razorpay integration on mobile (PE3):**

```typescript
// uses react-native-razorpay
import RazorpayCheckout from "react-native-razorpay";

const openCheckout = async (order: RazorpayOrder) => {
  const options = {
    description: "KaamWala Job Payment",
    currency: "INR",
    key: process.env.RAZORPAY_KEY_ID,
    amount: order.amount,
    order_id: order.razorpay_order_id,
    name: "KaamWala",
    prefill: { contact: user.phone },
    theme: { color: "#2563EB" },
  };
  // success: call server to verify (server verifies via webhook — no client-side trust)
  const data = await RazorpayCheckout.open(options);
  // just show "Payment processing" — actual confirmation comes via push notification
};
```

**Important:** The mobile client does NOT determine payment success. The Razorpay webhook to the server is the source of truth. Mobile just shows a "processing" state and waits for the push notification confirming capture.

#### Week 8: Chat Screens (Both Apps)

- **Chat screen:** Shared component between customer and worker apps
  - Message list (FlatList, inverted for newest at bottom)
  - System messages rendered differently (centered, grey, smaller text)
  - Photo messages: thumbnail with tap-to-expand
  - Input bar: text input + attach photo button + send button
  - Typing indicator (animated dots)
  - Socket.IO connection managed in a React Context (one connection per app session)
  - Reconnection: exponential backoff, "Reconnecting..." banner when offline
- **Unread badge:** on chat button in job detail, shows count of unread messages
- **Push notification deep link:** tapping a chat push notification → opens chat screen directly

#### Week 9: Worker App — Active Jobs + Earnings

- **Active Jobs screen (worker):**
  - Current active job card (prominent): customer locality, job description, "Start Job" / "Mark Complete" buttons
  - Past jobs list: completed jobs with rating received
- **Job Detail (worker active view):**
  - Customer's locality (full address revealed post-acceptance)
  - Chat button
  - "I've Arrived / Start Job" button → calls `PATCH /start`
  - "Mark Complete" button (with confirmation) → calls `POST /complete`
  - Job timer (running clock, starts when job is marked started)
- **Earnings screen:**
  - Total this month (large, prominent)
  - Week-by-week bar chart (using `victory-native` or `react-native-gifted-charts`)
  - Recent payments list: job category, date, amount, status (processing / paid)
  - "Payment processing" state: shows 24-hour countdown to payout

#### Week 10: Reviews + Notifications + Push Handling

- **Review screen (customer):**
  - Triggered by push notification after job complete
  - Star rating (tap stars, 1-5)
  - Text review (optional, 500 char limit)
  - Photo upload: REQUIRED for customer — same S3 presigned upload flow
  - "How was [Worker Name]?" as header
  - Submit → "Thanks! Your review will be visible once [Worker] reviews you too"
- **Review screen (worker):**
  - Star rating + optional text for customer
  - No photo required
- **In-app notification center:**
  - Bell icon in header
  - Lists all notifications from `notification_log` (via `GET /v1/notifications`)
  - Tap notification → deep link to relevant screen
- **Push notification setup:**
  - `expo-notifications` configured for both FCM (Android) and APNs (iOS)
  - Permission request on first launch (with explanation why: "to get job alerts")
  - Token sent to `PATCH /v1/notifications/token` on every app open

---

## Phase 4: Integration Build (Weeks 11–14)

### Increasing cross-team collaboration

By Week 10, all individual modules are built. Weeks 11-14 focus on wiring everything together against the real backend (not mocks), handling edge cases discovered during integration, and building the admin panel UI.

---

### Week 11: Full Stack Integration — The Core Loop

**All 3 engineers work together this week.** Each morning: 30-minute joint session to triage integration issues. Each afternoon: individual fixing.

**Target: One complete end-to-end flow working on staging, with real data, real payments (Razorpay test mode), real push notifications:**

```
PE3 test device A (worker app):
  1. Register as worker → complete all 7 onboarding steps
  2. KYC: use HyperVerge test credentials
  3. Set availability and service area

PE3 test device B (customer app) / Founder's device:
  1. Register as customer
  2. Post a job in the same locality as test worker
  3. See worker's bid appear (within 30 seconds)

PE3 test device A (worker):
  4. See job in feed
  5. Submit bid

PE3 test device B (customer):
  6. Receive push notification: "New bid received"
  7. Open Job Detail → see bid → Accept
  8. Razorpay checkout opens → pay with test card
  9. Push notification: "Payment confirmed"

PE3 test device A (worker):
  10. Push notification: "Job confirmed"
  11. Open job → "Start Job" → "Mark Complete"

PE3 test device B (customer):
  12. "Mark Complete" confirmation
  13. Review screen opens → submit with photo

PE3 test device A (worker):
  14. Review screen → submit
  15. Both reviews become visible
  16. Earnings screen shows job + pending payout
```

**Issues found in Week 11 integration are the highest priority** — PE1 and PE2 fix backend issues, PE3 fixes mobile issues. Daily triage ensures nothing blocks.

---

### Weeks 12-13: Admin Panel (Next.js) + Edge Cases

#### PE1 — Admin Panel UI (Next.js)

The admin panel is functional, not beautiful. PE1 builds all admin screens using plain Tailwind CSS components:

- **Screen 1: KYC Queue** (highest priority)
  - Table with columns: worker name, phone, submitted at, HyperVerge result
  - Approve / Reject buttons in-line
  - Reject opens a modal for reason input
  - Auto-refreshes every 60 seconds

- **Screen 2: Live Job Monitor**
  - Table: job ID, category, locality, status, time since posted, bid count
  - Filter by city, category, status
  - Rows >2 hours old with no bids highlighted in red
  - "Notify nearby workers" button — calls admin endpoint that sends SMS to all eligible workers in that locality

- **Screen 3: Dispute Queue**
  - Open disputes list
  - Click dispute → detail view with job info, chat history link, evidence photos
  - Resolve form: resolution dropdown + notes text area

- **Screen 4: Worker 360**
  - Search by phone number
  - Full worker view: profile info, all jobs, all reviews, KYC history, all disputes

- **Screen 5: Basic Analytics**
  - Today's numbers: jobs posted, jobs matched, jobs completed, revenue
  - 7-day trend chart

#### PE2 — Payout Reconciliation + Error Recovery

- Build reconciliation script: compare `payments` table against Razorpay dashboard
  - Run daily via cron
  - Flag any payments in `payout_pending` state >72 hours (stuck)
  - Flag any Razorpay transfers with no matching `payment` record
  - Output report to CloudWatch Logs + send email summary to ops

- Stuck job recovery: admin endpoint `POST /admin/payments/:id/retry-payout`
  - Allows ops to manually retry a failed payout
  - Requires admin auth
  - Logs the manual retry with ops user ID

- BullMQ dead-letter queue handler:
  - Jobs that fail all 3 retries go to a `dead_letter` queue
  - Admin endpoint to view dead letter jobs + retry them manually
  - Alert to Slack webhook if dead_letter queue is non-empty

#### PE3 — Mobile Edge Cases + Offline Handling

- **Network error states:** Every screen that makes an API call must handle:
  - Loading state (skeleton loaders, not spinners)
  - Error state with retry button
  - Empty state with helpful CTA
- **No internet banner:** `@react-native-community/netinfo` → banner at top when offline
- **Token expiry handling:** If access token expires mid-session, refresh silently. If refresh also fails (30-day token expired), redirect to login with "Session expired" message.
- **Background app refresh:** When app comes to foreground after >5 minutes, invalidate query cache and refetch active job status
- **Expo OTA updates:** Configure EAS Update channels — `staging` and `production`. OTA update check on app foreground.
- **Deep link handling:** All notification deep links tested:
  - `kaamwala://jobs/:id` → Job Detail
  - `kaamwala://chat/:job_id` → Chat
  - `kaamwala://review/:job_id` → Review screen

---

### Week 14: Performance, Security Audit, App Store Prep

#### PE1 — Performance Audit

- Run `EXPLAIN ANALYZE` on the 10 most-called API endpoints
- Add missing indexes identified from slow query log (especially job feed query)
- Implement Redis caching for worker public profiles (TTL: 5 minutes)
- Load test with k6: simulate 100 concurrent users, 20 concurrent job postings, 50 concurrent bids
  - Target: p95 latency < 300ms on all endpoints
  - Target: zero 500 errors under load
- Fix any N+1 query problems (use TypeORM `relations` or `QueryBuilder` with JOINs)

#### PE2 — Security Audit

- Verify all payment endpoints have correct auth guards — no accidental public routes
- Test HMAC verification: send malformed webhooks, confirm 401 response
- Confirm no PII in CloudWatch logs (grep for phone patterns, bank account patterns)
- Test rate limiting: OTP endpoint exhaustion, API throttle
- Review all environment variables — ensure none hardcoded, all from Secrets Manager
- Razorpay live mode checklist: confirm test keys replaced with production keys in staging, production config ready but not deployed

#### PE3 — App Store Submission Prep

- **Android (Play Store):**
  - Generate signed AAB with EAS Build
  - Complete Play Console listing: description, screenshots (need 8), icon, feature graphic
  - Privacy policy URL required (PE1 helps draft minimal policy)
  - Data safety section: declare what data is collected
  - Submit for internal testing track first

- **iOS (App Store):**
  - Generate IPA with EAS Build
  - Complete App Store Connect listing
  - App Review Information: provide test account credentials
  - Export Compliance: select "uses encryption" for HTTPS (standard exemption)
  - Submit for TestFlight first (internal testers)

- **App icon + splash screen:** Must be production-ready (not placeholder) for store submission

---

## Phase 5: QA + Soft Launch (Weeks 15–16)

### All 3 engineers converge

---

### Week 15: QA Sprint

**Structure:** PE1 writes test cases, PE3 executes on real devices, PE2 fixes infra/payment issues, PE1 fixes backend issues.

**Testing scope:**

**Happy path flows (execute on physical Android device + iOS simulator):**

- [ ] New worker registration → KYC → portfolio → payout account → first bid
- [ ] New customer → post job → receive bids → pay → job done → review
- [ ] Worker sees job feed → bids → accepted → starts job → completes
- [ ] Both reviews submitted → both visible
- [ ] Payout received (test mode) within expected window

**Edge case flows:**

- [ ] Job expires with no bids — correct EXPIRED status, customer notified
- [ ] Customer cancels job in BIDDING — workers who bid notified
- [ ] Payment fails — job reverts to BIDDING, customer can retry
- [ ] Worker withdraws bid after posting
- [ ] Both customer and worker raise review at exact same time (race condition test)
- [ ] Worker app used in low connectivity (4G throttled to 2G in simulator) — no crashes, graceful errors

**Regression test checklist (maintained in Notion, updated weekly):**

- [ ] OTP send and verify
- [ ] Worker profile save and retrieve
- [ ] Job post and appear in worker feed
- [ ] Bid submit and appear in customer's job detail
- [ ] Payment flow end-to-end
- [ ] Chat message delivery (online and offline)
- [ ] Review submission and blind system

**Bug triage protocol:**

- P0 (data loss, payment error, crash on launch): fix same day
- P1 (flow broken, feature not working): fix within 2 days
- P2 (visual glitch, non-critical): log for post-launch fix
- P3 (minor UX polish): post-launch backlog

---

### Week 16: Soft Launch

**Day 1-2: Staging → Production Promotion**

- PE2 switches Razorpay from test to live keys
- PE1 verifies all environment variables in production Secrets Manager
- PE2 confirms CloudWatch alarms active
- Full smoke test on production with founder's personal accounts (real ₹ transaction — ₹100 test job, recover via dispute)
- Confirm payout flow works with real UPI in production

**Day 3: Worker Pre-Launch**

- Manually onboard 50 pre-identified workers (PE1 assists with KYC approvals via admin panel)
- Workers are in Kondapur, Gachibowli, Madhapur, Banjara Hills, KPHB
- Each worker does a test job with a team member's customer account

**Day 4: Customer Beta**

- Share app with 50 beta customers (apartment complex contacts, founder's network)
- WhatsApp group for beta feedback
- All 3 engineers monitoring Sentry, CloudWatch, Razorpay dashboard in real time
- On-call rotation: PE1 9am-3pm, PE2 3pm-9pm, CTO 9pm-midnight

**Day 5: First Real Jobs**

- Leave the platform to work
- Do NOT intervene unless P0 issue
- At end of day: review every job's status in the admin panel
- Any stuck jobs (no bids >2 hours): ops manually contacts workers

**Day 6-7: Retrospective + Issue Prioritisation**

- All 3 engineers + founder: 2-hour session
- Review every bug found in beta
- Triage: fix now vs. fix in Week 17+
- Document what the architecture doc got wrong (it will have gotten things wrong)
- Plan Week 17+ (expand to more localities, add categories)

---

## Communication & Coordination Protocol

### Daily Sync (9:00am, 15 minutes max)

Format — each engineer answers three questions:

1. What did I ship yesterday?
2. What am I shipping today?
3. Is anything blocking me?

Blockers are resolved after standup in a separate call — not in standup.

### API Contract Change Protocol

1. Engineer proposes change in `#api-contracts` Slack channel with: current spec, proposed spec, reason
2. 4-hour response window from other engineers
3. If no objection: merge to OpenAPI spec, update mock, then implement
4. If objection: 30-minute sync to resolve

### PR Review Protocol

- Every PR requires 1 approving review (not from author)
- PE1 and PE2 review each other's backend PRs
- PE3 self-reviews mobile PRs (no second mobile engineer), but PE1/PE2 review any API client changes
- PR size guideline: <400 lines of changed code per PR. If larger, split it.
- No PR merges to `main` without CI passing (lint + tests + build)

### Weekly Demo (Friday, 30 minutes)

All 3 engineers + founder. Each engineer demos what they shipped that week on a real device or Postman. No slides. Real working software only.

---

## Documents to Share With Each Engineer

### Share with ALL THREE engineers:

1. `KaamWala_FullScope_PRD_v2.md` — full product context
2. `KaamWala_Doc1_MVP_Architecture.md` — the primary reference
3. `KaamWala_Master_Dev_Plan.md` — this document
4. Their individual briefing document (see separate docs)

### Share with PE1 ONLY:

- `KaamWala_Doc2_Scale_Architecture.md` — so they make foundation decisions that scale
- Terraform AWS credentials + account access

### Share with PE2 ONLY:

- Razorpay dashboard credentials (when account is approved)
- AWS Secrets Manager access for payment keys

### Share with PE3 ONLY:

- Figma file (once design is approved)
- App Store Connect + Play Console access
- Expo EAS project credentials

### Do NOT share with engineers (founder only):

- Investor materials
- Business financials
- Competitor intelligence notes

---

## Risk Register for This Plan

| Risk                                                  | Likelihood | Impact | Mitigation                                                         |
| ----------------------------------------------------- | ---------- | ------ | ------------------------------------------------------------------ |
| Razorpay account approval delayed                     | Medium     | High   | Apply Day 1, use test mode until approved                          |
| HyperVerge SDK integration takes longer than expected | Medium     | Medium | PE3 stubs KYC in Week 4 — real SDK in Week 11                      |
| Schema change needed in Week 5+                       | Low        | High   | CTO + PE1 review schema in Week 2 to minimise this                 |
| PE3 overloaded (both apps)                            | Medium     | Medium | PE1 assists on 1 app screen per day from Week 8 if needed          |
| App Store rejection                                   | Low        | High   | Submit to TestFlight in Week 14 — 2-week buffer                    |
| Payment webhook not firing in staging                 | Medium     | High   | PE2 uses Razorpay webhook simulator during development             |
| Engineers blocked waiting for API stubs               | Medium     | High   | All routes return 501 stubs by end of Week 2 — PE3 uses Prism mock |

---

_Master Plan v1.0 — KaamWala MVP — 16 Weeks — June 2026_
_Review and update at end of each phase. This is a living document._
