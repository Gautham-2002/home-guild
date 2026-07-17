import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import type {
  ApiResponse,
  JobSummaryDto,
  BidDto,
  Urgency,
} from '@kaamwala/shared-types';
import { DEFAULT_PAGE_SIZE } from '@kaamwala/shared-constants';

import { apiClient } from '../client';

// ── Customer: post a job ──────────────────────────────────────────────────────

export interface PostJobParams {
  category_id: string;
  description: string;
  urgency: Urgency;
  photos: string[];        // s3_keys after upload
  address_text: string;
  locality: string;
  pincode: string;
  lat: number;
  lng: number;
  budget_min: number | null;
  budget_max: number | null;
}

export function usePostJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: PostJobParams) => {
      const { data } = await apiClient.post<ApiResponse<JobSummaryDto>>('/jobs', params);
      if (data.error) throw new Error(data.error.message);
      return data.data!;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-jobs'] });
    },
  });
}

// ── Customer: my jobs ─────────────────────────────────────────────────────────

export function useMyJobs(filters?: { status?: string; limit?: number }) {
  return useQuery({
    queryKey: ['my-jobs', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.status) params.set('status', filters.status);
      if (filters?.limit) params.set('limit', String(filters.limit));

      const { data } = await apiClient.get<ApiResponse<JobSummaryDto[]>>(
        `/jobs/mine?${params}`,
      );
      if (data.error) throw new Error(data.error.message);
      return data;
    },
  });
}

// ── Customer: single job detail ───────────────────────────────────────────────

export function useJobDetail(jobId: string) {
  return useQuery({
    queryKey: ['job', jobId],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<JobSummaryDto>>(`/jobs/${jobId}`);
      if (data.error) throw new Error(data.error.message);
      return data.data!;
    },
    enabled: !!jobId,
  });
}

// ── Customer: bids on a job ───────────────────────────────────────────────────

export function useJobBids(jobId: string) {
  return useQuery({
    queryKey: ['job-bids', jobId],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<BidDto[]>>(
        `/jobs/${jobId}/bids`,
      );
      if (data.error) throw new Error(data.error.message);
      return data.data ?? [];
    },
    enabled: !!jobId,
    refetchInterval: 15_000, // Poll every 15s while customer is viewing bids
  });
}

// ── Customer: accept a bid ────────────────────────────────────────────────────

interface AcceptBidResult {
  razorpay_order_id: string;
  razorpay_key_id: string;
  amount: number;
}

export function useAcceptBid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ jobId, bidId }: { jobId: string; bidId: string }) => {
      const { data } = await apiClient.post<ApiResponse<AcceptBidResult>>(
        `/jobs/${jobId}/bids/${bidId}/accept`,
      );
      if (data.error) throw new Error(data.error.message);
      return data.data!;
    },
    onSuccess: (_data, { jobId }) => {
      qc.invalidateQueries({ queryKey: ['job', jobId] });
      qc.invalidateQueries({ queryKey: ['my-jobs'] });
    },
  });
}

// ── Customer: mark job complete ───────────────────────────────────────────────

export function useCompleteJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (jobId: string) => {
      const { data } = await apiClient.post<ApiResponse<JobSummaryDto>>(
        `/jobs/${jobId}/complete`,
      );
      if (data.error) throw new Error(data.error.message);
      return data.data!;
    },
    onSuccess: (_data, jobId) => {
      qc.invalidateQueries({ queryKey: ['job', jobId] });
      qc.invalidateQueries({ queryKey: ['my-jobs'] });
    },
  });
}

// ── Worker: job feed (infinite scroll) ───────────────────────────────────────

export function useInfiniteJobFeed() {
  return useInfiniteQuery({
    queryKey: ['worker-job-feed'],
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({ limit: String(DEFAULT_PAGE_SIZE) });
      if (pageParam) params.set('cursor', pageParam);

      const { data } = await apiClient.get<ApiResponse<JobSummaryDto[]>>(
        `/workers/jobs?${params}`,
      );
      if (data.error) throw new Error(data.error.message);
      return data;
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.meta?.has_more ? (lastPage.meta.cursor ?? undefined) : undefined,
  });
}

// ── Worker: submit bid ────────────────────────────────────────────────────────

interface SubmitBidParams {
  job_id: string;
  amount: number;
  note?: string;
  eta_minutes?: number;
}

export function useSubmitBid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ job_id, ...params }: SubmitBidParams) => {
      const { data } = await apiClient.post<ApiResponse<BidDto>>(
        `/workers/jobs/${job_id}/bids`,
        params,
      );
      if (data.error) throw new Error(data.error.message);
      return data.data!;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['worker-job-feed'] });
      qc.invalidateQueries({ queryKey: ['worker-my-bids'] });
    },
  });
}

// ── Worker: my bids ───────────────────────────────────────────────────────────

export function useWorkerMyBids() {
  return useQuery({
    queryKey: ['worker-my-bids'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<BidDto[]>>('/workers/bids/mine');
      if (data.error) throw new Error(data.error.message);
      return data.data ?? [];
    },
  });
}
