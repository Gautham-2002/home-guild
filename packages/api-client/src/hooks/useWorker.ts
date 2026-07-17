import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  ApiResponse,
  WorkerPublicDto,
} from '@kaamwala/shared-types';

import { apiClient } from '../client';

// ── Worker profile (public) ───────────────────────────────────────────────────

export function useWorkerProfile(workerId: string) {
  return useQuery({
    queryKey: ['worker', workerId],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<WorkerPublicDto>>(
        `/workers/${workerId}`,
      );
      if (data.error) throw new Error(data.error.message);
      return data.data!;
    },
    enabled: !!workerId,
  });
}

// ── Browse workers (customer) ─────────────────────────────────────────────────

export interface BrowseWorkersFilters {
  category_id?: string;
  city?: string;
  is_available?: boolean;
  cursor?: string;
  limit?: number;
}

export function useBrowseWorkers(filters: BrowseWorkersFilters = {}) {
  return useQuery({
    queryKey: ['workers', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.category_id) params.set('category_id', filters.category_id);
      if (filters.city) params.set('city', filters.city);
      if (filters.is_available !== undefined)
        params.set('is_available', String(filters.is_available));
      if (filters.cursor) params.set('cursor', filters.cursor);
      if (filters.limit) params.set('limit', String(filters.limit));

      const { data } = await apiClient.get<ApiResponse<WorkerPublicDto[]>>(
        `/workers?${params}`,
      );
      if (data.error) throw new Error(data.error.message);
      return data;
    },
  });
}

// ── Worker: toggle availability ───────────────────────────────────────────────

export function useToggleAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (is_available: boolean) => {
      const { data } = await apiClient.patch<ApiResponse<{ is_available: boolean }>>(
        '/workers/availability',
        { is_available },
      );
      if (data.error) throw new Error(data.error.message);
      return data.data!;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['worker-profile-me'] });
    },
  });
}

// ── Worker: mark job started ──────────────────────────────────────────────────

export function useMarkJobStarted() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (jobId: string) => {
      const { data } = await apiClient.post<ApiResponse<unknown>>(
        `/workers/jobs/${jobId}/start`,
      );
      if (data.error) throw new Error(data.error.message);
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['worker-active-jobs'] });
    },
  });
}

// ── Worker: mark job completed ────────────────────────────────────────────────

export function useMarkJobCompleted() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (jobId: string) => {
      const { data } = await apiClient.post<ApiResponse<unknown>>(
        `/workers/jobs/${jobId}/complete`,
      );
      if (data.error) throw new Error(data.error.message);
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['worker-active-jobs'] });
    },
  });
}
