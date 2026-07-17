# Pending Manual Setup

> This file tracks all items that require credentials, external accounts, or human action.
> PE1 updates this file whenever a blocker is encountered.
> Work proceeds assuming these will be filled in — nothing waits on them.

---

## AWS / Infrastructure

| Item                  | What to do                                                                                      | Where it's used                          |
| --------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------- |
| AWS credentials       | Configure `~/.aws/credentials` or set `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY` env vars    | `terraform apply`, CI/CD deploy job      |
| Run `terraform apply` | `cd infrastructure && terraform init && terraform apply`                                        | Provisions RDS, Redis, EC2, ALB, S3, ECR |
| JWT secret            | `openssl rand -base64 64` → paste into AWS Secrets Manager: `kaamwala/staging/jwt-secret`       | Auth token signing                       |
| JWT refresh secret    | `openssl rand -base64 64` → paste into `kaamwala/staging/jwt-refresh-secret`                    | Refresh token signing                    |
| AES encryption key    | `openssl rand -hex 32` → paste into `kaamwala/staging/aes-encryption-key`                       | PII encryption                           |
| DB password           | Set a strong password in `kaamwala/staging/db-password` (same value used in `terraform.tfvars`) | RDS connection                           |
| DNS                   | Point `api.kaamwala.in` A record → ALB DNS name (from `terraform output`)                       | HTTPS API URL                            |

---

## Third-party Accounts

| Service        | What to do                                                                                                                      | Where it's used             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| MSG91          | Create account → get API key + template ID → paste into `kaamwala/staging/msg91-api-key` + update `MSG91_TEMPLATE_ID` in `.env` | OTP SMS delivery            |
| HyperVerge     | Create account → get App ID + App Key → paste into `kaamwala/staging/hyperverge-app-id` and `hyperverge-app-key`                | KYC verification (Week 3)   |
| Razorpay       | PE2 handles — needs business account approval                                                                                   | Payments (Week 4-6)         |
| Firebase (FCM) | Create Firebase project → download service account JSON → set `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY`           | Push notifications (Week 8) |
| Sentry         | Create project → get DSN → paste into `kaamwala/staging/sentry-dsn`                                                             | Error monitoring            |

---

## Local Dev (for each engineer)

| Item                      | Command                                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Fill local env file       | `cp apps/api/.env.example apps/api/.env.local` then edit                                                                       |
| Start local DB + Redis    | `docker compose -f docker-compose.dev.yml up -d`                                                                               |
| **Build shared packages** | `pnpm --filter @kaamwala/shared-types build && pnpm --filter @kaamwala/shared-constants build` (required before API starts)    |
| Run migrations            | `pnpm --filter api run migration:run`                                                                                          |
| Confirm migrations ran    | `psql $DATABASE_URL -c "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename"` — should show 16 tables |
| Start dev server          | `pnpm --filter api dev` (or `pnpm dev` from repo root via Turborepo)                                                           |

---

## CI/CD Secrets (GitHub Actions)

Add these in GitHub → Settings → Secrets and Variables → Actions:

| Secret                  | Value                                      |
| ----------------------- | ------------------------------------------ |
| `AWS_ACCESS_KEY_ID`     | IAM user with ECR push + SSM permissions   |
| `AWS_SECRET_ACCESS_KEY` | Corresponding secret key                   |
| `EC2_INSTANCE_ID`       | From `terraform output` after provisioning |

---

_Last updated: June 2026 — PE1_
