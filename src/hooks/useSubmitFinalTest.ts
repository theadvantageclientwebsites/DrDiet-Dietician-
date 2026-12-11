/**
 * useSubmitFinalTest
 * ─────────────────────────────────────────────────────────────────────────────
 * Mutation for PATCH /intern/courses/:courseId/final-test
 * Body: { passed: boolean }
 *
 * Response: { courseId, passed, status, completedAt }
 *
 * Status transitions:
 *   passed=true  → COMPLETED
 *   passed=false → FAILED
 *
 * Known 400 errors:
 *   "passed field is required"
 *   "This course has no final test"
 *   "Complete all lessons before taking the final test"
 *
 * On success:
 *   - Invalidates course-progress, my-enrollments, courses list
 *   - Calls onSuccess(data) so the page can update local enrollment status
 *
 * On error: toast with backend message
 */
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { internService } from '@/services/api/intern.service'
import { useToast } from '@/components/ui/toast'
import { courseProgressKey } from '@/hooks/useCourseProgress'
import type { SubmitFinalTestResponse } from '@/types'

function getMsg(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { message?: string } } }
  return e?.response?.data?.message ?? fallback
}

export function useSubmitFinalTest(
  courseId: string | undefined,
  onSuccess?: (data: SubmitFinalTestResponse) => void,
) {
  const { toast } = useToast()
  const qc        = useQueryClient()

  return useMutation({
    mutationFn: (passed: boolean) => {
      if (!courseId) return Promise.reject(new Error('courseId is required'))
      return internService.submitFinalTest(courseId, { passed })
    },

    onSuccess: (res) => {
      const { passed, status } = res.data

      toast({
        variant:     passed ? 'success' : 'error',
        title:       passed ? '🎉 Test Passed!' : 'Test Failed',
        description: passed
          ? 'Congratulations! You have completed this course.'
          : 'You did not pass this time. You can retry the test.',
      })

      if (courseId) {
        qc.invalidateQueries({ queryKey: courseProgressKey(courseId) })
        qc.invalidateQueries({ queryKey: ['intern', 'my-enrollments'] })
        qc.invalidateQueries({ queryKey: ['intern', 'courses'] })
      }

      onSuccess?.(res.data)
    },

    onError: (err) => {
      const raw = getMsg(err, '')

      let description = raw || 'Could not submit test result. Please try again.'

      if (raw.toLowerCase().includes('complete all lessons')) {
        description = 'Complete all lessons before taking the final test.'
      } else if (raw.toLowerCase().includes('no final test')) {
        description = 'This course does not have a final test.'
      }

      toast({ variant: 'error', title: 'Test submission failed', description })
    },
  })
}
