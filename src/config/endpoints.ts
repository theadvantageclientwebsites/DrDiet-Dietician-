const ENDPOINTS = {
  // ─── Auth ──────────────────────────────────────────────────────────────────
  AUTH: {
    LOGIN:              '/auth/login',
    REGISTER_PATIENT:   '/auth/register/patient',
    REGISTER_INTERN:    '/auth/register/intern',
    LOGOUT:             '/auth/logout',
    FORGOT_PASSWORD:    '/auth/forgot-password',
    RESET_PASSWORD:     '/auth/reset-password',
    REFRESH_TOKEN:      '/auth/refresh',
  },

  // ─── Doctor ────────────────────────────────────────────────────────────────
  DOCTOR: {
    DASHBOARD:        '/doctor/dashboard',
    PROFILE:          '/doctor/profile',
    APPOINTMENTS:     '/doctor/appointments',
    APPOINTMENT_BY_ID:(id: string) => `/doctor/appointments/${id}`,
    APPOINTMENT_STATUS:(id: string) => `/doctor/appointments/${id}/status`,
    PATIENTS:         '/doctor/patients',
    PATIENT_BY_ID:    (id: string) => `/doctor/patients/${id}`,
    PATIENT_DIET_PLAN:(patientId: string) => `/doctor/patients/${patientId}/diet-plan`,
    DIET_PLANS:       '/doctor/diet-plans',
    DIET_PLAN_BY_ID:  (id: string) => `/doctor/diet-plans/${id}`,
    DIET_PLAN_SUBMIT: (id: string) => `/doctor/diet-plans/${id}/submit`,
    BLOOD_REPORTS:    '/doctor/blood-reports',
    BLOOD_REPORT_BY_ID:(id: string) => `/doctor/blood-reports/${id}`,
  },

  // ─── Uploads ───────────────────────────────────────────────────────────────
  UPLOAD: {
    PROFILE_PHOTO:  '/upload/profile-photo',
    BLOOD_REPORT:   '/upload/blood-report',
  },

  // ─── Patients ──────────────────────────────────────────────────────────────
  PATIENTS: {
    LIST:             '/patients',
    PROFILE:          '/patients/profile',
    BY_ID:            (id: string) => `/patients/${id}`,
    DIET_PLANS:       '/patients/diet-plans',
    DIET_PLANS_BY_ID: (patientId: string) => `/patients/${patientId}/diet-plans`,
    BLOOD_REPORTS:       '/patients/blood-reports',
    BLOOD_REPORTS_BY_ID: (patientId: string) => `/patients/${patientId}/blood-reports`,
  },

  // ─── Blood Reports ─────────────────────────────────────────────────────────
  BLOOD_REPORTS: {
    ADD_NOTES: (reportId: string) => `/blood-reports/${reportId}/notes`,
  },

  // ─── Appointments ──────────────────────────────────────────────────────────
  APPOINTMENTS: {
    LIST:           '/appointments',
    SLOTS:          '/appointments/slots',
    BY_ID:          (id: string) => `/appointments/${id}`,
    UPDATE_STATUS:  (id: string) => `/appointments/${id}/status`,
    RESCHEDULE:     (id: string) => `/appointments/${id}/reschedule`,
    CANCEL:         (id: string) => `/appointments/${id}/cancel`,
  },

  // ─── Packages ──────────────────────────────────────────────────────────────
  PACKAGES: {
    LIST:   '/packages',
    BY_ID:  (id: string) => `/packages/${id}`,
  },

  // ─── Services ──────────────────────────────────────────────────────────────
  SERVICES: {
    LIST:   '/services',
    BY_ID:  (id: string) => `/services/${id}`,
  },

  // ─── Chat ──────────────────────────────────────────────────────────────────
  CHAT: {
    THREADS:          '/chat/threads',
    MESSAGES:         (threadId: string) => `/chat/threads/${threadId}/messages`,
    SEND:             (threadId: string) => `/chat/threads/${threadId}/messages`,
    MARK_READ:        (threadId: string) => `/chat/threads/${threadId}/read`,
  },

  // ─── Notifications ─────────────────────────────────────────────────────────
  NOTIFICATIONS: {
    LIST:         '/notifications',
    MARK_READ:    (id: string) => `/notifications/${id}/read`,
    MARK_ALL_READ: '/notifications/read-all',
  },

  // ─── Digital Products ──────────────────────────────────────────────────────
  DIGITAL_PRODUCTS: {
    LIST:   '/digital-products',
    BY_ID:  (id: string) => `/digital-products/${id}`,
  },

  // ─── Courses (Intern) ──────────────────────────────────────────────────────
  COURSES: {
    LIST:   '/courses',
    BY_ID:  (id: string) => `/courses/${id}`,
  },

  // ─── Intern ────────────────────────────────────────────────────────────────
  INTERN: {
    PROFILE:              '/intern/profile',
    CERTIFICATIONS:       '/intern/certifications',
    CERTIFICATION_BY_ID:  (id: string) => `/intern/certifications/${id}`,
    EBOOKS:               '/intern/ebooks',
    EBOOK_BY_ID:          (id: string) => `/intern/ebooks/${id}`,
    COURSES:              '/intern/courses',
    COURSE_ENROLL:        (courseId: string) => `/intern/courses/${courseId}/enroll`,
    MY_ENROLLMENTS:       '/intern/courses/my-enrollments',
    COURSE_PROGRESS:      (courseId: string) => `/intern/courses/${courseId}/progress`,
    LESSON_COMPLETE:      (courseId: string, lessonId: string) => `/intern/courses/${courseId}/lessons/${lessonId}/complete`,
    FINAL_TEST:           (courseId: string) => `/intern/courses/${courseId}/final-test`,
  },

  // ─── Admin ─────────────────────────────────────────────────────────────────
  ADMIN: {
    STATS:                '/admin/stats',
    DASHBOARD_SUMMARY:    '/admin/dashboard/summary',
    REVENUE:              '/admin/revenue',
    PATIENTS_LIST:        '/admin/patients',
    PATIENT_BY_ID:        (id: string) => `/admin/patients/${id}`,
    DIGITAL_PRODUCTS:               '/admin/digital-products',
    DIGITAL_PRODUCT_BY_ID:          (id: string) => `/admin/digital-products/${id}`,
    DIGITAL_PRODUCT_STATUS:         (id: string) => `/admin/digital-products/${id}/status`,
    UPLOAD_DIGITAL_PRODUCT_FILE:    '/upload/digital-product/file',
    UPLOAD_DIGITAL_PRODUCT_THUMB:   '/upload/digital-product/thumbnail',
    SERVICES:             '/admin/services',
    SERVICE_BY_ID:        (id: string) => `/admin/services/${id}`,
    COURSES:              '/admin/courses',
    COURSE_BY_ID:         (id: string) => `/admin/courses/${id}`,
    CERTIFICATES:         '/admin/certificates',
    INTERNS_SUMMARY:      '/admin/interns/summary',
    INTERNS_LIST:         '/admin/interns',
    INTERN_BY_ID:         (id: string) => `/admin/interns/${id}`,
    PATIENTS:             '/admin/patients',
    APPOINTMENTS_SUMMARY: '/admin/appointments/summary',
    APPOINTMENTS:         '/admin/appointments',
    APPOINTMENT_BY_ID:    (id: string) => `/admin/appointments/${id}`,
    APPOINTMENT_STATUS:   (id: string) => `/admin/appointments/${id}/status`,
    PACKAGES:             '/admin/packages',
    PACKAGE_BY_ID:        (id: string) => `/admin/packages/${id}`,
    PACKAGE_STATUS:       (id: string) => `/admin/packages/${id}/status`,
    SUBSCRIPTIONS:        '/admin/subscriptions',
    SUBSCRIPTION_BY_ID:   (id: string) => `/admin/subscriptions/${id}`,
    SUBSCRIPTION_ASSIGN:  (id: string) => `/admin/subscriptions/${id}/assign-doctor`,
    DIET_PLANS:           '/admin/diet-plans',
    DIET_PLAN_BY_ID:      (id: string) => `/admin/diet-plans/${id}`,
    DIET_PLAN_APPROVE:    (id: string) => `/admin/diet-plans/${id}/approve`,
    DIET_PLAN_REJECT:     (id: string) => `/admin/diet-plans/${id}/reject`,
    REVENUE_SUMMARY:      '/admin/revenue/summary',
    REVENUE_ORDERS:       '/admin/revenue/orders',
    BLOG:                 '/admin/blog',
    BLOG_BY_ID:           (id: string) => `/admin/blog/${id}`,
    DOCTORS_LIST:         '/admin/doctors',
    DOCTOR_BY_ID:         (id: string) => `/admin/doctors/${id}`,
    DOCTOR_STATUS:        (id: string) => `/admin/doctors/${id}/status`,
    DOCTOR_APPROVE:       (id: string) => `/admin/doctors/${id}/approve`,
  },

  // ─── Payments ──────────────────────────────────────────────────────────────
  PAYMENTS: {
    CREATE_ORDER:       '/payments/create-order',
    VERIFY:             '/payments/verify',
  },

  // ─── Patient Portal ────────────────────────────────────────────────────────
  PATIENT: {
    DASHBOARD:              '/patient/dashboard',
    PROFILE:                '/patient/profile',
    APPOINTMENTS_DOCTORS:   '/patient/appointments/doctors',
    APPOINTMENTS:           '/patient/appointments',
    APPOINTMENT_BY_ID:      (id: string) => `/patient/appointments/${id}`,
    APPOINTMENT_CANCEL:     (id: string) => `/patient/appointments/${id}/cancel`,
    PACKAGES:               '/patient/packages',
    PACKAGE_BY_ID:          (id: string) => `/patient/packages/${id}`,
    DIGITAL_PRODUCTS:       '/patient/digital-products',
    DIGITAL_PRODUCT_BY_ID:  (id: string) => `/patient/digital-products/${id}`,
    LIBRARY:                '/patient/library',
    PAYMENTS_CREATE_ORDER:  '/patient/payments/create-order',
    PAYMENTS_VERIFY:        '/patient/payments/verify',
    PAYMENTS_DUMMY_CHECKOUT:'/patient/payments/dummy-checkout',
    PAYMENTS_MY_ORDERS:     '/patient/payments/my-orders',
    SUBSCRIPTIONS:          '/patient/subscriptions',
    SUBSCRIPTION_ACTIVE:    '/patient/subscriptions/active',
    BLOOD_REPORTS:          '/patient/blood-reports',
    DIET_PLAN:              '/patient/diet-plan',
  },
} as const

export default ENDPOINTS
