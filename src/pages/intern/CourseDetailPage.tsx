/**
 * CourseDetailPage — Course Player / Progress View
 *
 * APIs wired:
 *   GET   /intern/courses/:courseId/progress            → useCourseProgress
 *   PATCH /intern/courses/:courseId/lessons/:id/complete → useMarkLessonComplete
 *   PATCH /intern/courses/:courseId/final-test           → useSubmitFinalTest
 *
 * Status transitions (per API spec):
 *   ENROLLED → first lesson done → IN_PROGRESS
 *   IN_PROGRESS → all lessons done + no final test → COMPLETED
 *   IN_PROGRESS → all lessons done + has final test → stays IN_PROGRESS
 *   Submit test passed=true  → COMPLETED
 *   Submit test passed=false → FAILED
 *
 * Edge cases handled:
 *   Loading skeleton, 400 (not enrolled), network error, dev mode no data,
 *   empty lesson list, lesson already completed, mark-complete in-flight,
 *   sequential lesson lock, final test not unlocked (lessons incomplete),
 *   final test confirmation modal (pass/fail), COMPLETED/FAILED course states
 *
 * Responsive: sidebar collapses below content on ≤700 px
 */
import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CheckCircle, PlayCircle, ChevronLeft, ChevronRight,
  FileText, ExternalLink, AlertTriangle, RefreshCw,
  Lock, BookOpen, Loader, Award, XCircle, Trophy,
} from 'lucide-react'
import { useCourseProgress } from '@/hooks/useCourseProgress'
import { useMarkLessonComplete } from '@/hooks/useMarkLessonComplete'
import { useSubmitFinalTest } from '@/hooks/useSubmitFinalTest'
import { isDevToken } from '@/lib/devToken'
import { COLORS, FONT_SIZE, FONT_WEIGHT, SHADOW } from '@/config/theme'
import { ROUTES } from '@/config/routes'
import type {
  CourseProgressLesson,
  MarkLessonCompleteResponse,
  SubmitFinalTestResponse,
  InternEnrollmentStatus,
} from '@/types'
import { dummyCourseProgress } from '@/data/intern'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const pulse: React.CSSProperties = {
  background: 'linear-gradient(90deg, #e6edf0 25%, #f0f4f6 50%, #e6edf0 75%)',
  backgroundSize: '400% 100%',
  animation: 'cdpSkeleton 1.4s ease infinite',
  borderRadius: 8,
}

function clamp(n: number, lo: number, hi: number) { return Math.min(Math.max(n, lo), hi) }

function isYouTubeUrl(url: string) { return url.includes('youtube.com') || url.includes('youtu.be') }

function toEmbedUrl(url: string): string {
  const m = url.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{11})/)
  return m ? `https://www.youtube.com/embed/${m[1]}?rel=0` : url
}

function getHttpStatus(err: unknown): number | null {
  const e = err as { response?: { status?: number } } | null
  return e?.response?.status ?? null
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return ''
  try { return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
  catch { return '' }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function HeaderProgressBar({ value }: { value: number }) {
  const pct = clamp(value, 0, 100)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ flex: 1, height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.18)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, borderRadius: 99, background: pct === 100 ? '#4ade80' : '#86efac', transition: 'width 0.6s ease' }} />
      </div>
      <span style={{ fontSize: 12, fontWeight: FONT_WEIGHT.semibold, color: 'rgba(255,255,255,0.85)', minWidth: 32 }}>{pct}%</span>
    </div>
  )
}

const STATUS_CFG: Record<string, { label: string; color: string }> = {
  ENROLLED:    { label: 'Enrolled',    color: 'rgba(255,255,255,0.5)' },
  IN_PROGRESS: { label: 'In Progress', color: '#86efac' },
  COMPLETED:   { label: '✓ Completed', color: '#4ade80' },
  FAILED:      { label: '✗ Failed',    color: '#fca5a5' },
}
function StatusBadge({ status }: { status: string }) {
  const { label, color } = STATUS_CFG[status] ?? { label: status, color: 'rgba(255,255,255,0.5)' }
  return <span style={{ fontSize: 11, fontWeight: FONT_WEIGHT.semibold, color, textTransform: 'uppercase', letterSpacing: '0.6px' }}>{label}</span>
}

