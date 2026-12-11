/**
 * useCourseProgress
 * ─────────────────────────────────────────────────────────────────────────────
 * React Query hook for GET /intern/courses/:courseId/progress
 * Returns full course content (lessons + videoUrl + fileUrl) with
 * per-lesson completion status merged in. Used by CourseDetailPage.
 *
 * Returns 400 from backend if intern is not enrolled — handled gracefully.
 */
import { useQuery } from '@tanstack/react-query'
import { internService } from '@/services/api/intern.service'
import { isDevToken } from '@/lib/devToken'

export const courseProgressKey = (courseId: string) =>
  ['intern', 'course-progress', courseId] as const

export function useCourseProgress(courseId: string | undefined) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey:  courseProgressKey(courseId ?? ''),
    queryFn:   () => internService.getCourseProgress(courseId!),
    enabled:   !!courseId && !isDevToken(),   // skip if no id or dev fake token
    staleTime: 1000 * 30,
    retry:     1,
  })

  return {
    enrollment: data?.data ?? null,
    course:     data?.data?.course ?? null,
    lessons:    data?.data?.course?.lessons ?? [],
    isLoading,
    isError,
    error,
    refetch,
  }
}
