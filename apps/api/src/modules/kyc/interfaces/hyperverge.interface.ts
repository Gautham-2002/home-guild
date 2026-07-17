export interface HyperVergeSessionResponse {
  transactionId: string;
  token: string;
}

export interface HyperVergeWebhookPayload {
  transactionId: string;
  /** "auto_approved" | "manual_review" | "auto_declined" | "expired" */
  status: string;
  rejectionReason?: string;
  details?: Record<string, unknown>;
}
