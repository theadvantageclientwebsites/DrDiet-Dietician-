/**
 * EbooksPage — Browse Ebooks
 *
 * APIs:
 *   GET /intern/ebooks       → list (useInternEbooks)
 *   GET /intern/ebooks/:id   → detail modal with fileUrl (useInternEbookDetail)
 *
 * Dev mode: dummyEbooksList + dummyEbookDetails
 *
 * Features:
 *   - Responsive card grid with search, category filter, free/paid toggle
 *   - Click card → detail modal with description, metadata, Read / Download
 *   - For interns: fileUrl always returned — no purchase needed
 *   - Loading skeletons, error state, empty state, pagination
 *   - All null checks — safe fallbacks everywhere
 */
import { useState, useCallback } from 'react'
import {
  Search, BookOpen, Filter, X,
  AlertTriangle, RefreshCw, ChevronLeft, ChevronRight,
  FileText, ExternalLink, Tag, Globe, Hash, User,
} from 'lucide-react'
import { useInternEbooks, useInternEbookDetail, EBOOKS_LIMIT } from '@/hooks/useInternEbooks'
import { isDevToken } from '@/lib/devToken'
import { COLORS, FONT_SIZE, FONT_WEIGHT, SHADOW } from '@/config/theme'
import type { InternEbook, InternEbookDetail } from '@/types'
import { dummyEbooksList, dummyEbookDetails } from '@/data/intern'

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES = ['All', 'Thyroid', 'Diabetes', 'Weight Loss', 'Paediatrics', 'Gastroenterology', 'Sports Nutrition', 'General']
const LANGUAGES   = ['All', 'English', 'Hindi', 'Tamil']

// ─── Helpers ──────────────────────────────────────────────────────────────────

function safe(val: string | number | null | undefined, fallback = '—'): string {
  if (val === null || val === undefined || val === '') return fallback
  return String(val)
}

function fmtPrice(price: number | null | undefined, isFree: boolean | undefined): string {
  if (isFree || price === 0) return 'Free'
  if (!price) return '—'
  return `₹${price}`
}

