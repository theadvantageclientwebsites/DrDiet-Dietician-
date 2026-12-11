/**
 * InternDashboard — Intern's own dashboard
 *
 * Data sources — intern-scoped only (no admin APIs):
 *   GET /intern/profile          → own profile + stats
 *   GET /courses                 → available courses
 *   GET /intern/certifications   → earned certificates
 *
 * All edge cases: loading skeletons, error state, empty state,
 * API-unavailable graceful degradation (dev fake token).
 * Responsive: collapses gracefully on mobile.
 */
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen, Award, User, AlertTriangle,
  RefreshCw, ChevronRight, GraduationCap,
  CheckCircle, Clock, PlayCircle,
} from 'lucide-react'
import { internService } from '@/services/api/intern.service'
import { useAuthStore } from '@/store/authStore'
import { isDevToken } from '@/lib/devToken'
import MediaImg from '@/components/shared/MediaImg'
import { COLORS, FONT_SIZE, FONT_WEIGHT, SHADOW } from '@/config/theme'
import { ROUTES } from '@/config/routes'
import type { InternCourse, InternCertification, Intern } from '@/types'
import { dummyInternProfile, dummyCourses, dummyCertificationsList } from '@/data/intern'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getInitials(name: string | null | undefined): string {
  if (!name?.trim()) return '?'
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('')
}

function getAvatarColor(name: string | null | undefined): string {
  const PALETTE = ['#1a6b7a', '#0891b2', '#7c3aed', '#059669', '#d97706', '#be185d']
  if (!name) return PALETTE[0]
  const idx = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % PALETTE.length
  return PALETTE[idx]
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
  catch { return '—' }
}

/** True when the error is a network/CORS error or a 401/403 (no backend / dev mode) */
function isApiUnavailable(err: unknown): boolean {
  if (err == null) return true   // null / undefined — treat as unavailable, not a real app error
  const e = err as { response?: { status?: number }; code?: string }
  if (!e.response) return true  // network error — no backend running
  const s = e.response.status ?? 0
  return s === 401 || s === 403 || s === 404  // token not accepted or endpoint not found yet
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Avatar({ name, photoUrl, size = 48 }: { name?: string | null; photoUrl?: string | null; size?: number }) {
  if (photoUrl) {
    return (
      <div style={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden', flexShrink: 0 }}>
        <MediaImg src={photoUrl} alt={name ?? 'avatar'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
    )
  }
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: getAvatarColor(name), color: '#fff',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.33, fontWeight: FONT_WEIGHT.bold,
    }}>
      {getInitials(name)}
    </div>
  )
}

function StatCard({
  icon, label, value, sub, accent = COLORS.brand, dark = false,
}: {
  icon: React.ReactNode; label: string; value: string | number; sub?: string
  accent?: string; dark?: boolean
}) {
  if (dark) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #0f3d4a 0%, #1a5566 100%)',
        borderRadius: 16, padding: '20px', boxShadow: SHADOW.card,
        display: 'flex', flexDirection: 'column', gap: 6, position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', right: 14, top: 14, opacity: 0.12, color: '#fff' }}>{icon}</div>
        {sub && <span style={{ fontSize: 11, fontWeight: 600, color: '#86efac' }}>{sub}</span>}
        <p style={{ fontSize: FONT_SIZE.sm, color: 'rgba(255,255,255,0.65)', margin: 0 }}>{label}</p>
        <p style={{ fontSize: '1.75rem', fontWeight: FONT_WEIGHT.bold, color: '#fff', margin: 0, lineHeight: 1 }}>{value}</p>
      </div>
    )
  }
  return (
    <div style={{
      background: COLORS.white, borderRadius: 16, padding: '20px',
      boxShadow: SHADOW.card, border: `1px solid ${COLORS.divider}`,
      display: 'flex', flexDirection: 'column', gap: 6,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12, background: COLORS.brandLight,
          display: 'flex', alignItems: 'center', justifyContent: 'center', color: accent,
        }}>{icon}</div>
        {sub && <span style={{ fontSize: 11, fontWeight: 600, color: accent }}>{sub}</span>}
      </div>
      <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: '4px 0 0' }}>{label}</p>
      <p style={{ fontSize: '1.75rem', fontWeight: FONT_WEIGHT.bold, color: COLORS.navy, margin: 0, lineHeight: 1 }}>{value}</p>
    </div>
  )
}

