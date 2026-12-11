/**
 * useMarkLessonComplete
 * ─────────────────────────────────────────────────────────────────────────────
 * Mutation for PATCH /intern/courses/:courseId/lessons/:lessonId/complete
 *
 * Real API response shape:
 *   { lessonId, isCompleted, progress, status }
 *
 * On success:
 *   - Invalidates course-progress cache (sidebar ticks refresh)
 *   - Invalidates my-enrollments cache (ClassesPage progress bar updates)
 *   - Calls onSuccess(data) for instant optimistic UI in CourseDetailPage
 *
 * On error: error toast with backend message
 */
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { internService } from '@/services/api/intern.service'
import { useToast } from '@/components/ui/toast'
import { courseProgressKey } from '@/hooks/useCourseProgress'
import type { MarkLessonCompleteResponse } from '@/types'

function getMsg(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { message?: string } } }
  return e?.response?.data?.message ?? fallback
}

export function useMarkLessonComplete(
  courseId: string | undefined,
  onSuccess?: (data: MarkLessonCompleteResponse) => void,
) {
  const { toast } = useToast()
  const qc        = useQueryClient()

  return useMutation({
    mutationFn: (lessonId: string) => {
      if (!courseId) return Promise.reject(new Error('courseId is required'))
      return internService.markLessonComplete(courseId, lessonId)
    },

    onSuccess: (res) => {
      if (courseId) {
        qc.invalidateQueries({ queryKey: courseProgressKey(courseId) })
        qc.invalidateQueries({ queryKey: ['intern', 'my-enrollments'] })
        qc.invalidateQueries({ queryKey: ['intern', 'courses'] })
      }
      onSuccess?.(res.data)
    },

    onError: (err) => {
      toast({
        variant:     'error',
        title:       'Could not mark lesson complete',
        description: getMsg(err, 'Please try again.'),
      })
    },
  })
}
