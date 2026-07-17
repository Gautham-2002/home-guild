# PE3 Mobile Dev Setup Guide

## First-time setup

```bash
# 1. Install all workspace dependencies (run from monorepo root)
pnpm install

# 2. Start mock API (run from monorepo root)
docker compose -f docker-compose.dev.yml up -d
cp apps/api/.env.example apps/api/.env.local
# Fill in DATABASE_URL, REDIS_URL, JWT_SECRET, JWT_REFRESH_SECRET
pnpm --filter api run migration:run
pnpm --filter api run dev        # starts API + generates openapi.yaml

# 3. Start Prism mock server (in a separate terminal)
npx @stoplight/prism-cli mock ./openapi.yaml --port 4010 --dynamic

# 4. Verify Prism is working
curl -X POST http://localhost:4010/v1/auth/otp/send \
  -H "Content-Type: application/json" \
  -d '{"phone": "+919876543210"}'
# Should return: { "data": { "message": "OTP sent" }, "error": null, "meta": null }
```

## Running the apps

```bash
# Customer App
pnpm --filter customer-app start
# or with specific platform:
pnpm --filter customer-app android
pnpm --filter customer-app ios

# Worker App
pnpm --filter worker-app start
pnpm --filter worker-app android
pnpm --filter worker-app ios
```

## Switching from Prism to real API

When PE1/PE2 marks an endpoint as live on staging:

1. Set `EXPO_PUBLIC_API_URL=https://api-staging.kaamwala.in` in your `.env.local` inside the app directory
2. The `apiClient` in `packages/api-client/src/client.ts` will automatically use the staging URL
3. Leave Prism running for endpoints that aren't live yet

For progressive migration (switching one module at a time):
```typescript
// Example: auth endpoints are live, everything else uses Prism
// Create a separate staging client in packages/api-client/src/client.ts
export const authClient = axios.create({ baseURL: 'https://api-staging.kaamwala.in/v1' });
```

## Monorepo package map

| Package | Purpose | Owned by |
|---|---|---|
| `apps/customer-app` | Customer-facing React Native app | PE3 |
| `apps/worker-app` | Worker-facing React Native app | PE3 |
| `apps/admin` | Admin panel | PE1 (later) |
| `packages/ui` | Shared React Native component library | PE3 |
| `packages/api-client` | Axios client + React Query hooks + MMKV storage | PE3 |
| `packages/shared-types` | TypeScript types (enums, DTOs) | PE1 — do not modify without coordinating |
| `packages/shared-constants` | Runtime constants | PE1 — do not modify without coordinating |

## Week 1-2 deliverables checklist

- [x] `packages/ui/` — design tokens + 12 components
- [x] `packages/api-client/` — axios client, MMKV storage, hooks
- [x] `apps/customer-app/` — full navigation structure + all screen stubs
- [x] `apps/worker-app/` — full navigation structure + all screen stubs (including all 7 onboarding steps)
- [ ] Prism mock server running locally (do this manually — see step 3 above)
- [ ] Figma designs for all screens (founder sign-off required before Week 3 coding)

## Figma design checklist

### Customer App (11 screens)
- [ ] Phone entry screen
- [ ] OTP screen
- [ ] Home (category grid + recent jobs)
- [ ] Browse workers (list + filters)
- [ ] Worker profile (portfolio, reviews, rate)
- [ ] Post a job (form + photo upload)
- [ ] My Jobs (tabs: active / completed)
- [ ] Job detail — bidding view (list of bids)
- [ ] Job detail — matched view (chat button + complete button)
- [ ] Payment screen (Razorpay integration point)
- [ ] Review submission

### Worker App (9 screens)
- [ ] Onboarding steps 1-7 (7 screens)
- [ ] Home / Job feed (card list)
- [ ] Job detail — bid submission modal
- [ ] My Bids tab
- [ ] Active job screen (start + complete buttons)
- [ ] Earnings screen (chart + list)
- [ ] Chat screen
- [ ] Review submission
- [ ] Profile / Settings

## Design decisions (locked in Week 1)

| Decision | Choice | Rationale |
|---|---|---|
| Styling approach | StyleSheet API + theme tokens | Zero build overhead, bulletproof cross-Android |
| Navigation | expo-router (file-based) | Type-safe routing, deep links free |
| Server state | @tanstack/react-query | Caching, background refresh, optimistic updates |
| Client state | zustand | Minimal boilerplate, socket store |
| Storage | react-native-mmkv | Encrypted, synchronous, 30x faster than AsyncStorage |
| HTTP | axios | Interceptors for JWT auto-refresh |
| Brand primary | #2563EB (Blue) | Trust, reliability |
| Brand secondary | #16A34A (Green) | Success, money |

## Android emulator notes

- Primary test device: Pixel 6 API 33 (Android 13)
- Performance test device: Low-end (2GB RAM, API 30) — Redmi-like
- From AVD, `localhost` on your machine = `10.0.2.2` (already handled in `api-client/src/client.ts`)

## API contract questions

Post in `#api-contracts` Slack channel.
Never modify `packages/shared-types` or `packages/shared-constants` without PE1 coordination.