function LessonSidebarItem({ lesson, index, isActive, locked, onClick }: {
  lesson: CourseProgressLesson; index: number
  isActive: boolean; locked: boolean; onClick: () => void
}) {
  return (
    <button
      onClick={onClick} disabled={locked}
      title={locked ? 'Complete the previous lesson first' : lesson.title}
      style={{
        width: '100%', textAlign: 'left', padding: '9px 10px', borderRadius: 9,
        border: `1px solid ${isActive ? COLORS.brandBorder : 'transparent'}`,
        cursor: locked ? 'not-allowed' : 'pointer',
        background: isActive ? COLORS.brandLight : 'transparent',
        transition: 'background 0.12s, border-color 0.12s',
        display: 'flex', alignItems: 'flex-start', gap: 9,
        opacity: locked ? 0.42 : 1,
      }}
      onMouseOver={(e) => { if (!isActive && !locked) (e.currentTarget as HTMLButtonElement).style.background = COLORS.inputBg }}
      onMouseOut={(e)  => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
    >
      <div style={{ marginTop: 1, flexShrink: 0 }}>
        {lesson.isCompleted
          ? <CheckCircle size={14} color="#16a34a" strokeWidth={2.2} />
          : locked
          ? <Lock         size={14} color={COLORS.muted} strokeWidth={1.8} />
          : isActive
          ? <PlayCircle   size={14} color={COLORS.brand} strokeWidth={1.8} />
          : <PlayCircle   size={14} color={COLORS.muted} strokeWidth={1.8} />
        }
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 12, fontWeight: isActive ? FONT_WEIGHT.semibold : FONT_WEIGHT.normal, color: isActive ? COLORS.brand : lesson.isCompleted ? '#15803d' : COLORS.navy, margin: '0 0 2px', lineHeight: 1.35, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {index + 1}. {lesson.title}
        </p>
        <p style={{ fontSize: 11, color: COLORS.muted, margin: 0 }}>
          {lesson.durationMin} min
          {lesson.isCompleted && <span style={{ color: '#16a34a', marginLeft: 4 }}>· Done</span>}
        </p>
      </div>
    </button>
  )
}

function LessonBody({ lesson }: { lesson: CourseProgressLesson }) {
  return (
    <>
      {lesson.videoUrl && (
        <div style={{ marginBottom: 24, borderRadius: 12, overflow: 'hidden', background: '#000', position: 'relative', paddingTop: '56.25%' }}>
          {isYouTubeUrl(lesson.videoUrl)
            ? <iframe src={toEmbedUrl(lesson.videoUrl)} title={lesson.title} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
            : <video src={lesson.videoUrl} controls style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
          }
        </div>
      )}
      {lesson.fileUrl && (
        <a href={lesson.fileUrl} target="_blank" rel="noopener noreferrer"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginBottom: 20, padding: '8px 16px', borderRadius: 8, background: COLORS.brandLight, color: COLORS.brand, textDecoration: 'none', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium, border: `1px solid ${COLORS.brandBorder}`, transition: 'opacity 0.15s' }}
          onMouseOver={(e) => { (e.currentTarget as HTMLAnchorElement).style.opacity = '0.8' }}
          onMouseOut={(e)  => { (e.currentTarget as HTMLAnchorElement).style.opacity = '1' }}
        >
          <FileText size={14} /> Download Lesson Materials <ExternalLink size={12} />
        </a>
      )}
      {lesson.content
        ? <div className="cdp-content" dangerouslySetInnerHTML={{ __html: lesson.content }} />
        : !lesson.videoUrl && !lesson.fileUrl && (
            <div style={{ padding: '32px 0', textAlign: 'center', color: COLORS.muted }}>
              <BookOpen size={32} strokeWidth={1.5} style={{ marginBottom: 10 }} />
              <p style={{ fontSize: FONT_SIZE.sm, margin: 0 }}>No content available for this lesson yet.</p>
            </div>
          )
      }
    </>
  )
}

