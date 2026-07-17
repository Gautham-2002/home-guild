/**
 * @package @kaamwala/shared-constants
 *
 * Runtime constants shared across backend and mobile.
 * No TypeScript types — only plain JS values.
 */

// OTP config
export const OTP_TTL_SECONDS = 600; // 10 minutes
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RATE_LIMIT_HOUR = 3; // Max OTP sends per phone per hour

// Auth token config
export const ACCESS_TOKEN_TTL = "15m";
export const REFRESH_TOKEN_TTL = "30d";
export const REFRESH_TOKEN_TTL_SEC = 30 * 24 * 3600;

// Job config
export const JOB_DEFAULT_EXPIRY_HOURS = 24;
export const JOB_EXPIRY_CHECK_CRON = "*/15 * * * *"; // Every 15 minutes
export const JOB_FEED_MAX_RESULTS = 50;
export const JOB_FEED_CANDIDATE_POOL = 100;

// Pagination
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

// Review dispute window (after job completion)
export const DISPUTE_WINDOW_HOURS = 24;
export const REVIEW_WINDOW_HOURS = 72; // 3 days to leave a review

// Worker config
export const DEFAULT_SERVICE_RADIUS_KM = 10;
export const MAX_PORTFOLIO_PHOTOS = 10;
export const MAX_BID_NOTE_LENGTH = 500;

// KYC
export const KYC_HYPERVERGE_WORKFLOW = "aadhaar_selfie_match";

// Razorpay webhook path (raw body parser must be registered on this path)
export const RAZORPAY_WEBHOOK_PATH = "/v1/payments/webhook";

// Queue names (BullMQ)
export const QUEUE_JOB_EXPIRY = "job-expiry";
export const QUEUE_NOTIFICATIONS = "notifications";
export const QUEUE_KYC_CALLBACK = "kyc-callback";
export const QUEUE_PAYOUT = "payout";