const pulse: React.CSSProperties = {
  background: 'linear-gradient(90deg, #e6edf0 25%, #f0f4f6 50%, #e6edf0 75%)',
  backgroundSize: '400% 100%',
  animation: 'idSkeleton 1.4s ease infinite',
  borderRadius: 8,
}

function SkeletonCard() {
  return (
    <div style={{ background: COLORS.white, borderRadius: 16, padding: 20, border: `1px solid ${COLORS.divider}`, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ ...pulse, width: 44, height: 44, borderRadius: 12 }} />
      <div style={{ ...pulse, width: '60%', height: 12 }} />
      <div style={{ ...pulse, width: '40%', height: 24 }} />
    </div>
  )
}

function CourseCard({ course, onGo }: { course: InternCourse; onGo: () => void }) {
  return (
    <div
      onClick={onGo}
      style={{
        background: COLORS.white, borderRadius: 12, padding: '14px 16px',
        border: `1px solid ${COLORS.divider}`, boxShadow: SHADOW.card,
        display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer',
        transition: 'box-shadow 0.15s, border-color 0.15s',
      }}
      onMouseOver={(e) => {
        const el = e.currentTarget as HTMLDivElement
        el.style.borderColor = COLORS.brandBorder
        el.style.boxShadow = `0 2px 12px rgba(26,107,122,0.12)`
      }}
      onMouseOut={(e) => {
        const el = e.currentTarget as HTMLDivElement
        el.style.borderColor = COLORS.divider
        el.style.boxShadow = SHADOW.card
      }}
    >
      <div style={{
        width: 42, height: 42, borderRadius: 10, background: COLORS.brandLight, flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', color: COLORS.brand,
      }}>
        <PlayCircle size={20} strokeWidth={1.8} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {course.title}
        </p>
        <p style={{ fontSize: 11, color: COLORS.muted, margin: '3px 0 0' }}>
          {course.totalLessons ?? 0} lesson{(course.totalLessons ?? 0) !== 1 ? 's' : ''}
          {course.hasFinalTest ? ' · includes test' : ''}
        </p>
      </div>
      <ChevronRight size={16} color={COLORS.muted} style={{ flexShrink: 0 }} />
    </div>
  )
}

function CertCard({ cert }: { cert: InternCertification }) {
  const title = cert.course?.title ?? '—'
  const fileUrl = ''   // list endpoint has no fileUrl; go to Certifications page
  return (
    <div style={{
      background: COLORS.white, borderRadius: 12, padding: '14px 16px',
      border: `1px solid ${COLORS.divider}`, boxShadow: SHADOW.card,
      display: 'flex', alignItems: 'center', gap: 14,
    }}>
      <div style={{
        width: 42, height: 42, borderRadius: 10, background: '#dcfce7', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a',
      }}>
        <CheckCircle size={20} strokeWidth={1.8} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {title}
        </p>
        <p style={{ fontSize: 11, color: COLORS.muted, margin: '3px 0 0' }}>
          Issued {formatDate(cert.issuedAt)}
        </p>
      </div>
      {fileUrl && (
        <a
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          style={{ fontSize: 11, fontWeight: FONT_WEIGHT.semibold, color: COLORS.brand, textDecoration: 'none', flexShrink: 0 }}
        >
          Download
        </a>
      )}
    </div>
  )
}

function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
      <h2 style={{ fontSize: FONT_SIZE.md, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: 0 }}>{title}</h2>
      {action && onAction && (
        <button onClick={onAction} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium, color: COLORS.brand }}>
          {action} →
        </button>
      )}
    </div>
  )
}

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div style={{ padding: '24px', textAlign: 'center', borderRadius: 12, border: `1px dashed ${COLORS.inputBorder}`, background: COLORS.inputBg }}>
      <AlertTriangle size={24} color="#dc2626" strokeWidth={1.5} style={{ marginBottom: 8 }} />
      <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: '0 0 12px' }}>{message}</p>
      <button onClick={onRetry} style={{
        display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px',
        borderRadius: 8, background: COLORS.brand, color: '#fff', border: 'none',
        cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium,
      }}>
        <RefreshCw size={13} /> Retry
      </button>
    </div>
  )
}

