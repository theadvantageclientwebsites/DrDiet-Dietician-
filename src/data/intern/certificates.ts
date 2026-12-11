import type { InternCertification, InternCertificationDetail } from '@/types'

export const dummyCertificationsList: InternCertification[] = [
  {
    id:             'cert-001',
    issuedAt:       '2024-01-22T14:00:00.000Z',
    internName:     'Priya Sharma',
    universityName: 'Institute of Nutritional Sciences, Delhi',
    completedAt:    '2024-01-22T14:00:00.000Z',
    course: {
      id:           'course-001',
      title:        'Foundations of Clinical Nutrition',
      category:     'Nutrition',
      instructor:   'Dr. Anita Mehra',
      thumbnailUrl: null,
      duration:     '4 weeks',
    },
  },
  {
    id:             'cert-002',
    issuedAt:       '2024-03-22T14:00:00.000Z',
    internName:     'Priya Sharma',
    universityName: 'Institute of Nutritional Sciences, Delhi',
    completedAt:    '2024-03-22T14:00:00.000Z',
    course: {
      id:           'course-006',
      title:        'Clinical Communication & Counselling',
      category:     'Communication',
      instructor:   'Dr. Meena Joshi',
      thumbnailUrl: null,
      duration:     '3 weeks',
    },
  },
]

export const dummyCertificationDetails: Record<string, InternCertificationDetail> = {
  'cert-001': {
    id:             'cert-001',
    issuedAt:       '2024-01-22T14:00:00.000Z',
    internName:     'Priya Sharma',
    universityName: 'Institute of Nutritional Sciences, Delhi',
    specialization: 'Clinical Nutrition & Dietetics',
    semester:       5,
    enrolledAt:     '2024-01-15T09:00:00.000Z',
    completedAt:    '2024-01-22T14:00:00.000Z',
    course: {
      id:           'course-001',
      title:        'Foundations of Clinical Nutrition',
      category:     'Nutrition',
      instructor:   'Dr. Anita Mehra',
      thumbnailUrl: null,
      duration:     '4 weeks',
    },
  },
  'cert-002': {
    id:             'cert-002',
    issuedAt:       '2024-03-22T14:00:00.000Z',
    internName:     'Priya Sharma',
    universityName: 'Institute of Nutritional Sciences, Delhi',
    specialization: 'Clinical Nutrition & Dietetics',
    semester:       5,
    enrolledAt:     '2024-03-01T09:00:00.000Z',
    completedAt:    '2024-03-22T14:00:00.000Z',
    course: {
      id:           'course-006',
      title:        'Clinical Communication & Counselling',
      category:     'Communication',
      instructor:   'Dr. Meena Joshi',
      thumbnailUrl: null,
      duration:     '3 weeks',
    },
  },
}

// Legacy flat array kept for InternDashboard cert count fallback
const dummyCertificates = dummyCertificationsList
export default dummyCertificates
