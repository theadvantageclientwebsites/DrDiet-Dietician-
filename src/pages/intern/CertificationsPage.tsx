/**
 * CertificationsPage — My Certifications
 *
 * APIs:
 *   GET /intern/certifications          → list (useInternCertifications)
 *   GET /intern/certifications/:id      → detail modal (useInternCertificationDetail)
 *
 * Dev mode: dummyCertificationsList + dummyCertificationDetails
 *
 * Features:
 *   - Paginated certification card grid
 *   - Click any card → opens certificate detail modal (full cert render)
 *   - Certificate modal shows intern name, university, course, instructor,
 *     specialization, semester, dates — ready to print / save
 *   - Loading skeletons, error state with retry, empty state
 *   - All null/undefined fields handled with safe fallbacks
 */
import { useState } from 'react'
import {
  Award, Calendar, User, BookOpen,
  AlertTriangle, RefreshCw, ChevronLeft, ChevronRight,
  X, Download, GraduationCap, CheckCircle,
} from 'lucide-react'
import { useInternCertifications, useInternCertificationDetail, CERTS_LIMIT } from '@/hooks/useInternCertifications'
import { isDevToken } from '@/lib/devToken'
import { COLORS, FONT_SIZE, FONT_WEIGHT, SHADOW } from '@/config/theme'
import type { InternCertification, InternCertificationDetail } from '@/types'
import { dummyCertificationsList, dummyCertificationDetails } from '@/data/intern'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) }
  catch { return '—' }
}

function safe(val: string | number | null | undefined, fallback = '—'): string {
  if (val === null || val === undefined || val === '') return fallback
  return String(val)
}

const pulse: React.CSSProperties = {
  background: 'linear-gradient(90deg,#e6edf0 25%,#f0f4f6 50%,#e6edf0 75%)',
  backgroundSize: '400% 100%',
  animation: 'certSkeleton 1.4s ease infinite',
  borderRadius: 8,
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function CertCard({ cert, onClick }: { cert: InternCertification; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: COLORS.white, borderRadius: 14, padding: '20px',
        border: `1px solid ${COLORS.divider}`, boxShadow: SHADOW.card,
        cursor: 'pointer', transition: 'box-shadow 0.15s, border-color 0.15s',
        display: 'flex', flexDirection: 'column', gap: 14,
      }}
      onMouseOver={(e) => {
        const el = e.currentTarget as HTMLDivElement
        el.style.boxShadow = '0 4px 18px rgba(26,107,122,0.14)'
        el.style.borderColor = COLORS.brandBorder
      }}
      onMouseOut={(e) => {
        const el = e.currentTarget as HTMLDivElement
        el.style.boxShadow = SHADOW.card
        el.style.borderColor = COLORS.divider
      }}
    >
      {/* Top: icon + category */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ width: 48, height: 48, borderRadius: 12, background: 'linear-gradient(135deg,#0f3d4a,#1a6b7a)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Award size={22} color="#86efac" strokeWidth={1.8} />
        </div>
        <span style={{ fontSize: 11, fontWeight: 600, color: COLORS.brand, background: COLORS.brandLight, borderRadius: 999, padding: '2px 10px', whiteSpace: 'nowrap' }}>
          {safe(cert.course?.category, 'General')}
        </span>
      </div>

      {/* Course title */}
      <div>
        <p style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.bold, color: COLORS.navy, margin: '0 0 4px', lineHeight: 1.35 }}>
          {safe(cert.course?.title)}
        </p>
        <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>
          By {safe(cert.course?.instructor)}
        </p>
      </div>

      {/* Meta */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, borderTop: `1px solid ${COLORS.divider}`, paddingTop: 12 }}>
        <span style={{ fontSize: 11, color: COLORS.muted, display: 'flex', alignItems: 'center', gap: 5 }}>
          <User size={11} /> {safe(cert.internName)}
        </span>
        <span style={{ fontSize: 11, color: COLORS.muted, display: 'flex', alignItems: 'center', gap: 5 }}>
          <GraduationCap size={11} /> {safe(cert.universityName)}
        </span>
        <span style={{ fontSize: 11, color: COLORS.muted, display: 'flex', alignItems: 'center', gap: 5 }}>
          <Calendar size={11} /> Issued {fmtDate(cert.issuedAt)}
        </span>
      </div>

      {/* CTA */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: COLORS.brand, fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold }}>
        <CheckCircle size={14} /> View Certificate
      </div>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div style={{ background: COLORS.white, borderRadius: 14, padding: 20, border: `1px solid ${COLORS.divider}`, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ ...pulse, width: 48, height: 48, borderRadius: 12 }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ ...pulse, height: 14, width: '80%' }} />
        <div style={{ ...pulse, height: 11, width: '50%' }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, borderTop: `1px solid ${COLORS.divider}`, paddingTop: 12 }}>
        {[70, 85, 60].map((w, i) => <div key={i} style={{ ...pulse, height: 11, width: `${w}%` }} />)}
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '64px 24px', borderRadius: 14, border: `1.5px dashed ${COLORS.inputBorder}`, background: COLORS.inputBg }}>
      <Award size={40} color={COLORS.muted} strokeWidth={1.4} style={{ marginBottom: 14 }} />
      <p style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: '0 0 6px' }}>No certifications yet</p>
      <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>Complete a course to earn your first certificate.</p>
    </div>
  )
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '64px 24px', borderRadius: 14, border: '1.5px dashed #fca5a5', background: '#fff5f5' }}>
      <AlertTriangle size={40} color="#dc2626" strokeWidth={1.4} style={{ marginBottom: 14 }} />
      <p style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: '0 0 14px' }}>Failed to load certifications</p>
      <button onClick={onRetry} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 18px', borderRadius: 8, background: COLORS.brand, color: '#fff', border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium }}>
        <RefreshCw size={14} /> Retry
      </button>
    </div>
  )
}

