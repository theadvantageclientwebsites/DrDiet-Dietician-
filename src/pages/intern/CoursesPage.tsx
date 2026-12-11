/**
 * CoursesPage — Browse Available Courses (Intern)
 *
 * API  : GET /intern/courses  (via useInternCourses hook)
 * Dev  : dummy data when fake token is detected — no API calls fire
 *
 * Card states:
 *  Locked      isEligible=false         → grey, 🔒
 *  Enroll      eligible, not enrolled   → Enroll Now
 *  Start       ENROLLED                 → ▶ Start Course
 *  Continue    IN_PROGRESS              → ▶ Continue + progress bar
 *  Completed   COMPLETED                → ✓ View Certificate
 *  Failed      FAILED                   → ↺ Retry
 */
import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search, BookOpen, Lock, AlertTriangle,
  RefreshCw, ChevronLeft, ChevronRight, Users, Clock,
  PlayCircle, Filter, X,
} from 'lucide-react'
import { useInternCourses, INTERN_COURSES_LIMIT } from '@/hooks/useInternCourses'
import { useEnrollInCourse } from '@/hooks/useEnrollInCourse'
import { isDevToken } from '@/lib/devToken'
import { COLORS, FONT_SIZE, FONT_WEIGHT, SHADOW } from '@/config/theme'
import { ROUTES } from '@/config/routes'
import type { InternCourse, InternEnrollmentStatus } from '@/types'
import { dummyCourses } from '@/data/intern'

// ─── Constants ────────────────────────────────────────────────────────────────
const CATEGORIES = [
  'All', 'Nutrition', 'Clinical Dietetics',
  'Sports Nutrition', 'Paediatrics', 'Gastroenterology', 'Communication',
]

// ─── Helpers ──────────────────────────────────────────────────────────────────
const pulse: React.CSSProperties = {
  background: 'linear-gradient(90deg, #e6edf0 25%, #f0f4f6 50%, #e6edf0 75%)',
  backgroundSize: '400% 100%',
  animation: 'cpSkeleton 1.4s ease infinite',
  borderRadius: 8,
}

function statusMeta(status: InternEnrollmentStatus | null, progress: number): {
  label: string; bg: string; text: string
} {
  if (status === 'COMPLETED')   return { label: 'Completed',       bg: '#dcfce7', text: '#16a34a' }
  if (status === 'FAILED')      return { label: 'Failed',          bg: '#fee2e2', text: '#dc2626' }
  if (status === 'IN_PROGRESS') return { label: `${progress}% done`, bg: '#dbeafe', text: '#2563eb' }
  if (status === 'ENROLLED')    return { label: 'Enrolled',        bg: '#fef3c7', text: '#d97706' }
  return                               { label: 'Not enrolled',    bg: COLORS.divider, text: COLORS.muted }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ProgressBar({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div style={{ height: 5, borderRadius: 99, background: COLORS.divider, overflow: 'hidden', marginTop: 6 }}>
      <div style={{
        height: '100%', width: `${pct}%`, borderRadius: 99,
        background: pct === 100 ? '#16a34a' : COLORS.brand,
        transition: 'width 0.4s ease',
      }} />
    </div>
  )
}

function CourseBadge({ label, bg, text }: { label: string; bg: string; text: string }) {
  return (
    <span style={{
      display: 'inline-block', borderRadius: 999, padding: '2px 9px',
      fontSize: 11, fontWeight: 600, background: bg, color: text, whiteSpace: 'nowrap',
    }}>
      {label}
    </span>
  )
}

function CategoryBadge({ label }: { label: string }) {
  return (
    <span style={{
      display: 'inline-block', borderRadius: 999, padding: '2px 8px',
      fontSize: 11, fontWeight: 500, background: COLORS.brandLight, color: COLORS.brand, whiteSpace: 'nowrap',
    }}>
      {label}
    </span>
  )
}

function ActionButton({ label, variant, onClick, disabled }: {
  label: string; variant: 'primary' | 'outline' | 'ghost'
  onClick?: () => void; disabled?: boolean
}) {
  const styles = {
    primary: { background: COLORS.brand,   color: '#fff',       border: 'none' },
    outline: { background: COLORS.white,   color: COLORS.brand, border: `1.5px solid ${COLORS.brand}` },
    ghost:   { background: COLORS.inputBg, color: COLORS.muted, border: `1px solid ${COLORS.inputBorder}` },
  }[variant]
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        width: '100%', height: 36, borderRadius: 8, cursor: disabled ? 'not-allowed' : 'pointer',
        fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold,
        opacity: disabled ? 0.5 : 1, transition: 'opacity 0.15s',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
        ...styles,
      }}
      onMouseOver={(e) => { if (!disabled) (e.currentTarget as HTMLButtonElement).style.opacity = '0.85' }}
      onMouseOut={(e)  => { if (!disabled) (e.currentTarget as HTMLButtonElement).style.opacity = '1' }}
    >
      {label}
    </button>
  )
}

