/**
 * useInternCourses
 * ─────────────────────────────────────────────────────────────────────────────
 * React Query hook for GET /intern/courses
 * Returns paginated courses with per-intern eligibility & enrollment merged.
 */
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { internService } from '@/services/api/intern.service'
import { isDevToken } from '@/lib/devToken'
import type { InternCoursesParams, InternCoursesPagination } from '@/types'

export const INTERN_COURSES_LIMIT = 9   // 3-column grid looks best in multiples of 3

const FALLBACK_PAGINATION: InternCoursesPagination = {
  page: 1, limit: INTERN_COURSES_LIMIT, totalItems: 0, totalPages: 1,
}

export const internCoursesKey = (params: InternCoursesParams) =>
  ['intern', 'courses', params] as const

export interface UseInternCoursesOptions {
  page?:     number
  search?:   string
  category?: string
  limit?:    number
}

export function useInternCourses({
  page     = 1,
  search   = '',
  category = '',
  limit    = INTERN_COURSES_LIMIT,
}: UseInternCoursesOptions = {}) {
  const params: InternCoursesParams = {
    page,
    limit,
    ...(search.trim()   && { search:   search.trim() }),
    ...(category.trim() && { category: category.trim() }),
  }

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey:        internCoursesKey(params),
    queryFn:         () => internService.getCourses(params),
    placeholderData: keepPreviousData,
    staleTime:       1000 * 60 * 2,
    retry:           1,
    enabled:         !isDevToken(),   // skip API when using dev fake token
  })

  const items      = data?.data?.items      ?? []
  const pagination = data?.data?.pagination ?? FALLBACK_PAGINATION

  return {
    courses:    items,
    pagination,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  }
}
