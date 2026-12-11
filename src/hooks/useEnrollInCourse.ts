/**
 * useEnrollInCourse
 * ─────────────────────────────────────────────────────────────────────────────
 * Mutation hook for POST /intern/courses/:courseId/enroll
 *
 * On success:
 *  - Invalidates the courses list so the card updates to "Start Course"
 *  - Shows a success toast with the course title
 *  - Calls optional onSuccess(courseId) callback (e.g. to navigate)
 *
 * On error:
 *  - Surfaces the backend message (handles "Already enrolled" and
 *    "Minimum semester/year required" specifically)
 */
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { internService } from '@/services/api/intern.service'
import { useToast } from '@/components/ui/toast'
import { internCoursesKey, INTERN_COURSES_LIMIT } from '@/hooks/useInternCourses'

function getErrorMessage(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { message?: string } } }
  return e?.response?.data?.message ?? fallback
}

export function useEnrollInCourse(onSuccess?: (courseId: string) => void) {
  const { toast }  = useToast()
  const qc         = useQueryClient()

  return useMutation({
    mutationFn: (courseId: string) => internService.enrollInCourse(courseId),

    onSuccess: (res) => {
      const title = res.data?.course?.title ?? 'Course'

      toast({
        variant:     'success',
        title:       'Enrolled successfully',
        description: `You are now enrolled in "${title}". Good luck!`,
      })

      // Invalidate every cached variant of the courses list so all pages
      // (and the dashboard preview) reflect the new enrollment status.
      qc.invalidateQueries({ queryKey: ['intern', 'courses'] })

      // Also invalidate the dashboard courses query key (no params)
      qc.invalidateQueries({ queryKey: internCoursesKey({ page: 1, limit: INTERN_COURSES_LIMIT }) })

      onSuccess?.(res.data?.courseId)
    },

    onError: (err) => {
      const raw = getErrorMessage(err, '')

      // Map known backend messages to friendlier copy
      let description = raw
      if (!description) {
        description = 'Could not enroll. Please try again.'
      } else if (raw.toLowerCase().includes('already enrolled')) {
        description = 'You are already enrolled in this course.'
      } else if (raw.toLowerCase().includes('minimum semester')) {
        description = raw   // e.g. "Minimum semester 3 required"
      } else if (raw.toLowerCase().includes('minimum year')) {
        description = raw   // e.g. "Minimum year 2 required"
      }

      toast({
        variant:     'error',
        title:       'Enrollment failed',
        description,
      })
    },
  })
}