const pulse: React.CSSProperties = {
  background: 'linear-gradient(90deg,#e6edf0 25%,#f0f4f6 50%,#e6edf0 75%)',
  backgroundSize: '400% 100%',
  animation: 'ebSkeleton 1.4s ease infinite',
  borderRadius: 8,
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function EbookCard({ ebook, onClick }: { ebook: InternEbook; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{ background: COLORS.white, borderRadius: 14, border: `1px solid ${COLORS.divider}`, boxShadow: SHADOW.card, overflow: 'hidden', cursor: 'pointer', display: 'flex', flexDirection: 'column', transition: 'box-shadow 0.15s, border-color 0.15s' }}
      onMouseOver={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.boxShadow = '0 4px 18px rgba(26,107,122,0.14)'; el.style.borderColor = COLORS.brandBorder }}
      onMouseOut={(e)  => { const el = e.currentTarget as HTMLDivElement; el.style.boxShadow = SHADOW.card; el.style.borderColor = COLORS.divider }}
    >
      {/* Thumbnail / banner */}
      <div style={{ height: 90, background: `linear-gradient(135deg,${COLORS.brandLight} 0%,#c2e8f0 100%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', flexShrink: 0 }}>
        {ebook.thumbnailUrl
          ? <img src={ebook.thumbnailUrl} alt={ebook.title} style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', inset: 0 }} onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }} />
          : <BookOpen size={28} color={COLORS.brand} strokeWidth={1.6} />
        }
        {/* Free badge */}
        {(ebook.isFree || ebook.price === 0) && (
          <span style={{ position: 'absolute', top: 8, right: 8, fontSize: 10, fontWeight: 700, background: '#16a34a', color: '#fff', borderRadius: 999, padding: '2px 8px' }}>FREE</span>
        )}
      </div>

      {/* Body */}
      <div style={{ padding: '12px 14px 14px', display: 'flex', flexDirection: 'column', flex: 1, gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 500, color: COLORS.brand, background: COLORS.brandLight, borderRadius: 999, padding: '2px 8px', whiteSpace: 'nowrap' }}>
            {safe(ebook.category, 'General')}
          </span>
          <span style={{ fontSize: 12, fontWeight: FONT_WEIGHT.semibold, color: ebook.isFree || ebook.price === 0 ? '#16a34a' : COLORS.navy, whiteSpace: 'nowrap' }}>
            {fmtPrice(ebook.price, ebook.isFree)}
          </span>
        </div>

        <p style={{ fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: 0, lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {safe(ebook.title)}
        </p>

        <p style={{ fontSize: 11, color: COLORS.muted, margin: 0 }}>By {safe(ebook.author)}</p>

        <div style={{ flex: 1 }} />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px' }}>
          {ebook.pageCount != null && (
            <span style={{ fontSize: 11, color: COLORS.muted, display: 'flex', alignItems: 'center', gap: 3 }}><Hash size={10} /> {ebook.pageCount}p</span>
          )}
          {ebook.language && (
            <span style={{ fontSize: 11, color: COLORS.muted, display: 'flex', alignItems: 'center', gap: 3 }}><Globe size={10} /> {ebook.language}</span>
          )}
        </div>

        <div style={{ color: COLORS.brand, fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, display: 'flex', alignItems: 'center', gap: 5 }}>
          <FileText size={13} /> Read / Download
        </div>
      </div>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div style={{ background: COLORS.white, borderRadius: 14, border: `1px solid ${COLORS.divider}`, overflow: 'hidden' }}>
      <div style={{ ...pulse, height: 90, borderRadius: 0 }} />
      <div style={{ padding: '12px 14px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ ...pulse, height: 11, width: '45%' }} />
        <div style={{ ...pulse, height: 13, width: '85%' }} />
        <div style={{ ...pulse, height: 11, width: '55%' }} />
        <div style={{ ...pulse, height: 11, width: '40%' }} />
      </div>
    </div>
  )
}

function EmptyState({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '64px 24px', borderRadius: 14, border: `1.5px dashed ${COLORS.inputBorder}`, background: COLORS.inputBg }}>
      <BookOpen size={40} color={COLORS.muted} strokeWidth={1.4} style={{ marginBottom: 14 }} />
      <p style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: '0 0 6px' }}>
        {filtered ? 'No ebooks match your filters' : 'No ebooks available yet'}
      </p>
      <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>
        {filtered ? 'Try a different search or filter.' : 'Check back soon.'}
      </p>
      {filtered && (
        <button onClick={onClear} style={{ marginTop: 14, padding: '7px 18px', borderRadius: 8, background: COLORS.brandLight, color: COLORS.brand, border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium }}>
          Clear filters
        </button>
      )}
    </div>
  )
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '64px 24px', borderRadius: 14, border: '1.5px dashed #fca5a5', background: '#fff5f5' }}>
      <AlertTriangle size={40} color="#dc2626" strokeWidth={1.4} style={{ marginBottom: 14 }} />
      <p style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.semibold, color: COLORS.navy, margin: '0 0 14px' }}>Failed to load ebooks</p>
      <button onClick={onRetry} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 18px', borderRadius: 8, background: COLORS.brand, color: '#fff', border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium }}>
        <RefreshCw size={14} /> Retry
      </button>
    </div>
  )
}

/** Ebook detail modal */
function EbookDetailModal({ ebookId, devToken, onClose }: { ebookId: string; devToken: boolean; onClose: () => void }) {
  const { ebook: apiEbook, isLoading, isError, refetch } = useInternEbookDetail(devToken ? null : ebookId)
  const ebook: InternEbookDetail | null = devToken
    ? (dummyEbookDetails[ebookId] ?? null)
    : apiEbook

  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(8,24,32,0.6)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div style={{ background: COLORS.white, borderRadius: 18, maxWidth: 520, width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 8px 40px rgba(0,0,0,0.2)', animation: 'ebModalIn 0.2s ease' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 20px', borderBottom: `1px solid ${COLORS.divider}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={17} color={COLORS.brand} />
            <span style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.bold, color: COLORS.navy }}>Ebook Details</span>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: COLORS.muted, padding: 4, display: 'flex' }}>
            <X size={18} />
          </button>
        </div>

        {/* Loading */}
        {!devToken && isLoading && (
          <div style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[80, 55, 65, 70, 50].map((w, i) => <div key={i} style={{ ...pulse, height: 13, width: `${w}%` }} />)}
          </div>
        )}

        {/* Error */}
        {!devToken && isError && !isLoading && (
          <div style={{ padding: 28, textAlign: 'center' }}>
            <AlertTriangle size={30} color="#dc2626" strokeWidth={1.4} style={{ marginBottom: 10 }} />
            <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: '0 0 14px' }}>Could not load ebook details.</p>
            <button onClick={() => refetch()} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 16px', borderRadius: 8, background: COLORS.brand, color: '#fff', border: 'none', cursor: 'pointer', fontSize: FONT_SIZE.sm }}>
              <RefreshCw size={13} /> Retry
            </button>
          </div>
        )}

        {/* Not found in dev */}
        {devToken && !ebook && (
          <div style={{ padding: 28, textAlign: 'center' }}>
            <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted }}>No detail for ebook ID: {ebookId}</p>
          </div>
        )}

        {/* Detail content */}
        {ebook && (
          <div style={{ padding: '20px' }}>
            {/* Thumbnail */}
            {ebook.thumbnailUrl ? (
              <img src={ebook.thumbnailUrl} alt={ebook.title} style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 10, marginBottom: 18 }}
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }} />
            ) : (
              <div style={{ height: 100, borderRadius: 10, background: `linear-gradient(135deg,${COLORS.brandLight},#c2e8f0)`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
                <BookOpen size={36} color={COLORS.brand} strokeWidth={1.6} />
              </div>
            )}

            {/* Title + price */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, marginBottom: 6 }}>
              <h2 style={{ fontSize: FONT_SIZE.xl, fontWeight: FONT_WEIGHT.bold, color: COLORS.navy, margin: 0, lineHeight: 1.3, flex: 1 }}>
                {safe(ebook.title)}
              </h2>
              <span style={{ fontSize: FONT_SIZE.base, fontWeight: FONT_WEIGHT.bold, color: ebook.isFree || ebook.price === 0 ? '#16a34a' : COLORS.navy, whiteSpace: 'nowrap', flexShrink: 0 }}>
                {fmtPrice(ebook.price, ebook.isFree)}
              </span>
            </div>

            {/* Description */}
            {ebook.description && (
              <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.body, lineHeight: 1.7, margin: '0 0 18px' }}>{ebook.description}</p>
            )}

            {/* Meta grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px', padding: '14px 0', borderTop: `1px solid ${COLORS.divider}`, borderBottom: `1px solid ${COLORS.divider}`, marginBottom: 18 }}>
              {[
                { icon: <User size={12} />,    label: 'Author',    value: safe(ebook.author) },
                { icon: <Tag size={12} />,     label: 'Category',  value: safe(ebook.category) },
                { icon: <Hash size={12} />,    label: 'Pages',     value: ebook.pageCount != null ? String(ebook.pageCount) : '—' },
                { icon: <Globe size={12} />,   label: 'Language',  value: safe(ebook.language) },
              ].map(({ icon, label, value }) => (
                <div key={label}>
                  <p style={{ fontSize: 10, fontWeight: FONT_WEIGHT.semibold, color: COLORS.muted, textTransform: 'uppercase', letterSpacing: '0.4px', margin: '0 0 2px', display: 'flex', alignItems: 'center', gap: 4 }}>
                    {icon} {label}
                  </p>
                  <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.navy, fontWeight: FONT_WEIGHT.medium, margin: 0 }}>{value}</p>
                </div>
              ))}
            </div>

            {/* Access notice */}
            <div style={{ padding: '10px 14px', borderRadius: 10, background: COLORS.brandLight, border: `1px solid ${COLORS.brandBorder}`, marginBottom: 16 }}>
              <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.brand, margin: 0, fontWeight: FONT_WEIGHT.medium }}>
                ✓ As an intern, you have free access to all ebooks.
              </p>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {ebook.fileUrl ? (
                <a
                  href={ebook.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ flex: 1, minWidth: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px 16px', borderRadius: 8, background: COLORS.brand, color: '#fff', textDecoration: 'none', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, transition: 'opacity 0.15s' }}
                  onMouseOver={(e) => { (e.currentTarget as HTMLAnchorElement).style.opacity = '0.85' }}
                  onMouseOut={(e)  => { (e.currentTarget as HTMLAnchorElement).style.opacity = '1' }}
                >
                  <FileText size={14} /> Read / Download <ExternalLink size={12} />
                </a>
              ) : (
                <div style={{ flex: 1, minWidth: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px 16px', borderRadius: 8, background: COLORS.inputBg, color: COLORS.muted, fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.medium, border: `1px solid ${COLORS.inputBorder}` }}>
                  File not available yet
                </div>
              )}
              {ebook.previewUrl && (
                <a
                  href={ebook.previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 8, background: COLORS.white, color: COLORS.brand, border: `1.5px solid ${COLORS.brand}`, textDecoration: 'none', fontSize: FONT_SIZE.sm, fontWeight: FONT_WEIGHT.semibold, transition: 'opacity 0.15s' }}
                  onMouseOver={(e) => { (e.currentTarget as HTMLAnchorElement).style.opacity = '0.8' }}
                  onMouseOut={(e)  => { (e.currentTarget as HTMLAnchorElement).style.opacity = '1' }}
                >
                  Preview
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function EbooksPage() {
  const devToken = isDevToken()

  const [page,     setPage]     = useState(1)
  const [search,   setSearch]   = useState('')
  const [category, setCategory] = useState('')
  const [isFree,   setIsFree]   = useState<boolean | ''>('')
  const [language, setLanguage] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const { ebooks: apiEbooks, pagination, isLoading, isFetching, isError, refetch } = useInternEbooks({
    page, search, category: category === 'All' ? '' : category,
    isFree, language: language === 'All' ? '' : language,
    limit: EBOOKS_LIMIT,
  })

  // Dev: client-side filter
  const ebooks: InternEbook[] = devToken
    ? dummyEbooksList.filter((e) => {
        const ms = !search   || e.title.toLowerCase().includes(search.toLowerCase()) || (e.description ?? '').toLowerCase().includes(search.toLowerCase())
        const mc = !category || category === 'All' || e.category === category
        const mf = isFree === '' || e.isFree === isFree || (isFree === true && e.price === 0)
        const ml = !language || language === 'All' || e.language === language
        return ms && mc && mf && ml
      })
    : apiEbooks

  const totalItems = devToken ? ebooks.length : (pagination.totalItems ?? 0)
  const totalPages = devToken ? 1             : Math.max(1, pagination.totalPages ?? 1)
  const hasFilters = !!search || (!!category && category !== 'All') || isFree !== '' || (!!language && language !== 'All')

  const handleClear = useCallback(() => {
    setSearch(''); setCategory(''); setIsFree(''); setLanguage(''); setPage(1)
  }, [])

  const WINDOW = 2
  const lo = Math.max(1, Math.min(page - WINDOW, totalPages - WINDOW * 2))
  const hi = Math.min(totalPages, lo + WINDOW * 2)
  const pageNums: number[] = []
  for (let i = lo; i <= hi; i++) pageNums.push(i)

  return (
    <>
      <style>{`
        @keyframes ebSkeleton { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        @keyframes ebModalIn  { from{opacity:0;transform:scale(0.96)} to{opacity:1;transform:scale(1)} }
        @keyframes ebSpin     { to { transform: rotate(360deg); } }
        .eb-filter { transition: background 0.15s, color 0.15s; }
        .eb-filter:hover { background: ${COLORS.brandLight} !important; color: ${COLORS.brand} !important; }
        .eb-page-btn:not(:disabled):hover { background: ${COLORS.brandLight} !important; color: ${COLORS.brand} !important; }
        .eb-page-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .eb-page-active { background: ${COLORS.brand} !important; color: #fff !important; border-color: ${COLORS.brand} !important; }
      `}</style>

      {selectedId && (
        <EbookDetailModal ebookId={selectedId} devToken={devToken} onClose={() => setSelectedId(null)} />
      )}

      <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', boxSizing: 'border-box' }}>

        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: '1.4rem', fontWeight: FONT_WEIGHT.bold, color: COLORS.navy, margin: '0 0 4px' }}>Ebooks</h1>
          <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, margin: 0 }}>Browse and read all published ebooks — free access as an intern.</p>
        </div>

        {/* Filters */}
        <div style={{ background: COLORS.white, borderRadius: 12, padding: '14px 16px', border: `1px solid ${COLORS.divider}`, boxShadow: SHADOW.card, marginBottom: 20, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 160 }}>
            <Search size={14} color={COLORS.muted} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input type="text" placeholder="Search ebooks…" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              style={{ width: '100%', height: 34, paddingLeft: 30, paddingRight: search ? 28 : 10, borderRadius: 8, border: `1px solid ${COLORS.inputBorder}`, background: COLORS.inputBg, fontSize: FONT_SIZE.sm, color: COLORS.body, boxSizing: 'border-box', outline: 'none' }}
              onFocus={(e) => { e.currentTarget.style.borderColor = COLORS.brand }}
              onBlur={(e)  => { e.currentTarget.style.borderColor = COLORS.inputBorder }}
            />
            {search && (
              <button onClick={() => { setSearch(''); setPage(1) }} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', color: COLORS.muted }}>
                <X size={13} />
              </button>
            )}
          </div>

          {/* Category */}
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
            <Filter size={13} color={COLORS.muted} style={{ flexShrink: 0 }} />
            {CATEGORIES.map((cat) => {
              const active = cat === 'All' ? !category || category === 'All' : category === cat
              return (
                <button key={cat} className="eb-filter"
                  onClick={() => { setCategory(cat === 'All' ? '' : cat); setPage(1) }}
                  style={{ padding: '4px 11px', borderRadius: 999, fontSize: 11, fontWeight: active ? FONT_WEIGHT.semibold : FONT_WEIGHT.normal, background: active ? COLORS.brand : COLORS.inputBg, color: active ? '#fff' : COLORS.body, border: active ? `1px solid ${COLORS.brand}` : `1px solid ${COLORS.inputBorder}`, cursor: 'pointer' }}>
                  {cat}
                </button>
              )
            })}
          </div>

          {/* Free / Paid toggle */}
          <div style={{ display: 'flex', gap: 5 }}>
            {([['', 'All'], [true, 'Free'], [false, 'Paid']] as [boolean | '', string][]).map(([val, label]) => {
              const active = isFree === val
              return (
                <button key={label} className="eb-filter"
                  onClick={() => { setIsFree(val); setPage(1) }}
                  style={{ padding: '4px 11px', borderRadius: 999, fontSize: 11, fontWeight: active ? FONT_WEIGHT.semibold : FONT_WEIGHT.normal, background: active ? COLORS.brand : COLORS.inputBg, color: active ? '#fff' : COLORS.body, border: active ? `1px solid ${COLORS.brand}` : `1px solid ${COLORS.inputBorder}`, cursor: 'pointer' }}>
                  {label}
                </button>
              )
            })}
          </div>

          {/* Language */}
          <select
            value={language}
            onChange={(e) => { setLanguage(e.target.value); setPage(1) }}
            style={{ height: 32, padding: '0 24px 0 8px', borderRadius: 8, border: `1px solid ${COLORS.inputBorder}`, background: COLORS.inputBg, fontSize: FONT_SIZE.sm, color: COLORS.body, cursor: 'pointer', appearance: 'none' }}
          >
            {LANGUAGES.map((l) => <option key={l} value={l === 'All' ? '' : l}>{l}</option>)}
          </select>

          {/* Clear + spinner */}
          {hasFilters && (
            <button onClick={handleClear} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 11px', borderRadius: 999, fontSize: 11, background: '#fff7ed', color: '#c2410c', border: '1px solid #fed7aa', cursor: 'pointer', fontWeight: FONT_WEIGHT.medium }}>
              <X size={11} /> Clear
            </button>
          )}
          {isFetching && !isLoading && (
            <div style={{ width: 15, height: 15, borderRadius: '50%', border: `2px solid ${COLORS.brandLight}`, borderTopColor: COLORS.brand, animation: 'ebSpin 0.7s linear infinite', flexShrink: 0 }} />
          )}
        </div>

        {/* Summary */}
        {!isLoading && !isError && totalItems > 0 && (
          <p style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, marginBottom: 16 }}>
            {totalItems} ebook{totalItems !== 1 ? 's' : ''}
            {hasFilters && <span style={{ color: COLORS.brand, fontWeight: FONT_WEIGHT.medium }}> (filtered)</span>}
          </p>
        )}

        {/* Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 18, marginBottom: 28 }}>
          {isLoading && !devToken && Array.from({ length: EBOOKS_LIMIT }).map((_, i) => <SkeletonCard key={i} />)}
          {!isLoading && isError && !devToken && <ErrorState onRetry={refetch} />}
          {!isLoading && !isError && ebooks.length === 0 && <EmptyState filtered={hasFilters} onClear={handleClear} />}
          {ebooks.map((e) => (
            <EbookCard key={e.id} ebook={e} onClick={() => setSelectedId(e.id)} />
          ))}
        </div>

        {/* Pagination */}
        {!isLoading && !isError && totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button className="eb-page-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}
              style={{ width: 34, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, color: COLORS.body, cursor: page <= 1 ? 'not-allowed' : 'pointer' }}>
              <ChevronLeft size={16} />
            </button>
            {pageNums.map((p) => (
              <button key={p} className={`eb-page-btn${p === page ? ' eb-page-active' : ''}`} onClick={() => setPage(p)}
                style={{ width: 34, height: 34, borderRadius: 8, fontSize: FONT_SIZE.sm, fontWeight: p === page ? FONT_WEIGHT.semibold : FONT_WEIGHT.normal, border: `1px solid ${p === page ? COLORS.brand : COLORS.inputBorder}`, background: p === page ? COLORS.brand : COLORS.white, color: p === page ? '#fff' : COLORS.body, cursor: 'pointer' }}>
                {p}
              </button>
            ))}
            {hi < totalPages && (
              <>
                <span style={{ color: COLORS.muted, fontSize: FONT_SIZE.sm }}>…</span>
                <button className="eb-page-btn" onClick={() => setPage(totalPages)}
                  style={{ width: 34, height: 34, borderRadius: 8, fontSize: FONT_SIZE.sm, border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, color: COLORS.body, cursor: 'pointer' }}>
                  {totalPages}
                </button>
              </>
            )}
            <button className="eb-page-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}
              style={{ width: 34, height: 34, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${COLORS.inputBorder}`, background: COLORS.white, color: COLORS.body, cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}>
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </>
  )
}
