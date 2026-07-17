import { useQuery } from '@tanstack/react-query';
import type { ApiResponse, CategoryDto } from '@kaamwala/shared-types';

import { apiClient } from '../client';

export const CATEGORIES_QUERY_KEY = ['categories'] as const;

export function useCategories() {
  return useQuery({
    queryKey: CATEGORIES_QUERY_KEY,
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<CategoryDto[]>>('/categories');
      if (data.error) throw new Error(data.error.message);
      return data.data ?? [];
    },
    staleTime: 10 * 60 * 1000, // Categories rarely change — 10 min cache
  });
}