function CourseCard({ course, onEnroll, onNavigate, enrolling }: {
  course:     InternCourse
  onEnroll:   (c: InternCourse) => void
  onNavigate: (c: InternCourse) => void
  enrolling:  boolean
}) {
  const { label, bg, text } = statusMeta(course.enrollmentStatus, course.progress)
  const locked = !course.isEligible

  return (
    <div
      style={{
        background: COLORS.white, borderRadius: 14, border: `1px solid ${COLORS.divider}`,
        boxShadow: SHADOW.card, display: 'flex', flexDirection: 'column',
        overflow: 'hidden', opacity: locked ? 0.72 : 1,
        transition: 'box-shadow 0.15s, border-color 0.15s',
      }}
      onMouseOver={(e) => {
        if (!locked) {
          const el = e.currentTarget as HTMLDivElement
          el.style.boxShadow = '0 4px 16px rgba(26,107,122,0.13)'
          el.style.borderColor = COLORS.brandBorder
        }
      }}
      onMouseOut={(e) => {
        const el = e.currentTarget as HTMLDivElement
        el.style.boxShadow = SHADOW.card
        el.style.borderColor = COLORS.divider
      }}
    >
      {/* Banner */}
      <div style={{
        height: 100, flexShrink: 0, position: 'relative',
        background: locked ? '#e6edf0' : `linear-gradient(135deg, ${COLORS.brandLight} 0%, #c2e8f0 100%)`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {course.thumbnailUrl
          ? <img src={course.thumbnailUrl} alt={course.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : locked
            ? <Lock size={28} color={COLORS.muted} strokeWidth={1.5} />
            : <BookOpen size={28} color={COLORS.brand} strokeWidth={1.5} />
        }
        <div style={{ position: 'absolute', top: 8, left: 10 }}>
          <CategoryBadge label={course.category} />
        </div>
        {locked && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 4,
          }}>
            <Lock size={22} color={COLORS.muted} strokeWidth={1.8} />
            <span style={{ fontSize: 11, color: COLORS.muted, fontWeight: FONT_WEIGHT.medium }}>
              Sem {course.minSemester}+ / Year {course.minYear}+
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div style={{ padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', flex: 1, gap: 8 }}>
        <p style={{
          fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy,
          margin: 0, lineHeight: 1.4,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>
          {course.title}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px' }}>
          <span style={{ fontSize: 11, color: COLORS.muted, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Users size={11} /> {course._count.enrollments} enrolled
          </span>
          <span style={{ fontSize: 11, color: COLORS.muted, display: 'flex', alignItems: 'center', gap: 4 }}>
            <PlayCircle size={11} /> {course.totalLessons} lessons
          </span>
          <span style={{ fontSize: 11, color: COLORS.muted, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Clock size={11} /> {course.duration}
          </span>
        </div>

        <p style={{ fontSize: 11, color: COLORS.muted, margin: 0 }}>By {course.instructor}</p>

        {course.hasFinalTest && (
          <span style={{ fontSize: 11, color: '#d97706', fontWeight: 500 }}>✦ Includes final test</span>
        )}

        <div style={{ flex: 1 }} />

        <div>
          <CourseBadge label={label} bg={bg} text={text} />
          {course.enrollmentStatus === 'IN_PROGRESS' && <ProgressBar value={course.progress} />}
        </div>

        {locked
          ? <ActionButton label="🔒 Not Eligible Yet" variant="ghost" disabled />
          : course.enrollmentStatus === 'COMPLETED'
          ? <ActionButton label="✓ View Certificate" variant="outline" onClick={() => onNavigate(course)} />
          : course.enrollmentStatus === 'IN_PROGRESS'
          ? <ActionButton label="▶ Continue Course"  variant="primary" onClick={() => onNavigate(course)} />
          : course.enrollmentStatus === 'ENROLLED'
          ? <ActionButton label="▶ Start Course"      variant="primary" onClick={() => onNavigate(course)} />
          : course.enrollmentStatus === 'FAILED'
          ? <ActionButton label="↺ Retry Course"      variant="outline" onClick={() => onNavigate(course)} />
          : <ActionButton
              label={enrolling ? 'Enrolling…' : 'Enroll Now'}
              variant="primary"
              onClick={() => onEnroll(course)}
              disabled={enrolling}
            />
        }
      </div>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div style={{ background: COLORS.white, borderRadius: 14, border: `1px solid ${COLORS.divider}`, overflow: 'hidden' }}>
      <div style={{ ...pulse, height: 100, borderRadius: 0 }} />
      <div style={{ padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ ...pulse, height: 14, width: '80%' }} />
        <div style={{ ...pulse, height: 12, width: '55%' }} />
        <div style={{ ...pulse, height: 11, width: '40%' }} />
        <div style={{ ...pulse, height: 36, borderRadius: 8, marginTop: 8 }} />
      </div>
    </div>
  )
}

function EmptyState({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <div style={{
      gridColumn: '1 / -1', textAlign: 'center', padding: '56px 24px', borderRadius: 14,
      border: `1.5px dashed ${COLORS.inputBorder}`, background: COLORS.inputBg,
    }}>
      <BookOpen size={36} color={COLORS.muted} strokeWidth={1.5} style={{ marginBottom: 12 }} />
      <p style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: '0 0 6px' }}>
        {filtered ? 'No courses match your filters' : 'No courses available yet'}
      </p>
      <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>
        {filtered ? 'Try a different search or category.' : 'Check back soon.'}
      </p>
      {filtered && (
        <button onClick={onClear} style={{
          marginTop: 14, padding: '7px 18px', borderRadius: 8,
          background: COLORS.brandLight, color: COLORS.brand,
          border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium,
        }}>
          Clear filters
        </button>
      )}
    </div>
  )
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div style={{
      gridColumn: '1 / -1', textAlign: 'center', padding: '56px 24px', borderRadius: 14,
      border: '1.5px dashed #fca5a5', background: '#fff5f5',
    }}>
      <AlertTriangle size={36} color="#dc2626" strokeWidth={1.5} style={{ marginBottom: 12 }} />
      <p style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: '0 0 6px' }}>
        Failed to load courses
      </p>
      <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: '0 0 14px' }}>
        Something went wrong. Please try again.
      </p>
      <button onClick={onRetry} style={{
        display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 18px',
        borderRadius: 8, background: COLORS.brand, color: '#fff', border: 'none',
        cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium,
      }}>
        <RefreshCw size={14} /> Retry
      </button>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CoursesPage() {
  const navigate   = useNavigate()
  const devToken   = isDevToken()

  const [page,        setPage]        = useState(1)
  const [search,      setSearch]      = useState('')
  const [category,    setCategory]    = useState('')
  const [enrollingId, setEnrollingId] = useState<string | null>(null)

  const { courses: apiCourses, pagination, isLoading, isFetching, isError, refetch } = useInternCourses({
    page,
    search,
    category: category === 'All' ? '' : category,
    limit: INTERN_COURSES_LIMIT,
  })

  const enrollMutation = useEnrollInCourse((courseId) => {
    setEnrollingId(null)
    navigate(ROUTES.INTERN.COURSE_DETAIL.replace(':id', courseId))
  })

  // Dev mode: filter dummy data client-side, skip real API
  const courses: InternCourse[] = devToken
    ? dummyCourses.filter((c) => {
        const matchSearch   = !search   || c.title.toLowerCase().includes(search.toLowerCase())
        const matchCategory = !category || category === 'All' || c.category === category
        return matchSearch && matchCategory
      })
    : apiCourses

  const totalItems = devToken ? courses.length : (pagination.totalItems ?? 0)
  const totalPages = devToken ? 1              : Math.max(1, pagination.totalPages ?? 1)
  const startItem  = totalItems === 0 ? 0 : (page - 1) * INTERN_COURSES_LIMIT + 1
  const endItem    = Math.min(page * INTERN_COURSES_LIMIT, totalItems)
  const hasFilters = !!search || (!!category && category !== 'All')

  const handleClear = useCallback(() => {
    setSearch(''); setCategory(''); setPage(1)
  }, [])

  const handleEnroll = useCallback((course: InternCourse) => {
    if (devToken) {
      course.enrollmentStatus = 'ENROLLED'
      course.isEnrolled       = true
      navigate(ROUTES.INTERN.COURSE_DETAIL.replace(':id', course.id))
      return
    }
    setEnrollingId(course.id)
    enrollMutation.mutate(course.id)
  }, [devToken, enrollMutation, navigate])

  const handleNavigate = useCallback((course: InternCourse) => {
    if (course.enrollmentStatus === 'COMPLETED') {
      navigate(ROUTES.INTERN.CERTIFICATIONS)
    } else {
      navigate(ROUTES.INTERN.COURSE_DETAIL.replace(':id', course.id))
    }
  }, [navigate])

  const handlePageChange = useCallback((p: number) => {
    setPage(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const WINDOW = 2
  const lo = Math.max(1, Math.min(page - WINDOW, totalPages - WINDOW * 2))
  const hi = Math.min(totalPages, lo + WINDOW * 2)
  const pageNums: number[] = []
  for (let i = lo; i <= hi; i++) pageNums.push(i)

  return (
    <>
      <style>{`
        @keyframes cpSkeleton { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        @keyframes spin { to { transform: rotate(360deg); } }
        .cp-filter-btn { transition: background 0.15s, color 0.15s, border-color 0.15s; }
        .cp-filter-btn:hover { background: ${COLORS.brandLight} !important; color: ${COLORS.brand} !important; }
        .cp-page-btn:not(:disabled):hover { background: ${COLORS.brandLight} !important; color: ${COLORS.brand} !important; }
        .cp-page-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .cp-page-active { background: ${COLORS.brand} !important; color: #fff !important; border-color: ${COLORS.brand} !important; }
      `}</style>

      <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', boxSizing: 'border-box' }}>

        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: '1.4rem', fontWeight: FONT_WEIGHT.bold, color: COLORS.navy, margin: '0 0 4px' }}>
            Available Courses
          </h1>
          <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>
            Enroll in courses, track your progress, and earn certifications.
          </p>
        </div>

        {/* Filters */}
        <div style={{
          background: COLORS.white, borderRadius: 12, padding: '14px 16px',
          border: `1px solid ${COLORS.divider}`, boxShadow: SHADOW.card,
          marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center',
        }}>
          <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 180 }}>
            <Search size={14} color={COLORS.muted}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input
              type="text" placeholder="Search courses…" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              style={{
                width: '100%', height: 36, paddingLeft: 32, paddingRight: search ? 32 : 10,
                borderRadius: 8, border: `1px solid ${COLORS.inputBorder}`,
                background: COLORS.inputBg, fontSize: FONT_SIZE.sm, color: COLORS.body,
                boxSizing: 'border-box', outline: 'none',
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = COLORS.brand }}
              onBlur={(e)  => { e.currentTarget.style.borderColor = COLORS.inputBorder }}
            />
            {search && (
              <button onClick={() => { setSearch(''); setPage(1) }} style={{
                position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'flex', color: COLORS.muted,
              }}>
                <X size={13} />
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <Filter size={14} color={COLORS.muted} style={{ flexShrink: 0 }} />
            {CATEGORIES.map((cat) => {
              const active = cat === 'All' ? !category || category === 'All' : category === cat
              return (
                <button key={cat} className="cp-filter-btn"
                  onClick={() => { setCategory(cat === 'All' ? '' : cat); setPage(1) }}
                  style={{
                    padding: '4px 12px', borderRadius: 999, fontSize: 12,
                    fontWeight: active ? FONT_WEIGHT.semibold : FONT_WEIGHT.normal,
                    background: active ? COLORS.brand     : COLORS.inputBg,
                    color:      active ? '#fff'            : COLORS.body,
                    border:     active ? `1px solid ${COLORS.brand}` : `1px solid ${COLORS.inputBorder}`,
                    cursor: 'pointer',
                  }}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          {hasFilters && (
            <button onClick={handleClear} style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '4px 12px', borderRadius: 999, fontSize: 12,
              background: '#fff7ed', color: '#c2410c',
              border: '1px solid #fed7aa', cursor: 'pointer', fontWeight: FONT_WEIGHT.medium,
            }}>
              <X size={12} /> Clear
            </button>
          )}

          {isFetching && !isLoading && (
            <div style={{
              width: 16, height: 16, borderRadius: '50%', flexShrink: 0,
              border: `2px solid ${COLORS.brandLight}`, borderTopColor: COLORS.brand,
              animation: 'spin 0.7s linear infinite',
            }} />
          )}
        </div>

        {/* Summary */}
        {!isLoading && !isError && totalItems > 0 && (
          <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, marginBottom: 16 }}>
            Showing {startItem}–{endItem} of {totalItems} course{totalItems !== 1 ? 's' : ''}
            {hasFilters && <span style={{ color: COLORS.brand, fontWeight: FONT_WEIGHT.medium }}> (filtered)</span>}
          </p>
        )}

        {/* Grid */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
          gap: 20, marginBottom: 28,
        }}>
          {isLoading && !devToken && Array.from({ length: INTERN_COURSES_LIMIT }).map((_, i) => <SkeletonCard key={i} />)}
          {!isLoading && isError && !devToken && <ErrorState onRetry={refetch} />}
          {!isLoading && !isError && courses.length === 0 && <EmptyState filtered={hasFilters} onClear={handleClear} />}
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              onEnroll={handleEnroll}
              onNavigate={handleNavigate}
              enrolling={enrollingId === course.id}
            />
          ))}
        </div>

        {/* Pagination */}
        {!isLoading && !isError && totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button className="cp-page-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}
              style={{ width: 34, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, cursor: page <= 1 ? 'not-allowed' : 'pointer', color: COLORS.body }}>
              <ChevronLeft size={16} />
            </button>
            {pageNums.map((p) => (
              <button key={p} className={`cp-page-btn${p === page ? ' cp-page-active' : ''}`} onClick={() => handlePageChange(p)}
                style={{ width: 34, height: 34, borderRadius: 8, fontSize: FONT_SIZE.sm, fontWeight: p === page ? FONT_WEIGHT.semibold : FONT_WEIGHT.normal, border: `1px solid ${p === page ? COLORS.brand : COLORS.inputBorder}`, background: p === page ? COLORS.brand : COLORS.white, color: p === page ? '#fff' : COLORS.body, cursor: 'pointer' }}>
                {p}
              </button>
            ))}
            {hi < totalPages && (
              <>
                <span style={{ color: COLORS.muted, fontSize: FONT_SIZE.sm }}>…</span>
                <button className="cp-page-btn" onClick={() => handlePageChange(totalPages)}
                  style={{ width: 34, height: 34, borderRadius: 8, fontSize: FONT_SIZE.sm, border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, color: COLORS.body, cursor: 'pointer' }}>
                  {totalPages}
                </button>
              </>
            )}
            <button className="cp-page-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}
              style={{ width: 34, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, cursor: page >= totalPages ? 'not-allowed' : 'pointer', color: COLORS.body }}>
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </>
  )
}