/** Final Test confirmation modal */
function FinalTestModal({ onClose, onSubmit, submitting }: {
  onClose:   () => void
  onSubmit:  (passed: boolean) => void
  submitting: boolean
}) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(8,24,32,0.55)', backdropFilter: 'blur(3px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
    }}>
      <div style={{
        background: COLORS.white, borderRadius: 16, padding: '28px 28px 24px',
        maxWidth: 440, width: '100%', boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
        animation: 'cdpModalIn 0.2s ease',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: COLORS.brandLight, display: 'flex', alignItems: 'center', justifyContent: 'center', color: COLORS.brand }}>
              <Trophy size={20} />
            </div>
            <div>
              <p style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.bold, color: COLORS.navy, margin: 0 }}>Final Test</p>
              <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>Submit your test result</p>
            </div>
          </div>
          <button onClick={onClose} disabled={submitting} style={{ background: 'none', border: 'none', cursor: 'pointer', color: COLORS.muted, padding: 4 }}>
            <XCircle size={18} />
          </button>
        </div>

        <div style={{ background: COLORS.inputBg, borderRadius: 10, padding: '14px 16px', marginBottom: 20 }}>
          <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.body, margin: 0, lineHeight: 1.6 }}>
            Did you pass the final test for this course? Choose your result below. Your enrollment status will update accordingly.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => onSubmit(true)}
            disabled={submitting}
            style={{
              flex: 1, padding: '10px 16px', borderRadius: 10, border: 'none',
              background: '#16a34a', color: '#fff', cursor: submitting ? 'not-allowed' : 'pointer',
              fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              opacity: submitting ? 0.65 : 1, transition: 'opacity 0.15s',
            }}
          >
            {submitting ? <Loader size={14} style={{ animation: 'cdpSpin 0.7s linear infinite' }} /> : <CheckCircle size={14} />}
            I Passed
          </button>
          <button
            onClick={() => onSubmit(false)}
            disabled={submitting}
            style={{
              flex: 1, padding: '10px 16px', borderRadius: 10, border: `1.5px solid #dc2626`,
              background: COLORS.white, color: '#dc2626', cursor: submitting ? 'not-allowed' : 'pointer',
              fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              opacity: submitting ? 0.65 : 1, transition: 'opacity 0.15s',
            }}
          >
            {submitting ? <Loader size={14} style={{ animation: 'cdpSpin 0.7s linear infinite' }} /> : <XCircle size={14} />}
            I Failed
          </button>
        </div>
      </div>
    </div>
  )
}

function FullPageState({ icon, title, body, actions }: { icon: React.ReactNode; title: string; body?: string; actions: React.ReactNode }) {
  return (
    <div style={{ padding: '20px', maxWidth: '560px', margin: '80px auto', textAlign: 'center' }}>
      <div style={{ marginBottom: 16 }}>{icon}</div>
      <h2 style={{ fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.bold, color: COLORS.navy, margin: '0 0 8px' }}>{title}</h2>
      {body && <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: '0 0 20px', lineHeight: 1.6 }}>{body}</p>}
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>{actions}</div>
    </div>
  )
}

function PrimaryBtn({ label, onClick, icon, variant = 'brand' }: { label: string; onClick: () => void; icon?: React.ReactNode; variant?: 'brand' | 'green' }) {
  return (
    <button onClick={onClick} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 20px', borderRadius: 8, background: variant === 'green' ? '#16a34a' : COLORS.brand, color: '#fff', border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold }}>
      {icon}{label}
    </button>
  )
}

