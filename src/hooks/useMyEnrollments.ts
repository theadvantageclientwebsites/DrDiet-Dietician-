/**
 * useMyEnrollments
 * ─────────────────────────────────────────────────────────────────────────────
 * React Query hook for GET /intern/courses/my-enrollments
 * Returns the intern's enrolled courses with lesson progress merged in.
 */
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { internService } from '@/services/api/intern.service'
import { isDevToken } from '@/lib/devToken'
import type { MyEnrollmentsParams, MyEnrollmentsPagination, InternEnrollmentStatus } from '@/types'

export const MY_ENROLLMENTS_LIMIT = 10

const FALLBACK_PAGINATION: MyEnrollmentsPagination = {
  page: 1, limit: MY_ENROLLMENTS_LIMIT, totalItems: 0, totalPages: 1,
}

export const myEnrollmentsKey = (params: MyEnrollmentsParams) =>
  ['intern', 'my-enrollments', params] as const

export interface UseMyEnrollmentsOptions {
  page?:   number
  status?: InternEnrollmentStatus | ''
  limit?:  number
}

export function useMyEnrollments({
  page   = 1,
  status = '',
  limit  = MY_ENROLLMENTS_LIMIT,
}: UseMyEnrollmentsOptions = {}) {
  const params: MyEnrollmentsParams = {
    page,
    limit,
    ...(status && { status }),
  }

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey:        myEnrollmentsKey(params),
    queryFn:         () => internService.getMyEnrollments(params),
    placeholderData: keepPreviousData,
    staleTime:       1000 * 60,
    retry:           1,
    enabled:         !isDevToken(),   // skip API when using dev fake token
  })

  return {
    enrollments: data?.data?.items      ?? [],
    pagination:  data?.data?.pagination ?? FALLBACK_PAGINATION,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  }
}
