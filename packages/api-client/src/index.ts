/**
 * @package @kaamwala/api-client
 *
 * Shared API client for KaamWala apps.
 * Built on Axios + React Query + MMKV.
 *
 * Quick start:
 *   1. Wrap your app in <QueryClientProvider>
 *   2. Call setNavigateToAuth(() => router.replace('/(auth)')) in root layout
 *   3. Import hooks: import { useSendOtp, usePostJob } from '@kaamwala/api-client'
 */

// Core client
export { apiClient, createApiClient } from './client';

// Storage
export {
  storage,
  StorageKeys,
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
} from './storage';

// Navigation helper (call setNavigateToAuth in root layout)
export { setNavigateToAuth, navigateToAuth } from './navigation';

// Auth hooks
export { useSendOtp, useVerifyOtp, useLogout } from './hooks/useAuth';

// Category hooks
export { useCategories, CATEGORIES_QUERY_KEY } from './hooks/useCategories';

// Job hooks
export {
  usePostJob,
  useMyJobs,
  useJobDetail,
  useJobBids,
  useAcceptBid,
  useCompleteJob,
  useInfiniteJobFeed,
  useSubmitBid,
  useWorkerMyBids,
} from './hooks/useJobs';
export type { PostJobParams } from './hooks/useJobs';

// Worker hooks
export {
  useWorkerProfile,
  useBrowseWorkers,
  useToggleAvailability,
  useMarkJobStarted,
  useMarkJobCompleted,
} from './hooks/useWorker';
export type { BrowseWorkersFilters } from './hooks/useWorker';

// Socket
export { useSocketStore } from './hooks/useSocket';
