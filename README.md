# KaamWala — Hyperlocal Worker Marketplace

> Connecting customers with skilled workers in Telangana, Andhra Pradesh, and beyond.

---

## Monorepo Structure

```
kaamwala/
├── apps/
│   ├── api/            # NestJS backend  — PE1 + PE2
│   ├── customer-app/   # React Native    — PE3
│   ├── worker-app/     # React Native    — PE3
│   └── admin/          # Next.js admin   — PE1 (Week 12-13)
├── packages/
│   ├── shared-types/       # Shared TypeScript types (DTOs, enums)
│   ├── shared-constants/   # Shared runtime constants
│   └── eslint-config/      # Shared ESLint config
├── infrastructure/         # Terraform (AWS)
├── docs/                   # Architecture & design docs
└── .github/workflows/      # CI/CD
```

## Quick Start

### Prerequisites

- Node.js 22 (`nvm use`)
- pnpm 9+ (`npm install -g pnpm`)
- Docker

### First-time Setup

```bash
# 1. Clone and install
git clone git@github.com:kaamwala/kaamwala.git
cd kaamwala
nvm use
pnpm install

# 2. Start local Postgres + Redis
docker compose -f docker-compose.dev.yml up -d

# 3. Configure environment
cp apps/api/.env.example apps/api/.env.local
# Edit apps/api/.env.local — minimum required:
#   DATABASE_URL=postgresql://kaamwala:kaamwala@localhost:5432/kaamwala
#   REDIS_URL=redis://localhost:6379
#   JWT_SECRET=<any-string-for-local>
#   JWT_REFRESH_SECRET=<any-other-string-for-local>

# 4. Run database migrations
pnpm --filter api run migration:run

# 5. Start the API
pnpm --filter api run dev
# API available at: http://localhost:3000
# Swagger docs at:  http://localhost:3000/docs
# Health check at:  http://localhost:3000/health
```

### Running Tests

```bash
# Unit tests
pnpm test

# Unit tests with coverage
pnpm --filter api test:cov

# Integration tests (requires running DB + Redis)
pnpm --filter api test:e2e
```

## Engineers

| Role    | Owns                                                             |
| ------- | ---------------------------------------------------------------- |
| **PE1** | Foundation, Auth, Jobs, Bids, Reviews, Notifications, KYC, Admin |
| **PE2** | Payments (Razorpay), Chat (Socket.IO), Media (S3)                |
| **PE3** | Customer App, Worker App (React Native)                          |

## Key Documents

| Document                                   | Purpose                                    |
| ------------------------------------------ | ------------------------------------------ |
| `docs/KaamWala_Doc1_MVP_Architecture.md`   | Technical architecture + schema            |
| `docs/KaamWala_Doc2_Scale_Architecture.md` | Scaling strategy                           |
| `docs/KaamWala_FullScope_PRD_v2.md`        | Full product requirements                  |
| `docs/KaamWala_Master_Dev_Plan.md`         | 16-week development plan                   |
| `docs/KaamWala_PE1_Briefing.md`            | PE1 detailed task briefing                 |
| `CONTRIBUTING.md`                          | Code standards, branching, migration rules |

## API Reference

Once the API is running locally, visit `http://localhost:3000/docs` for the interactive Swagger UI.

For PE3 mock server:

```bash
# After running the API once (generates openapi.yaml)
npx @stoplight/prism-cli mock ./openapi.yaml --port 4010
```

---

_KaamWala MVP — June 2026_