function DevNotice() {
  return (
    <div style={{
      padding: '12px 16px', borderRadius: 10, background: '#fffbeb',
      border: '1px solid #fde68a', marginBottom: 20,
      display: 'flex', alignItems: 'flex-start', gap: 10,
    }}>
      <Clock size={16} color="#d97706" style={{ flexShrink: 0, marginTop: 1 }} />
      <p style={{ fontSize: FONT_SIZE.sm, color: '#92400e', margin: 0, lineHeight: 1.5 }}>
        <strong>Dev mode:</strong> Showing dummy data — no backend connected.
        Log in with real credentials to see live data.
      </p>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function InternDashboard() {
  const navigate  = useNavigate()
  const { user }  = useAuthStore()
  const devToken  = isDevToken()

  // ── Profile ───────────────────────────────────────────────────────────────
  const {
    data: profileData,
    isLoading: profileLoading,
    isError: profileError,
    error: profileErr,
    refetch: refetchProfile,
  } = useQuery({
    queryKey: ['intern', 'profile'],
    queryFn: () => internService.getProfile(),
    retry: 1,
    enabled: !devToken,  // skip API in dev mode — no backend
  })

  // ── Courses ───────────────────────────────────────────────────────────────
  const {
    data: coursesData,
    isLoading: coursesLoading,
    isError: coursesError,
    error: coursesErr,
    refetch: refetchCourses,
  } = useQuery({
    queryKey: ['intern', 'courses'],
    queryFn: () => internService.getCourses(),
    retry: 1,
    enabled: !devToken,
  })

  // ── Certifications ────────────────────────────────────────────────────────
  const {
    data: certsData,
    isLoading: certsLoading,
    isError: certsError,
    error: certsErr,
    refetch: refetchCerts,
  } = useQuery({
    queryKey: ['intern', 'certifications'],
    queryFn: () => internService.getCertificates(),
    retry: 1,
    enabled: !devToken,
  })

  // ── Derived values ────────────────────────────────────────────────────────
  // In dev mode (fake token) fall back to dummy data so the UI is fully populated.
  const profile   : Intern | null          = devToken ? dummyInternProfile    : (profileData?.data ?? null)
  const courses   : InternCourse[]         = devToken ? dummyCourses           : (coursesData?.data?.items ?? [])
  // getCertificates may return paginated {items:[]} or legacy array — handle both
  const rawCerts                           = devToken ? dummyCertificationsList : (certsData?.data ?? [])
  const certs     : InternCertification[]  = (() => {
    if (!rawCerts) return []
    if (Array.isArray(rawCerts)) return rawCerts as InternCertification[]
    const r = rawCerts as { items?: unknown }
    return Array.isArray(r.items) ? r.items as InternCertification[] : []
  })()

  const displayName = profile?.fullName ?? user?.fullName ?? 'Intern'
  const photoUrl    = profile?.avatar ?? null

  // Stats derived from real data (or zeros in dev)
  const totalCourses  = courses.length
  const totalCerts    = certs.length
  const semester      = profile?.semester ?? '—'
  const university    = profile?.universityName ?? '—'

  // Show real API errors only when not in dev mode and not a 401/403
  const showProfileError  = !devToken && profileError  && !isApiUnavailable(profileErr)
  const showCoursesError  = !devToken && coursesError  && !isApiUnavailable(coursesErr)
  const showCertsError    = !devToken && certsError    && !isApiUnavailable(certsErr)

  const anyLoading = profileLoading || coursesLoading || certsLoading

  return (
    <>
      <style>{`
        @keyframes idSkeleton {
          0%   { background-position: 200% 0 }
          100% { background-position: -200% 0 }
        }
      `}</style>

      <div style={{ padding: '20px', maxWidth: '1100px', margin: '0 auto', boxSizing: 'border-box' }}>

        {/* Dev mode notice */}
        {devToken && <DevNotice />}

        {/* ── Header: welcome + profile summary ──────────────────────── */}
        <div style={{
          background: 'linear-gradient(135deg, #0f3d4a 0%, #1a5566 100%)',
          borderRadius: 16, padding: '24px', marginBottom: 24,
          display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap',
          boxShadow: SHADOW.card,
        }}>
          {profileLoading
            ? <div style={{ ...pulse, width: 64, height: 64, borderRadius: '50%' }} />
            : <Avatar name={displayName} photoUrl={photoUrl} size={64} />
          }
          <div style={{ flex: 1, minWidth: 0 }}>
            {profileLoading
              ? <>
                  <div style={{ ...pulse, width: 160, height: 20, marginBottom: 8 }} />
                  <div style={{ ...pulse, width: 120, height: 13 }} />
                </>
              : <>
                  <h1 style={{ fontSize: '1.25rem', fontWeight: FONT_WEIGHT.bold, color: '#fff', margin: '0 0 4px' }}>
                    Welcome back, {displayName.split(' ')[0]}!
                  </h1>
                  <p style={{ fontSize: FONT_SIZE.sm, color: 'rgba(255,255,255,0.65)', margin: 0 }}>
                    {university !== '—' ? university : 'Your internship dashboard'}
                    {semester !== '—' ? ` · Semester ${semester}` : ''}
                  </p>
                </>
            }
          </div>
          <button
            onClick={() => navigate(ROUTES.INTERN.PROFILE)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px',
              borderRadius: 8, background: 'rgba(255,255,255,0.12)', color: '#fff',
              border: '1px solid rgba(255,255,255,0.2)', cursor: 'pointer',
              fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium, flexShrink: 0,
              transition: 'background 0.15s',
            }}
            onMouseOver={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.22)' }}
            onMouseOut={(e)  => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.12)' }}
          >
            <User size={14} /> View Profile
          </button>
        </div>

        {/* Profile fetch error (real error, not 401) */}
        {showProfileError && (
          <div style={{ marginBottom: 20 }}>
            <ErrorBlock message="Could not load your profile." onRetry={refetchProfile} />
          </div>
        )}

        {/* ── Stat cards ───────────────────────────────────────────────── */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 16, marginBottom: 28,
        }}>
          {anyLoading && !devToken
            ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
            : <>
                <StatCard
                  icon={<BookOpen size={20} />}
                  label="Available Courses"
                  value={totalCourses}
                  sub={totalCourses > 0 ? 'Enroll now' : undefined}
                  dark
                />
                <StatCard
                  icon={<Award size={20} />}
                  label="Certificates Earned"
                  value={totalCerts}
                  sub={totalCerts > 0 ? `${totalCerts} issued` : undefined}
                  accent="#16a34a"
                />
                <StatCard
                  icon={<GraduationCap size={20} />}
                  label="Current Semester"
                  value={semester}
                  sub={profile?.specialization ?? undefined}
                  accent={COLORS.brandMid}
                />
              </>
          }
        </div>

        {/* ── Two-column layout: courses + certs ───────────────────────── */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 24,
        }}>

          {/* Courses section */}
          <div>
            <SectionHeader
              title="Available Courses"
              action="See all"
              onAction={() => navigate(ROUTES.INTERN.COURSES)}
            />

            {coursesLoading && !devToken
              ? Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} style={{ marginBottom: 10, background: COLORS.white, borderRadius: 12, padding: '14px 16px', border: `1px solid ${COLORS.divider}`, display: 'flex', gap: 14, alignItems: 'center' }}>
                    <div style={{ ...pulse, width: 42, height: 42, borderRadius: 10, flexShrink: 0 }} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ ...pulse, width: '70%', height: 12 }} />
                      <div style={{ ...pulse, width: '45%', height: 10 }} />
                    </div>
                  </div>
                ))
              : showCoursesError
              ? <ErrorBlock message="Could not load courses." onRetry={refetchCourses} />
              : courses.length === 0
              ? (
                  <div style={{ padding: '24px', textAlign: 'center', borderRadius: 12, border: `1px dashed ${COLORS.inputBorder}`, background: COLORS.inputBg }}>
                    <BookOpen size={28} color={COLORS.muted} strokeWidth={1.5} style={{ marginBottom: 8 }} />
                    <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>No courses available yet</p>
                  </div>
                )
              : courses.slice(0, 4).map((course) => (
                  <div key={course.id} style={{ marginBottom: 10 }}>
                    <CourseCard
                      course={course}
                      onGo={() => navigate(ROUTES.INTERN.COURSE_DETAIL.replace(':id', course.id))}
                    />
                  </div>
                ))
            }
          </div>

          {/* Certifications section */}
          <div>
            <SectionHeader
              title="My Certifications"
              action="See all"
              onAction={() => navigate(ROUTES.INTERN.CERTIFICATIONS)}
            />

            {certsLoading && !devToken
              ? Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} style={{ marginBottom: 10, background: COLORS.white, borderRadius: 12, padding: '14px 16px', border: `1px solid ${COLORS.divider}`, display: 'flex', gap: 14, alignItems: 'center' }}>
                    <div style={{ ...pulse, width: 42, height: 42, borderRadius: 10, flexShrink: 0 }} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ ...pulse, width: '65%', height: 12 }} />
                      <div style={{ ...pulse, width: '40%', height: 10 }} />
                    </div>
                  </div>
                ))
              : showCertsError
              ? <ErrorBlock message="Could not load certifications." onRetry={refetchCerts} />
              : certs.length === 0
              ? (
                  <div style={{ padding: '24px', textAlign: 'center', borderRadius: 12, border: `1px dashed ${COLORS.inputBorder}`, background: COLORS.inputBg }}>
                    <Award size={28} color={COLORS.muted} strokeWidth={1.5} style={{ marginBottom: 8 }} />
                    <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>No certifications earned yet</p>
                    <button
                      onClick={() => navigate(ROUTES.INTERN.COURSES)}
                      style={{ marginTop: 10, padding: '6px 14px', borderRadius: 8, background: COLORS.brandLight, color: COLORS.brand, border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium }}
                    >
                      Start a course
                    </button>
                  </div>
                )
              : certs.map((cert) => (
                  <div key={cert.id} style={{ marginBottom: 10 }}>
                    <CertCard cert={cert} />
                  </div>
                ))
            }
          </div>

        </div>

        {/* ── Quick links ──────────────────────────────────────────────── */}
        <div style={{ marginTop: 28 }}>
          <SectionHeader title="Quick Actions" />
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: 12,
          }}>
            {[
              { label: 'My Courses',       icon: <BookOpen size={18} />,      route: ROUTES.INTERN.COURSES        },
              { label: 'Classes',          icon: <PlayCircle size={18} />,    route: ROUTES.INTERN.CLASSES        },
              { label: 'Certifications',   icon: <Award size={18} />,         route: ROUTES.INTERN.CERTIFICATIONS },
              { label: 'eBooks',           icon: <GraduationCap size={18} />, route: ROUTES.INTERN.EBOOKS         },
              { label: 'Profile',          icon: <User size={18} />,          route: ROUTES.INTERN.PROFILE        },
            ].map(({ label, icon, route }) => (
              <button
                key={label}
                onClick={() => navigate(route)}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                  padding: '16px 12px', borderRadius: 12,
                  background: COLORS.white, border: `1px solid ${COLORS.divider}`,
                  cursor: 'pointer', boxShadow: SHADOW.card,
                  transition: 'border-color 0.15s, box-shadow 0.15s',
                  color: COLORS.body,
                }}
                onMouseOver={(e) => {
                  const el = e.currentTarget as HTMLButtonElement
                  el.style.borderColor = COLORS.brandBorder
                  el.style.boxShadow = `0 2px 10px rgba(26,107,122,0.10)`
                }}
                onMouseOut={(e) => {
                  const el = e.currentTarget as HTMLButtonElement
                  el.style.borderColor = COLORS.divider
                  el.style.boxShadow = SHADOW.card
                }}
              >
                <div style={{ color: COLORS.brand }}>{icon}</div>
                <span style={{ fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium, color: COLORS.navy }}>{label}</span>
              </button>
            ))}
          </div>
        </div>

      </div>
    </>
  )
}
