/**
 * useInternEbooks      — GET /intern/ebooks (paginated + filterable)
 * useInternEbookDetail — GET /intern/ebooks/:id (includes fileUrl)
 */
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { internService } from '@/services/api/intern.service'
import { isDevToken } from '@/lib/devToken'
import type { InternEbooksParams, InternEbooksPagination } from '@/types'

export const EBOOKS_LIMIT = 12

const FALLBACK_PAGINATION: InternEbooksPagination = {
  page: 1, limit: EBOOKS_LIMIT, totalItems: 0, totalPages: 1,
}

export const ebookListKey = (params: InternEbooksParams) =>
  ['intern', 'ebooks', params] as const

export const ebookDetailKey = (id: string) =>
  ['intern', 'ebook', id] as const

export interface UseInternEbooksOptions {
  page?:     number
  search?:   string
  category?: string
  isFree?:   boolean | ''
  language?: string
  limit?:    number
}

export function useInternEbooks({
  page     = 1,
  search   = '',
  category = '',
  isFree   = '',
  language = '',
  limit    = EBOOKS_LIMIT,
}: UseInternEbooksOptions = {}) {
  const params: InternEbooksParams = {
    page,
    limit,
    ...(search.trim()   && { search:   search.trim() }),
    ...(category.trim() && { category: category.trim() }),
    ...(language.trim() && { language: language.trim() }),
    ...(isFree !== ''   && { isFree:   isFree as boolean }),
  }

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey:        ebookListKey(params),
    queryFn:         () => internService.getEbooks(params),
    placeholderData: keepPreviousData,
    staleTime:       1000 * 60 * 5,
    retry:           1,
    enabled:         !isDevToken(),
  })

  const raw   = data?.data
  const items = raw && typeof raw === 'object' && 'items' in raw && Array.isArray(raw.items)
    ? raw.items
    : []

  const pagination = raw && typeof raw === 'object' && 'pagination' in raw
    ? (raw.pagination as InternEbooksPagination)
    : FALLBACK_PAGINATION

  return { ebooks: items, pagination, isLoading, isFetching, isError, error, refetch }
}

export function useInternEbookDetail(id: string | null) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey:  ebookDetailKey(id ?? ''),
    queryFn:   () => internService.getEbookById(id!),
    enabled:   !!id && !isDevToken(),
    staleTime: 1000 * 60 * 10,
    retry:     1,
  })

  return { ebook: data?.data ?? null, isLoading, isError, error, refetch }
}
