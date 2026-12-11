import APICall from '@/lib/apiCall'
import ENDPOINTS from '@/config/endpoints'
import type {
  Intern, Certificate, ApiResponse, PaginatedResponse,
  InternCoursesParams, InternCoursesPaginatedData,
  EnrollInCourseResponse,
  MyEnrollmentsParams, MyEnrollmentsPaginatedData,
  CourseProgressDetail,
  MarkLessonCompleteResponse,
  SubmitFinalTestPayload, SubmitFinalTestResponse,
  InternCertificationsParams, InternCertificationsPaginatedData, InternCertificationDetail,
  InternEbooksParams, InternEbooksPaginatedData, InternEbookDetail,
} from '@/types'

export const internService = {
  getProfile: () =>
    APICall<ApiResponse<Intern>>('get', null, ENDPOINTS.INTERN.PROFILE)
      .then((res) => res.data),

  updateProfile: (payload: Partial<Intern>) =>
    APICall<ApiResponse<Intern>>('patch', payload, ENDPOINTS.INTERN.PROFILE)
      .then((res) => res.data),

  // ─── Courses ──────────────────────────────────────────────────────────────

  getCourses: (params: InternCoursesParams = {}) =>
    APICall<ApiResponse<InternCoursesPaginatedData>>('get', params, ENDPOINTS.INTERN.COURSES)
      .then((res) => res.data),

  enrollInCourse: (courseId: string) =>
    APICall<ApiResponse<EnrollInCourseResponse>>('post', null, ENDPOINTS.INTERN.COURSE_ENROLL(courseId))
      .then((res) => res.data),

  getMyEnrollments: (params: MyEnrollmentsParams = {}) =>
    APICall<ApiResponse<MyEnrollmentsPaginatedData>>('get', params, ENDPOINTS.INTERN.MY_ENROLLMENTS)
      .then((res) => res.data),

  getCourseProgress: (courseId: string) =>
    APICall<ApiResponse<CourseProgressDetail>>('get', null, ENDPOINTS.INTERN.COURSE_PROGRESS(courseId))
      .then((res) => res.data),

  markLessonComplete: (courseId: string, lessonId: string) =>
    APICall<ApiResponse<MarkLessonCompleteResponse>>('patch', null, ENDPOINTS.INTERN.LESSON_COMPLETE(courseId, lessonId))
      .then((res) => res.data),

  submitFinalTest: (courseId: string, payload: SubmitFinalTestPayload) =>
    APICall<ApiResponse<SubmitFinalTestResponse>>('patch', payload, ENDPOINTS.INTERN.FINAL_TEST(courseId))
      .then((res) => res.data),

  // ─── Certifications ───────────────────────────────────────────────────────

  /** GET /intern/certifications — paginated list */
  getCertifications: (params: InternCertificationsParams = {}) =>
    APICall<ApiResponse<InternCertificationsPaginatedData>>('get', params, ENDPOINTS.INTERN.CERTIFICATIONS)
      .then((res) => res.data),

  /** GET /intern/certifications/:id — full detail for certificate render */
  getCertificationById: (id: string) =>
    APICall<ApiResponse<InternCertificationDetail>>('get', null, ENDPOINTS.INTERN.CERTIFICATION_BY_ID(id))
      .then((res) => res.data),

  // ─── Ebooks ───────────────────────────────────────────────────────────────

  /** GET /intern/ebooks — paginated, filterable */
  getEbooks: (params: InternEbooksParams = {}) =>
    APICall<ApiResponse<InternEbooksPaginatedData>>('get', params, ENDPOINTS.INTERN.EBOOKS)
      .then((res) => res.data),

  /** GET /intern/ebooks/:id — includes fileUrl for free access */
  getEbookById: (id: string) =>
    APICall<ApiResponse<InternEbookDetail>>('get', null, ENDPOINTS.INTERN.EBOOK_BY_ID(id))
      .then((res) => res.data),

  // ─── Legacy — kept for InternDashboard cert count ─────────────────────────
  /** @deprecated use getCertifications() — this returns the old flat array shape */
  getCertificates: () =>
    APICall<ApiResponse<Certificate[]>>('get', null, ENDPOINTS.INTERN.CERTIFICATIONS)
      .then((res) => res.data),

  // ─── Admin ────────────────────────────────────────────────────────────────

  getAll: (params?: { page?: number; limit?: number; search?: string }) =>
    APICall<PaginatedResponse<Intern>>('get', params ?? null, ENDPOINTS.ADMIN.INTERNS_LIST)
      .then((res) => res.data),
}
