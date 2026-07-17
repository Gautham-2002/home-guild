# Contributing to KaamWala

> **Read this before writing a single line of code.**
> These rules are not suggestions. They protect the team from each other and from ourselves.

---

## Table of Contents
1. [Environment Setup](#1-environment-setup)
2. [Branching Strategy](#2-branching-strategy)
3. [Commit Messages](#3-commit-messages)
4. [Pull Request Rules](#4-pull-request-rules)
5. [Migration Rules](#5-migration-rules)
6. [Code Standards](#6-code-standards)
7. [Testing Requirements](#7-testing-requirements)
8. [Deployment Rules](#8-deployment-rules)

---

## 1. Environment Setup

### Prerequisites
- Node.js 22 (use `nvm use` — `.nvmrc` is in the root)
- pnpm 9+ (`npm install -g pnpm`)
- Docker (for local Postgres/Redis)

### First-time setup
```bash
git clone git@github.com:kaamwala/kaamwala.git
cd kaamwala
nvm use                        # Switch to Node 22
pnpm install                   # Install all workspaces
cp apps/api/.env.example apps/api/.env.local   # Fill in your local values
pnpm --filter api run migration:run            # Run DB migrations
pnpm --filter api run dev                      # Start API
```

### Local services (Docker Compose for dev)
```bash
# Start local Postgres + Redis
docker compose -f docker-compose.dev.yml up -d
```

---

## 2. Branching Strategy

| Branch | Purpose | Rules |
|--------|---------|-------|
| `main` | Production | **Protected. No direct push. Ever.** |
| `develop` | Integration | All feature branches merge here first |
| `feature/{engineer}-{description}` | Feature work | Branch from `develop` |
| `hotfix/{description}` | P0 production fixes | Branch from `main`, merge to both `main` + `develop` |

### Branch naming
```bash
# Format: feature/{engineer}-{short-description}
feature/PE1-jobs-module
feature/PE1-matching-service
feature/PE2-razorpay-webhook
feature/PE2-chat-gateway
feature/PE3-worker-onboarding-flow
feature/PE3-job-feed-screen

# Hotfixes
hotfix/otp-rate-limit-bypass
hotfix/job-expiry-cron-missing
```

### Rules
- **Never force-push to `develop` or `main`**
- Delete your feature branch after it's merged
- Branch off `develop`, not `main` (unless it's a hotfix)
- Keep branches short-lived — aim to merge within 3 days

---

## 3. Commit Messages

We use [Conventional Commits](https://www.conventionalcommits.org/). This is enforced by `commitlint` — your commit will be rejected if it doesn't conform.

### Format
```
<type>(<scope>): <short description>

[optional body]

[optional footer]
```

### Types
| Type | When to use |
|------|-------------|
| `feat` | New feature or endpoint |
| `fix` | Bug fix |
| `chore` | Tooling, deps, non-production changes |
| `refactor` | Restructuring without behaviour change |
| `test` | Adding or fixing tests |
| `docs` | Documentation only |
| `perf` | Performance improvement |
| `ci` | CI/CD pipeline changes |
| `revert` | Reverting a previous commit |

### Examples
```bash
feat(jobs): add job expiry background processor
fix(auth): correct OTP attempt counter not resetting after success
chore(deps): update TypeORM to 0.3.20
refactor(matching): extract haversine calculation into shared util
test(auth): add integration tests for OTP rate limiting
perf(jobs): add composite index on status+category_id for feed query
ci: add pnpm cache to GitHub Actions workflow
```

---

## 4. Pull Request Rules

### Size limit
**Maximum 400 lines changed per PR.** If your change is larger, split it into logical sub-PRs. Reviewers cannot meaningfully review 800-line PRs.

### Checklist before raising a PR
- [ ] `pnpm lint` passes with zero errors
- [ ] `pnpm type-check` passes with zero errors
- [ ] All new endpoints have at least one integration test
- [ ] All new business logic has unit tests
- [ ] No `console.log` — use `this.logger` everywhere
- [ ] No `any` in TypeScript — if you typed `any`, fix it
- [ ] Migration files (if any) follow the migration rules below
- [ ] OpenAPI comments (`@ApiProperty`, `@ApiOperation`) added to new DTOs/controllers

### Review requirements
- **1 approving review required** (not from the author)
- PE1 and PE2 review each other's backend PRs
- PE3 self-reviews mobile PRs but PE1/PE2 review any API contract changes
- Reviewer: check business logic correctness, not just style

### PR title format
```
feat(module): description of what this PR does
```

### No-merge days
**No merges to `main` on Fridays** unless it's a P0 hotfix and the CTO explicitly approves.

---

## 5. Migration Rules

> **These are the most important rules in this document.** One bad migration on production destroys data. There is no undo button on a `DROP COLUMN` that already ran.

### Rules (non-negotiable)

1. **One migration per logical change.** Never bundle unrelated changes. `001_create_users.ts` is correct. `001_create_users_and_add_job_index_and_seed_categories.ts` is not.

2. **Filename format:**
   ```
   {sequence}_{snake_case_description}.ts
   ```
   Examples:
   ```
   001_create_users.ts
   007_add_worker_location_index.ts
   018_seed_admin_user.ts
   ```

3. **Never edit a migration that has been run in any environment.** Once a migration runs on staging or production, it is immutable. Create a new migration to fix it.

4. **Always write a `down()` method.** Even for MVP. Even if you think we'll never roll back.

5. **Run `pnpm --filter api run migration:verify` before raising any PR with migrations.** This runs the migration on a fresh test database and rolls it back.

6. **All migration PRs require review from PE1.** PE1 is the schema owner.

### Migration template
```typescript
import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateYourTable1717000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      -- Your SQL here
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      -- Reverse of your up() SQL
    `);
  }
}
```

---

## 6. Code Standards

### TypeScript
- **Strict mode is on and stays on.** `"strict": true` + `"exactOptionalPropertyTypes": true` + `"noUncheckedIndexedAccess": true`
- **No `any`.** Ever. Spend 5 more minutes finding the right type. Use `unknown` if you genuinely don't know the type, then narrow it.
- All public service methods must have explicit return type annotations
- Prefer `readonly` on properties that don't change after construction

### NestJS patterns
- All business logic lives in services, not controllers
- Controllers are thin: validate input (via DTOs), call service, return result
- Never inject a repository directly into a controller
- Use `@CurrentUser()` decorator to get the authenticated user — never read from `request.user` directly

### Error handling
- Every caught error must be logged with context: `this.logger.error({ job_id, user_id, error: err.message }, 'Description of what failed')`
- Never swallow errors silently
- Use NestJS built-in exceptions (`NotFoundException`, `BadRequestException`, etc.) — the global filter handles formatting

### Logging
- **No `console.log`** anywhere in production code. Use `this.logger` (pino via nestjs-pino)
- Log at the right level: `debug` for verbose, `info` for state changes, `warn` for recoverable issues, `error` for failures
- Never log PII: mask phone numbers, never log bank account numbers, never log OTPs

### API responses
Every response must match the envelope type:
```typescript
interface ApiResponse<T> {
  data: T | null;
  error: ApiError | null;
  meta: PaginationMeta | null;
}
```
The global exception filter handles error formatting. Services throw exceptions; they don't format error responses.

---

## 7. Testing Requirements

### PE1 (Backend Core)
- All endpoints: at least 1 integration test (using real Postgres + Redis)
- All state machines (job status transitions): unit tests for every valid and invalid transition
- Matching algorithm: unit tests with fixture data
- Auth (OTP + JWT): integration tests covering rate limiting, expiry, revocation

### PE2 (Payments + Chat)
- Razorpay webhook: unit test with mocked HMAC verification
- Escrow state transitions: unit tests for every payment status change
- Chat: integration tests for message delivery and read receipts

### PE3 (Mobile)
- API client functions: unit tests with mocked HTTP
- Navigation flows: E2E tests (Detox) for critical paths (onboarding, job posting, payment)

### Running tests
```bash
pnpm test                    # All unit tests across all packages
pnpm test:e2e                # Integration tests (needs running DB + Redis)
pnpm --filter api test       # API unit tests only
pnpm --filter api test:e2e   # API integration tests only
```

---

## 8. Deployment Rules

1. **Nothing goes to production without passing CI** — lint + type-check + unit tests + integration tests
2. **No deployments on Fridays** (documented in the README, enforced by peer pressure)
3. **Database migrations run automatically** on deploy — TypeORM runs pending migrations on startup
4. **Rollback plan:** Keep previous Docker image tagged. `docker compose up -d --no-deps` with old tag rolls back in 30 seconds.
5. **All secrets come from AWS Secrets Manager** — never hardcode, never commit `.env.production`

---

*This document is maintained by PE1. Propose changes via PR. Last updated: June 2026.*