function SkeletonLayout() {
  return (
    <div className="cdp-grid" style={{ display: 'grid', gap: 20, alignItems: 'start' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {Array.from({ length: 5 }).map((_, i) => <div key={i} style={{ ...pulse, height: 54, borderRadius: 10 }} />)}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ ...pulse, height: 220, borderRadius: 12 }} />
        <div style={{ ...pulse, height: 15, width: '75%' }} />
        <div style={{ ...pulse, height: 13, width: '55%' }} />
        <div style={{ ...pulse, height: 13, width: '65%' }} />
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CourseDetailPage() {
  const navigate         = useNavigate()
  const { id: courseId } = useParams<{ id: string }>()
  const devToken         = isDevToken()

  // ── Remote data ───────────────────────────────────────────────────────────
  const { enrollment: apiEnrollment, course: apiCourse, lessons: apiLessons, isLoading, isError, error, refetch } =
    useCourseProgress(courseId)

  const devData    = devToken && courseId ? (dummyCourseProgress[courseId] ?? null) : null
  const rawEnroll  = devToken ? devData                    : apiEnrollment
  const course     = devToken ? (devData?.course ?? null)  : apiCourse
  const rawLessons = devToken ? (devData?.course?.lessons ?? []) : apiLessons

  // ── Local state ───────────────────────────────────────────────────────────
  const [lessons,    setLessons]    = useState<CourseProgressLesson[]>([])
  const [progress,   setProgress]   = useState(0)
  const [status,     setStatus]     = useState<InternEnrollmentStatus>('ENROLLED')
  const [defaultSet, setDefaultSet] = useState(false)
  const [activeIdx,  setActiveIdx]  = useState(0)
  const [showTestModal, setShowTestModal] = useState(false)
  const [markingId, setMarkingId]   = useState<string | null>(null)

  // Sync from remote/dummy data
  useEffect(() => { setLessons(rawLessons) },           [rawLessons])
  useEffect(() => { setProgress(rawEnroll?.progress ?? 0) }, [rawEnroll?.progress])
  useEffect(() => { if (rawEnroll?.status) setStatus(rawEnroll.status) }, [rawEnroll?.status])

  // Auto-select first incomplete lesson (once lessons load)
  useEffect(() => {
    if (!defaultSet && lessons.length > 0) {
      const first = lessons.findIndex((l) => !l.isCompleted)
      setActiveIdx(first >= 0 ? first : 0)
      setDefaultSet(true)
    }
  }, [lessons, defaultSet])

  // ── Mark Lesson Complete ──────────────────────────────────────────────────
  const markComplete = useMarkLessonComplete(courseId, (data: MarkLessonCompleteResponse) => {
    setMarkingId(null)
    // Optimistically tick the lesson
    setLessons((prev) =>
      prev.map((l) => l.id === data.lessonId ? { ...l, isCompleted: true, completedAt: new Date().toISOString() } : l),
    )
    setProgress(data.progress)
    setStatus(data.status)
    // Auto-advance to next lesson
    setActiveIdx((i) => (i + 1 < lessons.length ? i + 1 : i))
  })

  // ── Submit Final Test ─────────────────────────────────────────────────────
  const finalTest = useSubmitFinalTest(courseId, (data: SubmitFinalTestResponse) => {
    setShowTestModal(false)
    setStatus(data.status)
    if (data.status === 'COMPLETED') setProgress(100)
  })

  // ── Derived ───────────────────────────────────────────────────────────────
  const activeLesson       = lessons[activeIdx] ?? null
  const completedCount     = lessons.filter((l) => l.isCompleted).length
  const allLessonsDone     = lessons.length > 0 && completedCount === lessons.length
  const testUnlocked       = allLessonsDone && (course?.hasFinalTest ?? false)
  const isLocked           = (idx: number) => idx > 0 && !lessons[idx - 1]?.isCompleted
  const isCourseComplete   = status === 'COMPLETED'
  const isCourseFailed     = status === 'FAILED'

  const handleMarkComplete = () => {
    if (!activeLesson || activeLesson.isCompleted || markingId) return
    if (devToken) {
      // Dev: optimistic only
      const updated = lessons.map((l) => l.id === activeLesson.id ? { ...l, isCompleted: true, completedAt: new Date().toISOString() } : l)
      setLessons(updated)
      const done = updated.filter((l) => l.isCompleted).length
      const newPct = Math.round((done / updated.length) * 100)
      setProgress(newPct)
      if (done === updated.length && !course?.hasFinalTest) setStatus('COMPLETED')
      else if (done > 0) setStatus('IN_PROGRESS')
      setActiveIdx((i) => (i + 1 < updated.length ? i + 1 : i))
      return
    }
    setMarkingId(activeLesson.id)
    markComplete.mutate(activeLesson.id)
  }

  const handleTestSubmit = (passed: boolean) => {
    if (devToken) {
      setStatus(passed ? 'COMPLETED' : 'FAILED')
      if (passed) setProgress(100)
      setShowTestModal(false)
      return
    }
    finalTest.mutate(passed)
  }

  // ── Error states ──────────────────────────────────────────────────────────
  const httpStatus = !devToken && isError ? getHttpStatus(error) : null
  const is400      = httpStatus === 400
  const isOtherErr = isError && !is400

  if (!devToken && isLoading) {
    return (
      <>
        <style>{`
          @keyframes cdpSkeleton { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
          .cdp-grid { grid-template-columns: 260px 1fr; }
          @media (max-width: 700px) { .cdp-grid { grid-template-columns: 1fr !important; } }
        `}</style>
        <div style={{ padding: '20px', maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ ...pulse, height: 18, width: 150, marginBottom: 20 }} />
          <div style={{ ...pulse, height: 110, borderRadius: 16, marginBottom: 20 }} />
          <SkeletonLayout />
        </div>
      </>
    )
  }

  if (is400) {
    return (
      <FullPageState
        icon={<Lock size={44} color={COLORS.muted} strokeWidth={1.4} />}
        title="Not enrolled in this course"
        body="You need to enroll before you can access lesson content."
        actions={<PrimaryBtn label="Browse Courses" onClick={() => navigate(ROUTES.INTERN.COURSES)} />}
      />
    )
  }

  if (isOtherErr) {
    return (
      <FullPageState
        icon={<AlertTriangle size={44} color="#dc2626" strokeWidth={1.4} />}
        title="Failed to load course"
        body="Something went wrong. Please try again."
        actions={<PrimaryBtn label="Retry" onClick={() => refetch()} icon={<RefreshCw size={14} />} />}
      />
    )
  }

  if (devToken && !course) {
    return (
      <FullPageState
        icon={<BookOpen size={44} color={COLORS.muted} strokeWidth={1.4} />}
        title="No dummy data for this course"
        body={`Course ID "${courseId}" has no entry in src/data/intern/courseProgress.ts.`}
        actions={<PrimaryBtn label="← My Classes" onClick={() => navigate(ROUTES.INTERN.CLASSES)} />}
      />
    )
  }

  if (!course && !isLoading) {
    return (
      <FullPageState
        icon={<BookOpen size={44} color={COLORS.muted} strokeWidth={1.4} />}
        title="Course not found"
        body="This course could not be loaded."
        actions={<PrimaryBtn label="← My Classes" onClick={() => navigate(ROUTES.INTERN.CLASSES)} />}
      />
    )
  }

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        @keyframes cdpSkeleton { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        @keyframes cdpSpin     { to { transform: rotate(360deg); } }
        @keyframes cdpModalIn  { from{opacity:0;transform:scale(0.96)} to{opacity:1;transform:scale(1)} }

        .cdp-content { font-size: ${FONT_SIZE.base}; color: ${COLORS.body}; line-height: 1.8; }
        .cdp-content p  { margin: 0 0 1.1em; }
        .cdp-content h2 { font-size: 1.1rem; font-weight: 600; color: ${COLORS.navy}; margin: 1.6em 0 0.5em; }
        .cdp-content h3 { font-size: 1rem;  font-weight: 600; color: ${COLORS.navy}; margin: 1.3em 0 0.4em; }
        .cdp-content ul, .cdp-content ol { padding-left: 1.6em; margin: 0 0 1em; }
        .cdp-content li { margin-bottom: 0.4em; }
        .cdp-content strong { font-weight: 600; color: ${COLORS.navy}; }
        .cdp-content a { color: ${COLORS.brand}; }

        .cdp-grid { grid-template-columns: 260px 1fr; }
        @media (max-width: 700px) { .cdp-grid { grid-template-columns: 1fr !important; } }
      `}</style>

      {/* Final Test Modal */}
      {showTestModal && (
        <FinalTestModal
          onClose={() => setShowTestModal(false)}
          onSubmit={handleTestSubmit}
          submitting={finalTest.isPending}
        />
      )}

      <div style={{ padding: '20px', maxWidth: '1100px', margin: '0 auto', boxSizing: 'border-box' }}>

        {/* Back */}
        <button
          onClick={() => navigate(ROUTES.INTERN.CLASSES)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginBottom: 18, background: 'none', border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm, color: COLORS.muted, padding: 0, transition: 'color 0.15s' }}
          onMouseOver={(e) => { (e.currentTarget as HTMLButtonElement).style.color = COLORS.brand }}
          onMouseOut={(e)  => { (e.currentTarget as HTMLButtonElement).style.color = COLORS.muted }}
        >
          <ChevronLeft size={15} /> Back to My Classes
        </button>

        {/* Course header */}
        <div style={{ background: 'linear-gradient(135deg, #0f3d4a 0%, #1a5566 100%)', borderRadius: 16, padding: '20px 24px', marginBottom: 20, boxShadow: SHADOW.card }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ marginBottom: 6 }}>
                <StatusBadge status={status} />
              </div>
              <h1 style={{ fontSize: 'clamp(1rem,2.5vw,1.3rem)', fontWeight: FONT_WEIGHT.bold, color: '#fff', margin: '0 0 6px', lineHeight: 1.3 }}>
                {course?.title ?? '—'}
              </h1>
              {course?.description && (
                <p style={{ fontSize: FONT_SIZE.sm, color: 'rgba(255,255,255,0.65)', margin: '0 0 14px', lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                  {course.description}
                </p>
              )}
              <HeaderProgressBar value={progress} />
            </div>
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <p style={{ fontSize: '1.75rem', fontWeight: FONT_WEIGHT.bold, color: '#fff', margin: 0, lineHeight: 1 }}>
                {completedCount}<span style={{ fontSize: '1rem', opacity: 0.6 }}>/{lessons.length}</span>
              </p>
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', margin: '4px 0 0' }}>lessons done</p>
            </div>
          </div>

          {/* Course completed banner */}
          {isCourseComplete && (
            <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: 10, background: 'rgba(74,222,128,0.15)', border: '1px solid rgba(74,222,128,0.3)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <Award size={18} color="#4ade80" />
              <p style={{ fontSize: FONT_SIZE.sm, color: '#4ade80', margin: 0, fontWeight: FONT_WEIGHT.semibold }}>
                Course completed! Check your certifications.
              </p>
              <button
                onClick={() => navigate(ROUTES.INTERN.CERTIFICATIONS)}
                style={{ marginLeft: 'auto', padding: '4px 12px', borderRadius: 8, background: 'rgba(74,222,128,0.2)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.4)', cursor: 'pointer', fontSize: 12, fontWeight: FONT_WEIGHT.semibold }}
              >
                View →
              </button>
            </div>
          )}

          {/* Course failed banner */}
          {isCourseFailed && (
            <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <XCircle size={18} color="#fca5a5" />
              <p style={{ fontSize: FONT_SIZE.sm, color: '#fca5a5', margin: 0 }}>
                You didn't pass the final test. You can retake it.
              </p>
              <button
                onClick={() => setShowTestModal(true)}
                style={{ marginLeft: 'auto', padding: '4px 12px', borderRadius: 8, background: 'rgba(239,68,68,0.2)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.4)', cursor: 'pointer', fontSize: 12, fontWeight: FONT_WEIGHT.semibold }}
              >
                Retry Test
              </button>
            </div>
          )}
        </div>

        {/* Two-column grid */}
        <div className="cdp-grid" style={{ display: 'grid', gap: 20, alignItems: 'start' }}>

          {/* Sidebar */}
          <div style={{ background: COLORS.white, borderRadius: 14, padding: '12px 10px', border: `1px solid ${COLORS.divider}`, boxShadow: SHADOW.card, position: 'sticky', top: 16, maxHeight: 'calc(100vh - 100px)', overflowY: 'auto' }}>
            <p style={{ fontSize: 10, fontWeight: FONT_WEIGHT.semibold, color: COLORS.muted, textTransform: 'uppercase', letterSpacing: '0.6px', margin: '0 2px 8px' }}>
              {lessons.length} Lesson{lessons.length !== 1 ? 's' : ''}
            </p>

            {lessons.length === 0 ? (
              <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, padding: '12px 4px' }}>No lessons yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {lessons.map((lesson, idx) => (
                  <LessonSidebarItem
                    key={lesson.id} lesson={lesson} index={idx}
                    isActive={idx === activeIdx} locked={isLocked(idx)}
                    onClick={() => { if (!isLocked(idx)) setActiveIdx(idx) }}
                  />
                ))}
              </div>
            )}

            {/* Final test status in sidebar */}
            {course?.hasFinalTest && (
              <div style={{ marginTop: 10 }}>
                {isCourseComplete ? (
                  <div style={{ padding: '8px 10px', borderRadius: 9, background: '#dcfce7', border: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <CheckCircle size={13} color="#16a34a" strokeWidth={2.2} />
                    <span style={{ fontSize: 11, color: '#15803d', fontWeight: FONT_WEIGHT.semibold }}>Final test passed</span>
                  </div>
                ) : isCourseFailed ? (
                  <div style={{ padding: '8px 10px', borderRadius: 9, background: '#fee2e2', border: '1px solid #fca5a5', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <XCircle size={13} color="#dc2626" strokeWidth={2} />
                    <span style={{ fontSize: 11, color: '#dc2626', fontWeight: FONT_WEIGHT.semibold }}>Test failed</span>
                  </div>
                ) : testUnlocked ? (
                  <button
                    onClick={() => setShowTestModal(true)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 9, background: COLORS.brandLight, border: `1px solid ${COLORS.brandBorder}`, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, transition: 'opacity 0.15s' }}
                    onMouseOver={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.8' }}
                    onMouseOut={(e)  => { (e.currentTarget as HTMLButtonElement).style.opacity = '1' }}
                  >
                    <Trophy size={13} color={COLORS.brand} />
                    <span style={{ fontSize: 11, color: COLORS.brand, fontWeight: FONT_WEIGHT.semibold }}>Take Final Test</span>
                  </button>
                ) : (
                  <div style={{ padding: '8px 10px', borderRadius: 9, background: COLORS.inputBg, border: `1px dashed ${COLORS.inputBorder}`, display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Lock size={12} color={COLORS.muted} />
                    <span style={{ fontSize: 11, color: COLORS.muted }}>Final test — complete all lessons first</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Content panel */}
          <div style={{ background: COLORS.white, borderRadius: 14, padding: '22px 24px', border: `1px solid ${COLORS.divider}`, boxShadow: SHADOW.card, minHeight: 420 }}>
            {!activeLesson ? (
              <div style={{ padding: '56px 0', textAlign: 'center', color: COLORS.muted }}>
                <PlayCircle size={40} strokeWidth={1.4} style={{ marginBottom: 12 }} />
                <p style={{ fontSize: FONT_SIZE.sm, margin: 0 }}>Select a lesson from the list to begin.</p>
              </div>
            ) : (
              <>
                {/* Lesson header */}
                <div style={{ marginBottom: 20, paddingBottom: 16, borderBottom: `1px solid ${COLORS.divider}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                    {activeLesson.isCompleted
                      ? <CheckCircle size={15} color="#16a34a" strokeWidth={2.2} />
                      : <PlayCircle  size={15} color={COLORS.brand} strokeWidth={1.8} />
                    }
                    <span style={{ fontSize: 11, fontWeight: FONT_WEIGHT.semibold, color: COLORS.muted, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Lesson {activeIdx + 1} of {lessons.length}
                    </span>
                    {activeLesson.isCompleted && (
                      <span style={{ fontSize: 11, fontWeight: 600, color: '#16a34a', background: '#dcfce7', borderRadius: 999, padding: '1px 8px' }}>
                        Completed
                      </span>
                    )}
                  </div>
                  <h2 style={{ fontSize: 'clamp(1rem,2.5vw,1.2rem)', fontWeight: FONT_WEIGHT.bold, color: COLORS.navy, margin: '0 0 4px', lineHeight: 1.3 }}>
                    {activeLesson.title}
                  </h2>
                  <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>
                    {activeLesson.durationMin} min
                    {activeLesson.completedAt && ` · Completed ${fmtDate(activeLesson.completedAt)}`}
                  </p>
                </div>

                {/* Lesson content */}
                <LessonBody lesson={activeLesson} />

                {/* Footer */}
                <div style={{ marginTop: 32, paddingTop: 20, borderTop: `1px solid ${COLORS.divider}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>

                  {/* Previous */}
                  <button
                    onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                    disabled={activeIdx === 0}
                    style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '8px 14px', borderRadius: 8, border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, color: COLORS.body, cursor: activeIdx === 0 ? 'not-allowed' : 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium, opacity: activeIdx === 0 ? 0.4 : 1, transition: 'opacity 0.15s' }}
                  >
                    <ChevronLeft size={14} /> Previous
                  </button>

                  {/* Centre: Mark Complete or final test CTA */}
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    {!activeLesson.isCompleted && !isCourseComplete ? (
                      <button
                        onClick={handleMarkComplete}
                        disabled={!!markingId}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 8, background: COLORS.brand, color: '#fff', border: 'none', cursor: markingId ? 'not-allowed' : 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, opacity: markingId ? 0.65 : 1, transition: 'opacity 0.15s' }}
                      >
                        {markingId === activeLesson.id
                          ? <><Loader size={14} style={{ animation: 'cdpSpin 0.7s linear infinite' }} /> Marking…</>
                          : <><CheckCircle size={14} /> Mark as Complete</>
                        }
                      </button>
                    ) : activeLesson.isCompleted && testUnlocked && !isCourseComplete ? (
                      /* Show Take Final Test when last lesson is complete and test is unlocked */
                      activeIdx === lessons.length - 1 && (
                        <button
                          onClick={() => setShowTestModal(true)}
                          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 8, background: '#16a34a', color: '#fff', border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold }}
                        >
                          <Trophy size={14} /> Take Final Test
                        </button>
                      )
                    ) : isCourseFailed ? (
                      <button
                        onClick={() => setShowTestModal(true)}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 8, background: '#dc2626', color: '#fff', border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold }}
                      >
                        <RefreshCw size={14} /> Retry Final Test
                      </button>
                    ) : null}
                  </div>

                  {/* Next */}
                  {activeIdx < lessons.length - 1 ? (
                    <button
                      onClick={() => { if (!isLocked(activeIdx + 1)) setActiveIdx((i) => i + 1) }}
                      disabled={isLocked(activeIdx + 1)}
                      title={isLocked(activeIdx + 1) ? 'Complete this lesson first' : 'Next lesson'}
                      style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '8px 14px', borderRadius: 8, background: COLORS.brand, color: '#fff', border: 'none', cursor: isLocked(activeIdx + 1) ? 'not-allowed' : 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, opacity: isLocked(activeIdx + 1) ? 0.4 : 1, transition: 'opacity 0.15s' }}
                    >
                      Next <ChevronRight size={14} />
                    </button>
                  ) : (
                    <div style={{ minWidth: 80 }} /> /* spacer to keep layout balanced */
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
