/**
 * ClassesPage — My Enrolled Courses
 * API  : GET /intern/courses/my-enrollments  (via useMyEnrollments)
 * Dev  : dummy data when fake token is detected — no API calls fire
 */
import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BookOpen, CheckCircle, Clock, ChevronRight,
  AlertTriangle, RefreshCw, ChevronLeft, PlayCircle, Award,
} from 'lucide-react'
import { useMyEnrollments, MY_ENROLLMENTS_LIMIT } from '@/hooks/useMyEnrollments'
import { isDevToken } from '@/lib/devToken'
import { COLORS, FONT_SIZE, FONT_WEIGHT, SHADOW } from '@/config/theme'
import { ROUTES } from '@/config/routes'
import type { MyEnrollment, InternEnrollmentStatus } from '@/types'
import { dummyEnrollments } from '@/data/intern'

// ─── Constants ────────────────────────────────────────────────────────────────
const STATUS_TABS: { label: string; value: InternEnrollmentStatus | '' }[] = [
  { label: 'All',         value: '' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Enrolled',    value: 'ENROLLED' },
  { label: 'Completed',   value: 'COMPLETED' },
  { label: 'Failed',      value: 'FAILED' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────
const pulse: React.CSSProperties = {
  background: 'linear-gradient(90deg, #e6edf0 25%, #f0f4f6 50%, #e6edf0 75%)',
  backgroundSize: '400% 100%',
  animation: 'clSkeleton 1.4s ease infinite',
  borderRadius: 8,
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
  catch { return '—' }
}

function statusConfig(status: InternEnrollmentStatus): { label: string; bg: string; text: string } {
  return {
    ENROLLED:    { label: 'Enrolled',    bg: '#fef3c7', text: '#d97706' },
    IN_PROGRESS: { label: 'In Progress', bg: '#dbeafe', text: '#2563eb' },
    COMPLETED:   { label: 'Completed',   bg: '#dcfce7', text: '#16a34a' },
    FAILED:      { label: 'Failed',      bg: '#fee2e2', text: '#dc2626' },
  }[status]
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ProgressBar({ value, status }: { value: number; status: InternEnrollmentStatus }) {
  const color = status === 'COMPLETED' ? '#16a34a' : status === 'FAILED' ? '#dc2626' : COLORS.brand
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 6, borderRadius: 99, background: COLORS.divider, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${Math.max(0, Math.min(100, value))}%`, borderRadius: 99, background: color, transition: 'width 0.5s ease' }} />
      </div>
      <span style={{ fontSize: 11, fontWeight: FONT_WEIGHT.semibold, color: COLORS.muted, minWidth: 30 }}>{value}%</span>
    </div>
  )
}

function StatusPill({ status }: { status: InternEnrollmentStatus }) {
  const { label, bg, text } = statusConfig(status)
  return (
    <span style={{ display: 'inline-block', borderRadius: 999, padding: '2px 10px', fontSize: 11, fontWeight: 600, background: bg, color: text, whiteSpace: 'nowrap' }}>
      {label}
    </span>
  )
}

function EnrollmentCard({ enrollment, onGo }: { enrollment: MyEnrollment; onGo: () => void }) {
  const { course, status, progress, enrolledAt, lessonProgress } = enrollment
  const completedLessons = lessonProgress.filter((lp) => lp.isCompleted).length
  const ctaLabel   = status === 'COMPLETED' ? 'View Certificate' : status === 'FAILED' ? 'Retry' : status === 'ENROLLED' ? 'Start Course' : 'Continue'
  const ctaPrimary = status !== 'COMPLETED' && status !== 'FAILED'

  return (
    <div
      style={{ background: COLORS.white, borderRadius: 14, padding: '18px 20px', border: `1px solid ${COLORS.divider}`, boxShadow: SHADOW.card, display: 'flex', flexDirection: 'column', gap: 12, transition: 'box-shadow 0.15s, border-color 0.15s' }}
      onMouseOver={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.boxShadow = '0 4px 16px rgba(26,107,122,0.11)'; el.style.borderColor = COLORS.brandBorder }}
      onMouseOut={(e)  => { const el = e.currentTarget as HTMLDivElement; el.style.boxShadow = SHADOW.card; el.style.borderColor = COLORS.divider }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1, minWidth: 0 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: COLORS.brandLight, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: COLORS.brand }}>
            {status === 'COMPLETED' ? <Award size={20} /> : <BookOpen size={20} />}
          </div>
          <div style={{ minWidth: 0 }}>
            <p style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: '0 0 3px', lineHeight: 1.35, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {course.title}
            </p>
            <p style={{ fontSize: 11, color: COLORS.muted, margin: 0 }}>{course.instructor} · {course.category}</p>
          </div>
        </div>
        <StatusPill status={status} />
      </div>

      <ProgressBar value={progress} status={status} />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px' }}>
        <span style={{ fontSize: 11, color: COLORS.muted, display: 'flex', alignItems: 'center', gap: 4 }}>
          <CheckCircle size={11} color="#16a34a" /> {completedLessons}/{course.totalLessons} lessons
        </span>
        <span style={{ fontSize: 11, color: COLORS.muted, display: 'flex', alignItems: 'center', gap: 4 }}>
          <Clock size={11} /> {course.duration}
        </span>
        {course.hasFinalTest && <span style={{ fontSize: 11, color: '#d97706' }}>✦ Final test</span>}
        <span style={{ fontSize: 11, color: COLORS.muted }}>Enrolled {formatDate(enrolledAt)}</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {course.lessons.slice(0, 3).map((lesson) => {
          const done = lessonProgress.find((l) => l.lessonId === lesson.id)?.isCompleted ?? false
          return (
            <div key={lesson.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 8, background: done ? '#f0fdf4' : COLORS.inputBg, border: `1px solid ${done ? '#bbf7d0' : COLORS.divider}` }}>
              {done ? <CheckCircle size={13} color="#16a34a" strokeWidth={2} style={{ flexShrink: 0 }} /> : <PlayCircle size={13} color={COLORS.muted} strokeWidth={1.8} style={{ flexShrink: 0 }} />}
              <span style={{ fontSize: 12, color: done ? '#15803d' : COLORS.body, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {lesson.order}. {lesson.title}
              </span>
              <span style={{ fontSize: 11, color: COLORS.muted, flexShrink: 0 }}>{lesson.durationMin}m</span>
            </div>
          )
        })}
        {course.lessons.length > 3 && <p style={{ fontSize: 11, color: COLORS.muted, margin: 0, paddingLeft: 4 }}>+{course.lessons.length - 3} more lessons</p>}
      </div>

      <button onClick={onGo} style={{ width: '100%', height: 38, borderRadius: 8, cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, background: ctaPrimary ? COLORS.brand : COLORS.white, color: ctaPrimary ? '#fff' : COLORS.brand, border: ctaPrimary ? 'none' : `1.5px solid ${COLORS.brand}`, transition: 'opacity 0.15s' }}
        onMouseOver={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.85' }}
        onMouseOut={(e)  => { (e.currentTarget as HTMLButtonElement).style.opacity = '1' }}
      >
        {ctaLabel} <ChevronRight size={15} />
      </button>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div style={{ background: COLORS.white, borderRadius: 14, padding: '18px 20px', border: `1px solid ${COLORS.divider}`, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <div style={{ ...pulse, width: 44, height: 44, borderRadius: 12, flexShrink: 0 }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ ...pulse, width: '70%', height: 13 }} />
          <div style={{ ...pulse, width: '45%', height: 11 }} />
        </div>
      </div>
      <div style={{ ...pulse, height: 6, width: '100%' }} />
      <div style={{ ...pulse, height: 11, width: '55%' }} />
      <div style={{ ...pulse, height: 38, borderRadius: 8 }} />
    </div>
  )
}

function EmptyState({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '56px 24px', borderRadius: 14, border: `1.5px dashed ${COLORS.inputBorder}`, background: COLORS.inputBg }}>
      <BookOpen size={36} color={COLORS.muted} strokeWidth={1.5} style={{ marginBottom: 12 }} />
      <p style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: '0 0 6px' }}>
        {filtered ? 'No courses with this status' : 'No enrollments yet'}
      </p>
      <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>
        {filtered ? 'Try a different filter.' : 'Head to Courses to enroll in your first course.'}
      </p>
      {filtered && (
        <button onClick={onClear} style={{ marginTop: 14, padding: '7px 18px', borderRadius: 8, background: COLORS.brandLight, color: COLORS.brand, border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium }}>
          Show all
        </button>
      )}
    </div>
  )
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '56px 24px', borderRadius: 14, border: '1.5px dashed #fca5a5', background: '#fff5f5' }}>
      <AlertTriangle size={36} color="#dc2626" strokeWidth={1.5} style={{ marginBottom: 12 }} />
      <p style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: '0 0 6px' }}>Failed to load your courses</p>
      <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: '0 0 14px' }}>Something went wrong. Please try again.</p>
      <button onClick={onRetry} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 18px', borderRadius: 8, background: COLORS.brand, color: '#fff', border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium }}>
        <RefreshCw size={14} /> Retry
      </button>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ClassesPage() {
  const navigate   = useNavigate()
  const devToken   = isDevToken()

  const [page,   setPage]   = useState(1)
  const [status, setStatus] = useState<InternEnrollmentStatus | ''>('')

  const { enrollments: apiEnrollments, pagination, isLoading, isFetching, isError, refetch } =
    useMyEnrollments({ page, status, limit: MY_ENROLLMENTS_LIMIT })

  const enrollments: MyEnrollment[] = devToken
    ? dummyEnrollments.filter((e) => !status || e.status === status)
    : apiEnrollments

  const totalItems = devToken ? enrollments.length : (pagination.totalItems ?? 0)
  const totalPages = devToken ? 1                  : Math.max(1, pagination.totalPages ?? 1)
  const startItem  = totalItems === 0 ? 0 : (page - 1) * MY_ENROLLMENTS_LIMIT + 1
  const endItem    = Math.min(page * MY_ENROLLMENTS_LIMIT, totalItems)

  const handleGo = useCallback((enrollment: MyEnrollment) => {
    if (enrollment.status === 'COMPLETED') {
      navigate(ROUTES.INTERN.CERTIFICATIONS)
    } else {
      navigate(ROUTES.INTERN.COURSE_DETAIL.replace(':id', enrollment.course.id))
    }
  }, [navigate])

  const handlePageChange = useCallback((p: number) => {
    setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const WINDOW = 2
  const lo = Math.max(1, Math.min(page - WINDOW, totalPages - WINDOW * 2))
  const hi = Math.min(totalPages, lo + WINDOW * 2)
  const pageNums: number[] = []
  for (let i = lo; i <= hi; i++) pageNums.push(i)

  return (
    <>
      <style>{`
        @keyframes clSkeleton { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        @keyframes spin { to { transform: rotate(360deg); } }
        .cl-tab { transition: background 0.15s, color 0.15s, border-color 0.15s; }
        .cl-page-btn:not(:disabled):hover { background: ${COLORS.brandLight} !important; color: ${COLORS.brand} !important; }
        .cl-page-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .cl-page-active { background: ${COLORS.brand} !important; color: #fff !important; border-color: ${COLORS.brand} !important; }
      `}</style>

      <div style={{ padding: '20px', maxWidth: '960px', margin: '0 auto', boxSizing: 'border-box' }}>

        <div style={{ marginBottom: 24, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: FONT_WEIGHT.bold, color: COLORS.navy, margin: '0 0 4px' }}>My Classes</h1>
            <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>Track your enrolled courses and pick up where you left off.</p>
          </div>
          {isFetching && !isLoading && (
            <div style={{ width: 18, height: 18, borderRadius: '50%', marginTop: 6, border: `2px solid ${COLORS.brandLight}`, borderTopColor: COLORS.brand, animation: 'spin 0.7s linear infinite' }} />
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20, padding: '10px 14px', background: COLORS.white, borderRadius: 12, border: `1px solid ${COLORS.divider}`, boxShadow: SHADOW.card }}>
          {STATUS_TABS.map((tab) => {
            const active = status === tab.value
            return (
              <button key={tab.value} className="cl-tab" onClick={() => { setStatus(tab.value); setPage(1) }}
                style={{ padding: '5px 14px', borderRadius: 999, fontSize: 12, fontWeight: active ? FONT_WEIGHT.semibold : FONT_WEIGHT.normal, background: active ? COLORS.brand : COLORS.inputBg, color: active ? '#fff' : COLORS.body, border: active ? `1px solid ${COLORS.brand}` : `1px solid ${COLORS.inputBorder}`, cursor: 'pointer' }}>
                {tab.label}
              </button>
            )
          })}
        </div>

        {!isLoading && !isError && totalItems > 0 && (
          <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, marginBottom: 16 }}>
            Showing {startItem}–{endItem} of {totalItems} enrollment{totalItems !== 1 ? 's' : ''}
          </p>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20, marginBottom: 28 }}>
          {isLoading && !devToken && Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
          {!isLoading && isError && !devToken && <ErrorState onRetry={refetch} />}
          {!isLoading && !isError && enrollments.length === 0 && <EmptyState filtered={!!status} onClear={() => setStatus('')} />}
          {enrollments.map((enrollment) => (
            <EnrollmentCard key={enrollment.id} enrollment={enrollment} onGo={() => handleGo(enrollment)} />
          ))}
        </div>

        {!isLoading && !isError && totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button className="cl-page-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}
              style={{ width: 34, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, color: COLORS.body, cursor: page <= 1 ? 'not-allowed' : 'pointer' }}>
              <ChevronLeft size={16} />
            </button>
            {pageNums.map((p) => (
              <button key={p} className={`cl-page-btn${p === page ? ' cl-page-active' : ''}`} onClick={() => handlePageChange(p)}
                style={{ width: 34, height: 34, borderRadius: 8, fontSize: FONT_SIZE.sm, fontWeight: p === page ? FONT_WEIGHT.semibold : FONT_WEIGHT.normal, border: `1px solid ${p === page ? COLORS.brand : COLORS.inputBorder}`, background: p === page ? COLORS.brand : COLORS.white, color: p === page ? '#fff' : COLORS.body, cursor: 'pointer' }}>
                {p}
              </button>
            ))}
            {hi < totalPages && (
              <>
                <span style={{ color: COLORS.muted, fontSize: FONT_SIZE.sm }}>…</span>
                <button className="cl-page-btn" onClick={() => handlePageChange(totalPages)}
                  style={{ width: 34, height: 34, borderRadius: 8, fontSize: FONT_SIZE.sm, border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, color: COLORS.body, cursor: 'pointer' }}>
                  {totalPages}
                </button>
              </>
            )}
            <button className="cl-page-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}
              style={{ width: 34, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, color: COLORS.body, cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}>
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </>
  )
}
