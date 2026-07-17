/**
 * @package @kaamwala/shared-types
 *
 * Single source of truth for all TypeScript enums, DTOs, and interfaces
 * shared between the NestJS backend (PE1/PE2) and the React Native app (PE3).
 *
 * Rules:
 * - No runtime dependencies — pure TypeScript types only
 * - No NestJS decorators here — this package must be importable by mobile
 * - Any change here is a breaking change for both backend AND mobile
 *   → requires coordination across PE1, PE2, PE3 before merging
 */

// ============================================================
// ENUMS
// ============================================================

export enum UserRole {
  CUSTOMER = "customer",
  WORKER = "worker",
  ADMIN = "admin",
}

export enum Language {
  EN = "en",
  TE = "te",
  HI = "hi",
}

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

export enum BidStatus {
  PENDING = "pending",
  ACCEPTED = "accepted",
  REJECTED = "rejected",
  WITHDRAWN = "withdrawn",
}

export enum Urgency {
  ASAP = "asap",
  TODAY = "today",
  THIS_WEEK = "this_week",
  FLEXIBLE = "flexible",
}

export enum PreferredTime {
  MORNING = "morning",
  AFTERNOON = "afternoon",
  EVENING = "evening",
}

export enum KycStatus {
  PENDING = "pending",
  IN_REVIEW = "in_review",
  APPROVED = "approved",
  REJECTED = "rejected",
}

export enum PaymentStatus {
  PENDING = "pending",
  CAPTURED = "captured",
  PAYOUT_PENDING = "payout_pending",
  PAID_OUT = "paid_out",
  REFUNDED = "refunded",
  PARTIALLY_REFUNDED = "partially_refunded",
  FAILED = "failed",
}

export enum PayoutAccountType {
  BANK = "bank",
  UPI = "upi",
}

export enum MessageType {
  TEXT = "text",
  PHOTO = "photo",
  SYSTEM = "system",
}

export enum NotificationChannel {
  PUSH = "push",
  SMS = "sms",
  IN_APP = "in_app",
}

export enum NotificationStatus {
  SENT = "sent",
  DELIVERED = "delivered",
  FAILED = "failed",
}

export enum DisputeStatus {
  OPEN = "open",
  IN_REVIEW = "in_review",
  RESOLVED = "resolved",
  CLOSED = "closed",
}

export enum DisputeResolution {
  FULL_REFUND = "full_refund",
  PARTIAL_REFUND = "partial_refund",
  NO_ACTION = "no_action",
}

export enum KycRequestStatus {
  INITIATED = "initiated",
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
  EXPIRED = "expired",
}

// ============================================================
// JOB STATE MACHINE
// Used by jobs.service.ts to enforce valid transitions.
// ============================================================

export const VALID_JOB_TRANSITIONS: Record<JobStatus, JobStatus[]> = {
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
  [JobStatus.COMPLETED]: [JobStatus.DISPUTED], // 24-hour dispute window
  [JobStatus.DISPUTED]: [], // Terminal — ops resolves manually
  [JobStatus.CANCELLED]: [],
  [JobStatus.EXPIRED]: [],
};

// ============================================================
// API RESPONSE ENVELOPE
// Every API response wraps its payload in this shape.
// PE3: type ALL fetch calls with ApiResponse<YourDataType>
// ============================================================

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

// ============================================================
// NOTIFICATION EVENT TYPES
// Used for deep-link routing in mobile and BullMQ job names.
// ============================================================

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
  JOB_EXPIRED = "job_expired",
}

// ============================================================
// NOTIFICATION PAYLOAD SHAPES
// data field in notification_log and FCM payload
// ============================================================

export interface BidReceivedPayload {
  event: NotificationEventType.BID_RECEIVED;
  job_id: string;
  bid_id: string;
  worker_name: string;
  amount: number;
}

export interface JobMatchedPayload {
  event: NotificationEventType.JOB_MATCHED;
  job_id: string;
  worker_name: string;
  chat_room_id: string;
}

export interface ChatMessagePayload {
  event: NotificationEventType.CHAT_MESSAGE;
  room_id: string;
  job_id: string;
  sender_name: string;
}

export interface PayoutCompletedPayload {
  event: NotificationEventType.PAYOUT_COMPLETED;
  job_id: string;
  amount: number;
}

export type NotificationPayload =
  | BidReceivedPayload
  | JobMatchedPayload
  | ChatMessagePayload
  | PayoutCompletedPayload
  | { event: NotificationEventType; job_id?: string };

// ============================================================
// SHARED DOMAIN TYPES
// Minimal shapes used across both backend and mobile.
// Full entity shapes live in backend entities; these are
// the "over-the-wire" types PE3 uses.
// ============================================================

export interface CategoryDto {
  id: string;
  slug: string;
  name_en: string;
  name_te: string | null;
  name_hi: string | null;
  icon: string | null;
}

export interface UserDto {
  id: string;
  phone: string;
  role: UserRole;
  name: string | null;
  language: Language;
  is_active: boolean;
}

export interface WorkerPublicDto {
  id: string;
  name: string | null;
  bio: string | null;
  years_experience: number | null;
  avg_rating: number | null;
  total_reviews: number;
  total_jobs_completed: number;
  kyc_status: KycStatus;
  is_available: boolean;
  city: string | null;
  categories: CategoryDto[];
  portfolio_photos: PortfolioPhotoDto[];
}

export interface PortfolioPhotoDto {
  id: string;
  s3_key: string;
  thumbnail_key: string | null;
  caption: string | null;
  sort_order: number;
}

export interface JobSummaryDto {
  id: string;
  status: JobStatus;
  category: CategoryDto;
  description: string;
  locality: string | null;
  urgency: Urgency;
  budget_min: number | null;
  budget_max: number | null;
  bid_count: number;
  created_at: string;
  expires_at: string;
}

export interface BidDto {
  id: string;
  worker_id: string;
  amount: number;
  note: string | null;
  status: BidStatus;
  eta_minutes: number | null;
  created_at: string;
}

export interface AuthTokensDto {
  access_token: string;
  refresh_token: string;
  user: UserDto;
}
