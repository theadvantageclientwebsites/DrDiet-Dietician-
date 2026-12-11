/**
 * useInternCertifications — GET /intern/certifications (paginated)
 * useInternCertificationDetail — GET /intern/certifications/:id
 */
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { internService } from '@/services/api/intern.service'
import { isDevToken } from '@/lib/devToken'
import type { InternCertificationsParams, InternCertificationsPagination } from '@/types'

export const CERTS_LIMIT = 12

const FALLBACK_PAGINATION: InternCertificationsPagination = {
  page: 1, limit: CERTS_LIMIT, totalItems: 0, totalPages: 1,
}

export const certListKey = (params: InternCertificationsParams) =>
  ['intern', 'certifications', params] as const

export const certDetailKey = (id: string) =>
  ['intern', 'certification', id] as const

export function useInternCertifications(page = 1, limit = CERTS_LIMIT) {
  const params: InternCertificationsParams = { page, limit }

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey:        certListKey(params),
    queryFn:         () => internService.getCertifications(params),
    placeholderData: keepPreviousData,
    staleTime:       1000 * 60 * 5,  // 5 min — certs rarely change
    retry:           1,
    enabled:         !isDevToken(),
  })

  // Defensive: data.data may be paginated object OR legacy array — handle both
  const raw = data?.data
  const items = raw && typeof raw === 'object' && 'items' in raw && Array.isArray(raw.items)
    ? raw.items
    : Array.isArray(raw) ? raw : []

  const pagination = raw && typeof raw === 'object' && 'pagination' in raw
    ? (raw.pagination as InternCertificationsPagination)
    : FALLBACK_PAGINATION

  return { certs: items, pagination, isLoading, isFetching, isError, error, refetch }
}

export function useInternCertificationDetail(id: string | null) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey:  certDetailKey(id ?? ''),
    queryFn:   () => internService.getCertificationById(id!),
    enabled:   !!id && !isDevToken(),
    staleTime: 1000 * 60 * 10,
    retry:     1,
  })

  return {
    cert:      data?.data ?? null,
    isLoading,
    isError,
    error,
    refetch,
  }
}