/** Full certificate detail modal */
function CertDetailModal({ certId, devToken, onClose }: {
  certId:    string
  devToken:  boolean
  onClose:   () => void
}) {
  const { cert: apiCert, isLoading, isError, refetch } = useInternCertificationDetail(devToken ? null : certId)
  const cert: InternCertificationDetail | null = devToken
    ? (dummyCertificationDetails[certId] ?? null)
    : apiCert

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(8,24,32,0.6)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div style={{ background: COLORS.white, borderRadius: 18, maxWidth: 580, width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 8px 40px rgba(0,0,0,0.2)', animation: 'certModalIn 0.2s ease' }}>

        {/* Modal header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 24px', borderBottom: `1px solid ${COLORS.divider}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Award size={18} color={COLORS.brand} />
            <span style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.bold, color: COLORS.navy }}>Certificate</span>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: COLORS.muted, padding: 4, display: 'flex' }}>
            <X size={18} />
          </button>
        </div>

        {/* Loading */}
        {!devToken && isLoading && (
          <div style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[80, 55, 65, 70].map((w, i) => <div key={i} style={{ ...pulse, height: 14, width: `${w}%` }} />)}
          </div>
        )}

        {/* Error */}
        {!devToken && isError && (
          <div style={{ padding: 32, textAlign: 'center' }}>
            <AlertTriangle size={32} color="#dc2626" strokeWidth={1.4} style={{ marginBottom: 10 }} />
            <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: '0 0 14px' }}>Could not load certificate details.</p>
            <button onClick={() => refetch()} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 16px', borderRadius: 8, background: COLORS.brand, color: '#fff', border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm }}>
              <RefreshCw size={13} /> Retry
            </button>
          </div>
        )}

        {/* Not found */}
        {devToken && !cert && (
          <div style={{ padding: 32, textAlign: 'center' }}>
            <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted }}>No detail data for cert ID: {certId}</p>
          </div>
        )}

        {/* Certificate render */}
        {cert && (
          <div style={{ padding: '0 24px 28px' }}>
            {/* Certificate card */}
            <div style={{ margin: '24px 0 20px', borderRadius: 14, overflow: 'hidden', border: `2px solid ${COLORS.brandBorder}` }}>
              {/* Header banner */}
              <div style={{ background: 'linear-gradient(135deg,#0f3d4a 0%,#1a5566 100%)', padding: '24px 24px 20px', textAlign: 'center' }}>
                <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                  <Award size={28} color="#86efac" strokeWidth={1.8} />
                </div>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '1.5px' }}>Certificate of Completion</p>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', margin: 0 }}>DrDiet Therapy</p>
              </div>

              {/* Body */}
              <div style={{ padding: '24px', background: '#fafcfd' }}>
                <p style={{ fontSize: 11, color: COLORS.muted, textAlign: 'center', margin: '0 0 4px' }}>This certifies that</p>
                <p style={{ fontSize: '1.4rem', fontWeight: FONT_WEIGHT.bold, color: COLORS.navy, textAlign: 'center', margin: '0 0 4px' }}>
                  {safe(cert.internName)}
                </p>
                <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, textAlign: 'center', margin: '0 0 20px' }}>
                  {safe(cert.universityName)}
                  {cert.specialization && ` · ${cert.specialization}`}
                  {cert.semester !== null && cert.semester !== undefined && ` · Semester ${cert.semester}`}
                </p>

                <p style={{ fontSize: 11, color: COLORS.muted, textAlign: 'center', margin: '0 0 6px' }}>has successfully completed</p>
                <p style={{ fontSize: '1.1rem', fontWeight: FONT_WEIGHT.bold, color: COLORS.brand, textAlign: 'center', margin: '0 0 4px' }}>
                  {safe(cert.course?.title)}
                </p>
                <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, textAlign: 'center', margin: '0 0 20px' }}>
                  {safe(cert.course?.category)} · {safe(cert.course?.duration)}
                </p>

                {/* Detail rows */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 24px', borderTop: `1px solid ${COLORS.divider}`, paddingTop: 16 }}>
                  {[
                    { label: 'Instructor',    value: safe(cert.course?.instructor) },
                    { label: 'Completed',     value: fmtDate(cert.completedAt) },
                    { label: 'Enrolled',      value: fmtDate(cert.enrolledAt) },
                    { label: 'Issued On',     value: fmtDate(cert.issuedAt) },
                  ].map(({ label, value }) => (
                    <div key={label}>
                      <p style={{ fontSize: 10, fontWeight: FONT_WEIGHT.semibold, color: COLORS.muted, textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 2px' }}>{label}</p>
                      <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.navy, fontWeight: FONT_WEIGHT.medium, margin: 0 }}>{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button onClick={onClose} style={{ padding: '8px 18px', borderRadius: 8, border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, color: COLORS.body, cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium }}>
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CertificationsPage() {
  const devToken = isDevToken()
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const { certs: apiCerts, pagination, isLoading, isFetching, isError, refetch } =
    useInternCertifications(page, CERTS_LIMIT)

  const certs: InternCertification[] = devToken ? dummyCertificationsList : apiCerts

  const totalItems = devToken ? certs.length          : (pagination.totalItems ?? 0)
  const totalPages = devToken ? 1                     : Math.max(1, pagination.totalPages ?? 1)

  const WINDOW = 2
  const lo = Math.max(1, Math.min(page - WINDOW, totalPages - WINDOW * 2))
  const hi = Math.min(totalPages, lo + WINDOW * 2)
  const pageNums: number[] = []
  for (let i = lo; i <= hi; i++) pageNums.push(i)

  return (
    <>
      <style>{`
        @keyframes certSkeleton { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        @keyframes certModalIn  { from{opacity:0;transform:scale(0.96)} to{opacity:1;transform:scale(1)} }
        .cert-page-btn:not(:disabled):hover { background: ${COLORS.brandLight} !important; color: ${COLORS.brand} !important; }
        .cert-page-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .cert-page-active { background: ${COLORS.brand} !important; color: #fff !important; border-color: ${COLORS.brand} !important; }
      `}</style>

      {selectedId && (
        <CertDetailModal
          certId={selectedId}
          devToken={devToken}
          onClose={() => setSelectedId(null)}
        />
      )}

      <div style={{ padding: '20px', maxWidth: '1100px', margin: '0 auto', boxSizing: 'border-box' }}>

        {/* Header */}
        <div style={{ marginBottom: 24, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: FONT_WEIGHT.bold, color: COLORS.navy, margin: '0 0 4px' }}>My Certifications</h1>
            <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>
              {totalItems > 0
                ? `${totalItems} certificate${totalItems !== 1 ? 's' : ''} earned`
                : 'Complete courses to earn certificates'}
            </p>
          </div>
          {isFetching && !isLoading && (
            <div style={{ width: 18, height: 18, borderRadius: '50%', marginTop: 4, border: `2px solid ${COLORS.brandLight}`, borderTopColor: COLORS.brand, animation: 'certSpin 0.7s linear infinite' }} />
          )}
        </div>

        {/* Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 20, marginBottom: 28 }}>
          {isLoading && !devToken && Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
          {!isLoading && isError && !devToken && <ErrorState onRetry={refetch} />}
          {!isLoading && !isError && certs.length === 0 && <EmptyState />}
          {certs.map((cert) => (
            <CertCard key={cert.id ?? cert.course?.id} cert={cert} onClick={() => setSelectedId(cert.id)} />
          ))}
        </div>

        {/* Pagination */}
        {!isLoading && !isError && totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button className="cert-page-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}
              style={{ width: 34, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, color: COLORS.body, cursor: page <= 1 ? 'not-allowed' : 'pointer' }}>
              <ChevronLeft size={16} />
            </button>
            {pageNums.map((p) => (
              <button key={p} className={`cert-page-btn${p === page ? ' cert-page-active' : ''}`} onClick={() => setPage(p)}
                style={{ width: 34, height: 34, borderRadius: 8, fontSize: FONT_SIZE.sm, fontWeight: p === page ? FONT_WEIGHT.semibold : FONT_WEIGHT.normal, border: `1px solid ${p === page ? COLORS.brand : COLORS.inputBorder}`, background: p === page ? COLORS.brand : COLORS.white, color: p === page ? '#fff' : COLORS.body, cursor: 'pointer' }}>
                {p}
              </button>
            ))}
            {hi < totalPages && (
              <>
                <span style={{ color: COLORS.muted, fontSize: FONT_SIZE.sm }}>…</span>
                <button className="cert-page-btn" onClick={() => setPage(totalPages)}
                  style={{ width: 34, height: 34, borderRadius: 8, fontSize: FONT_SIZE.sm, border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, color: COLORS.body, cursor: 'pointer' }}>
                  {totalPages}
                </button>
              </>
            )}
            <button className="cert-page-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}
              style={{ width: 34, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, color: COLORS.body, cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}>
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      <style>{`@keyframes certSpin { to { transform: rotate(360deg); } }`}</style>
    </>
  )
}
