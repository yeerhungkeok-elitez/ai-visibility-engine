'use client'

import { useState, useEffect, useRef } from 'react'
import {
  X, Zap, Search, Code2, PenLine, Globe, Copy, Check,
  ChevronDown, Loader2, PackagePlus, CheckCircle2, Link2,
  BookOpen, Wand2,
} from 'lucide-react'
import clsx from 'clsx'
import { CopyButton } from './CopyButton'
import {
  generateAllFixes,
  findPageForUrl,
  type FixGroup,
  type FixOutput,
  type ScanContext,
} from '@/lib/fixGenerator'
import {
  getGuide,
  formatBeginnerSteps,
  formatPlatformSteps,
  PLATFORM_META,
  type ImplementationGuide,
  type Platform,
  type PlatformSteps,
} from '@/lib/fixes/implementationGuide'
import type { CompanyProfile, ScoringIssue, FixPackEntry } from '@/types'

interface FixGeneratorPanelProps {
  issue: ScoringIssue | null
  profile: CompanyProfile | null
  scanCtx?: ScanContext | null
  onClose: () => void
  onMarkGenerated?: (entry: FixPackEntry) => void
}

const TAB_ICONS: Record<string, React.ReactNode> = {
  'on-site-seo':   <Search size={12} />,
  'schema-markup': <Code2 size={12} />,
  'copywriting':   <PenLine size={12} />,
  'off-site':      <Globe size={12} />,
}

const ISSUE_TAB_MAP: Record<string, number> = {
  'schema-1': 1, 'schema-2': 1, 'schema-3': 1, 'schema-4': 1, 'schema-5': 1,
  'aeo-1': 0,    'aeo-2': 0,    'aeo-3': 2,    'aeo-4': 2,    'aeo-5': 0,
  'ec-1': 2,     'ec-2': 2,     'ec-3': 1,     'ec-4': 1,
  'geo-1': 3,    'geo-2': 3,    'geo-3': 2,
  'off-1': 3,    'off-2': 3,    'off-3': 3,    'off-4': 3,    'off-5': 3,
  'tp-1': 2,     'tp-2': 2,     'tp-3': 3,     'tp-4': 2,
  'cr-1': 2,     'cr-2': 2,     'cr-4': 2,
}

// ─── Platform badge ───────────────────────────────────────────────────────────

function PlatformBadge({ platform }: { platform: Platform }) {
  const meta = PLATFORM_META[platform]
  return (
    <span className={clsx('inline-flex items-center rounded border px-1.5 py-0.5 text-[9px] font-semibold', meta.tw)}>
      {meta.badge}
    </span>
  )
}

// ─── Context banner ───────────────────────────────────────────────────────────

function ContextBanner({
  affectedUrl,
  scanCtx,
}: {
  affectedUrl: string
  scanCtx: ScanContext | null | undefined
}) {
  if (!affectedUrl) return null

  const signals = scanCtx && affectedUrl
    ? findPageForUrl(affectedUrl, scanCtx.pages)
    : undefined
  const scannedCount = scanCtx
    ? scanCtx.pages.filter(p => p.status === 'success').length
    : 0

  return (
    <div className="shrink-0 border-b border-white/[0.05] bg-surface-100/30 px-5 py-2.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Link2 size={9} className="shrink-0 text-brand-400" />
          <span className="truncate text-[10px] font-medium text-brand-300">{affectedUrl}</span>
        </div>

        {signals ? (
          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            {[
              { label: 'H1',     ok: signals.h1Tags.length > 0,    critical: true },
              { label: 'Meta',   ok: !!signals.metaDescription,     critical: true },
              { label: 'Schema', ok: signals.schemaTypes.length > 0, critical: false },
              { label: 'CTA',    ok: signals.hasCTA,                critical: false },
            ].map(sig => (
              <span key={sig.label} className="flex items-center gap-1 text-[10px]">
                <span className={clsx(
                  'w-1.5 h-1.5 rounded-full',
                  sig.ok ? 'bg-emerald-400' : sig.critical ? 'bg-red-400' : 'bg-amber-400',
                )} />
                <span className={sig.ok ? 'text-slate-400' : 'text-slate-500'}>{sig.label}</span>
              </span>
            ))}
            <span className="text-[10px] text-slate-600">{signals.wordCount}w</span>
          </div>
        ) : scanCtx && scanCtx.pages.length > 0 ? (
          <span className="ml-auto text-[10px] text-slate-600">page not in scan</span>
        ) : null}

        {scanCtx && scannedCount > 0 && (
          <span className="text-[10px] text-emerald-500/70">✓ {scannedCount}-page scan</span>
        )}
      </div>
    </div>
  )
}

// ─── Fix block ────────────────────────────────────────────────────────────────

type FixTab = 'fix' | 'guide' | 'steps'

interface FixBlockProps {
  fix: FixOutput
  issueId: string
  issueTitle: string
  affectedUrl: string
  onMark?: (entry: FixPackEntry) => void
}

function FixBlock({ fix, issueId, issueTitle, affectedUrl, onMark }: FixBlockProps) {
  const [expanded, setExpanded] = useState(true)
  const [tab, setTab]           = useState<FixTab>('fix')
  const [marked, setMarked]     = useState(false)
  const [copiedWP, setCopiedWP] = useState(false)
  const [copiedPlatform, setCopiedPlatform] = useState<Platform | null>(null)

  const isCode = fix.type === 'json' || fix.type === 'html'
  const guide  = getGuide(fix.id)
  const hasGuideTab = !!(guide && guide.platforms.length > 0)
  const hasStepsTab = !!(guide && guide.beginnerSteps.length > 0)
  const hasTabs = hasGuideTab || hasStepsTab

  function handleMark() {
    if (marked || !onMark) return
    const entry: FixPackEntry = {
      id: `${fix.id}-${Date.now()}`,
      issueId,
      issueTitle,
      affectedUrl,
      tabLabel: fix.label,
      fixId: fix.id,
      fixLabel: fix.label,
      fixContent: fix.content,
      fixType: fix.type,
      implementationNotes: fix.implementationNotes,
      wordpressGuide: guide ? formatBeginnerSteps(guide) : undefined,
      markedAt: new Date().toISOString(),
    }
    onMark(entry)
    setMarked(true)
  }

  function copyWPGuide() {
    if (!guide) return
    navigator.clipboard.writeText(formatBeginnerSteps(guide)).then(() => {
      setCopiedWP(true)
      setTimeout(() => setCopiedWP(false), 2000)
    })
  }

  function copyPlatform(p: PlatformSteps) {
    navigator.clipboard.writeText(formatPlatformSteps(p)).then(() => {
      setCopiedPlatform(p.platform)
      setTimeout(() => setCopiedPlatform(null), 2000)
    })
  }

  const tabs: { key: FixTab; label: string }[] = [
    { key: 'fix', label: 'Generated Fix' },
    ...(hasGuideTab ? [{ key: 'guide' as FixTab, label: 'Implementation Guide' }] : []),
    ...(hasStepsTab ? [{ key: 'steps' as FixTab, label: 'WordPress Steps' }] : []),
  ]

  return (
    <div className={clsx(
      'rounded-xl border overflow-hidden transition-colors',
      marked ? 'border-emerald-500/25 bg-emerald-500/5' : 'border-white/[0.07] bg-surface-DEFAULT',
    )}>
      {/* Header */}
      <div className="flex items-start gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setExpanded(v => !v)}
          className="flex min-w-0 flex-1 items-start gap-2 text-left"
        >
          <ChevronDown
            size={13}
            className={clsx('mt-0.5 shrink-0 text-slate-500 transition-transform', !expanded && '-rotate-90')}
          />
          <div className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-slate-100">{fix.label}</span>
            <span className="block text-[10px] text-slate-500 mt-0.5 truncate">{fix.description}</span>
            {guide && guide.supported.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {guide.supported.map(p => <PlatformBadge key={p} platform={p} />)}
              </div>
            )}
          </div>
        </button>

        <div className="flex shrink-0 items-start gap-1 pt-0.5">
          <CopyButton text={fix.content} />
          {guide && hasStepsTab && (
            <button
              type="button"
              onClick={copyWPGuide}
              title="Copy WordPress beginner guide"
              className={clsx(
                'flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-all',
                copiedWP
                  ? 'text-emerald-400'
                  : 'border border-white/[0.06] bg-surface-200 text-slate-500 hover:text-blue-400',
              )}
            >
              {copiedWP ? <Check size={10} /> : <BookOpen size={10} />}
              {copiedWP ? 'Copied!' : 'WP Guide'}
            </button>
          )}
          {onMark && (
            <button
              type="button"
              onClick={handleMark}
              disabled={marked}
              title={marked ? 'Added to Fix Pack' : 'Add to Fix Pack'}
              className={clsx(
                'flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-all',
                marked
                  ? 'text-emerald-400 cursor-default'
                  : 'border border-white/[0.06] bg-surface-200 text-slate-500 hover:text-emerald-400',
              )}
            >
              {marked ? <CheckCircle2 size={10} /> : <PackagePlus size={10} />}
              {marked ? 'In Pack' : 'Add to Pack'}
            </button>
          )}
        </div>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-white/[0.05]">

          {/* Tab bar */}
          {hasTabs && (
            <div className="flex border-b border-white/[0.05] bg-surface-50/30 px-4">
              {tabs.map(t => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={clsx(
                    'relative px-3 py-2.5 text-[11px] font-medium transition-colors',
                    tab === t.key ? 'text-white' : 'text-slate-500 hover:text-slate-300',
                  )}
                >
                  {t.label}
                  {tab === t.key && (
                    <span className="absolute bottom-0 left-2 right-2 h-[1.5px] rounded-full bg-brand-500" />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Tab: Generated Fix */}
          {(tab === 'fix' || !hasTabs) && (
            <pre className={clsx(
              'max-h-80 overflow-y-auto p-4 text-[11px] leading-relaxed whitespace-pre-wrap break-words',
              isCode ? 'font-mono text-emerald-300/90' : 'font-sans text-slate-300',
            )}>
              {fix.content}
            </pre>
          )}

          {/* Tab: Implementation Guide */}
          {tab === 'guide' && guide && guide.platforms.length > 0 && (
            <div className="max-h-96 overflow-y-auto divide-y divide-white/[0.04]">
              {guide.platforms.map(p => {
                const meta = PLATFORM_META[p.platform]
                return (
                  <div key={p.platform} className="px-4 py-3">
                    <div className="mb-2.5 flex items-center gap-2">
                      <PlatformBadge platform={p.platform} />
                      <span className="text-[11px] font-semibold text-slate-200">{meta.label}</span>
                      <button
                        type="button"
                        onClick={() => copyPlatform(p)}
                        className={clsx(
                          'ml-auto text-[10px] font-medium transition-colors',
                          copiedPlatform === p.platform ? 'text-emerald-400' : 'text-slate-600 hover:text-slate-300',
                        )}
                      >
                        {copiedPlatform === p.platform ? '✓ Copied' : 'Copy'}
                      </button>
                    </div>
                    <ol className="ml-3 space-y-1.5 list-decimal list-outside">
                      {p.steps.map((step, i) => (
                        <li key={i} className="text-[11px] text-slate-400 leading-relaxed pl-1">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                )
              })}
            </div>
          )}

          {/* Tab: WordPress Steps */}
          {tab === 'steps' && guide && guide.beginnerSteps.length > 0 && (
            <div className="px-4 py-3 max-h-96 overflow-y-auto">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wand2 size={11} className="shrink-0 text-brand-400" />
                  <p className="text-[11px] font-semibold text-brand-300">{guide.beginnerTitle}</p>
                </div>
                <button
                  type="button"
                  onClick={copyWPGuide}
                  className={clsx(
                    'shrink-0 text-[10px] font-medium transition-colors',
                    copiedWP ? 'text-emerald-400' : 'text-slate-600 hover:text-slate-300',
                  )}
                >
                  {copiedWP ? '✓ Copied' : 'Copy Steps'}
                </button>
              </div>
              <ol className="ml-3 space-y-2 list-decimal list-outside">
                {guide.beginnerSteps.map((step, i) => (
                  <li key={i} className="text-[11px] text-slate-300 leading-relaxed pl-1">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {[200, 180, 260, 160].map((h, i) => (
        <div key={i} className="rounded-xl border border-white/[0.06] bg-surface-DEFAULT overflow-hidden">
          <div className="flex items-start justify-between px-4 py-3">
            <div className="space-y-1.5">
              <div className="h-3 w-32 animate-pulse rounded bg-surface-300" style={{ animationDelay: `${i * 100}ms` }} />
              <div className="h-2 w-48 animate-pulse rounded bg-surface-200" style={{ animationDelay: `${i * 100 + 50}ms` }} />
              <div className="mt-1.5 flex gap-1">
                {[40, 36, 44].map((w, j) => (
                  <div key={j} className="h-4 animate-pulse rounded border border-white/[0.05] bg-surface-300" style={{ width: w, animationDelay: `${(i + j) * 80}ms` }} />
                ))}
              </div>
            </div>
            <div className="h-7 w-20 animate-pulse rounded-lg bg-surface-300" />
          </div>
          <div className="border-t border-white/[0.04]">
            <div className="p-4 space-y-2">
              {Array.from({ length: Math.floor(h / 40) }).map((_, j) => (
                <div
                  key={j}
                  className="h-2.5 animate-pulse rounded bg-surface-200"
                  style={{ width: `${65 + (j % 3) * 12}%`, animationDelay: `${(i + j) * 60}ms` }}
                />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Main panel ───────────────────────────────────────────────────────────────

export function FixGeneratorPanel({
  issue,
  profile,
  scanCtx,
  onClose,
  onMarkGenerated,
}: FixGeneratorPanelProps) {
  const [loading, setLoading]         = useState(false)
  const [groups, setGroups]           = useState<FixGroup[]>([])
  const [affectedUrl, setAffectedUrl] = useState('')
  const [activeTab, setActiveTab]     = useState(0)
  const [copyAllDone, setCopyAllDone] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const isOpen = !!issue

  const issueId    = issue?.id ?? ''
  const issueTitle = issue?.title ?? ''

  useEffect(() => {
    if (!issue || !profile) return
    setLoading(true)
    setCopyAllDone(false)

    const suggested = ISSUE_TAB_MAP[issue.id] ?? 0
    setActiveTab(suggested)

    const t = setTimeout(() => {
      const result = generateAllFixes(profile, issue, scanCtx ?? undefined)
      setGroups(result.groups)
      setAffectedUrl(result.affectedUrl)
      setLoading(false)
    }, 1400)

    return () => clearTimeout(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issue?.id, profile, scanCtx?.pages.length ?? 0])

  useEffect(() => {
    if (!isOpen) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  const currentGroup = groups[activeTab]

  function copyAllInTab() {
    if (!currentGroup) return
    const text = currentGroup.fixes
      .map(f => `${'═'.repeat(50)}\n${f.label.toUpperCase()}\n${'═'.repeat(50)}\n\n${f.content}`)
      .join('\n\n\n')
    navigator.clipboard.writeText(text).then(() => {
      setCopyAllDone(true)
      setTimeout(() => setCopyAllDone(false), 2500)
    })
  }

  function copyEverything() {
    const text = groups
      .flatMap(g => g.fixes)
      .map(f => `${'═'.repeat(50)}\n${f.label.toUpperCase()}\n${'═'.repeat(50)}\n\n${f.content}`)
      .join('\n\n\n')
    navigator.clipboard.writeText(text).then(() => {
      setCopyAllDone(true)
      setTimeout(() => setCopyAllDone(false), 2500)
    })
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className={clsx(
          'fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px] transition-opacity duration-300',
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none',
        )}
        onClick={onClose}
        aria-hidden
      />

      {/* Panel */}
      <div
        ref={panelRef}
        className={clsx(
          'fixed right-0 top-0 z-50 flex h-full w-full max-w-[700px] flex-col border-l border-white/[0.08] bg-[#13151f] shadow-2xl transition-transform duration-300 ease-out',
          isOpen ? 'translate-x-0' : 'translate-x-full',
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Fix Generator"
      >

        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.07] bg-surface-50/80 p-5 backdrop-blur-sm">
          <div className="flex items-start gap-3 min-w-0">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600/25">
              <Zap size={15} className="text-brand-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-white">Fix Generator</h2>
                {loading && <Loader2 size={12} className="animate-spin text-brand-400" />}
              </div>
              {issue && (
                <p className="mt-0.5 text-[11px] text-slate-400 leading-relaxed line-clamp-2">
                  <span className="text-slate-500">For issue: </span>
                  <span className="text-slate-300">{issue.title}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {!loading && groups.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={copyAllInTab}
                  className={clsx(
                    'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-all',
                    copyAllDone
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                      : 'border-white/[0.08] bg-surface-300 text-slate-300 hover:text-white',
                  )}
                >
                  {copyAllDone ? <Check size={11} /> : <Copy size={11} />}
                  {copyAllDone ? 'Copied!' : 'Copy Tab'}
                </button>
                <button
                  type="button"
                  onClick={copyEverything}
                  className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-lg shadow-brand-600/20 transition-all hover:bg-brand-500 active:scale-95"
                >
                  <Copy size={11} />
                  Copy All Fixes
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] text-slate-400 transition-colors hover:bg-surface-200 hover:text-slate-200"
              aria-label="Close panel"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* ── Context banner ───────────────────────────────────────────── */}
        {!loading && affectedUrl && (
          <ContextBanner affectedUrl={affectedUrl} scanCtx={scanCtx} />
        )}

        {/* ── Group tabs ───────────────────────────────────────────────── */}
        {groups.length > 0 && (
          <div className="flex shrink-0 border-b border-white/[0.07] px-5">
            {groups.map((group, i) => (
              <button
                key={group.id}
                type="button"
                onClick={() => setActiveTab(i)}
                className={clsx(
                  'relative flex items-center gap-1.5 px-3 py-3 text-xs font-medium transition-colors',
                  activeTab === i ? 'text-white' : 'text-slate-500 hover:text-slate-300',
                )}
              >
                <span className={activeTab === i ? 'text-brand-400' : 'text-slate-500'}>
                  {TAB_ICONS[group.id]}
                </span>
                {group.label}
                <span className={clsx(
                  'ml-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold',
                  activeTab === i ? 'bg-brand-600/30 text-brand-300' : 'bg-surface-300 text-slate-500',
                )}>
                  {group.fixes.length}
                </span>
                {activeTab === i && (
                  <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-brand-500" />
                )}
              </button>
            ))}
          </div>
        )}

        {/* ── Content ─────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <LoadingSkeleton />
          ) : currentGroup ? (
            <div className="space-y-3">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">{currentGroup.label}</p>
                  <p className="text-[11px] text-slate-500">
                    {currentGroup.fixes.length} ready-to-use assets
                    {onMarkGenerated ? ' · expand a fix to see Implementation Guide + WordPress Steps' : ' · click any block to expand'}
                  </p>
                </div>
              </div>
              {currentGroup.fixes.map(fix => (
                <FixBlock
                  key={fix.id}
                  fix={fix}
                  issueId={issueId}
                  issueTitle={issueTitle}
                  affectedUrl={affectedUrl}
                  onMark={onMarkGenerated}
                />
              ))}
            </div>
          ) : null}
        </div>

        {/* ── Footer ──────────────────────────────────────────────────── */}
        {!loading && groups.length > 0 && (
          <div className="shrink-0 border-t border-white/[0.06] bg-surface-50/60 px-5 py-3">
            <p className="text-[10px] text-slate-500 text-center">
              {scanCtx ? 'Fixes use real scanned page data. ' : 'Fixes use your company profile. '}
              Replace{' '}
              <span className="font-mono text-amber-400/80">[ADD: ...]</span>{' '}
              placeholders before publishing.
            </p>
          </div>
        )}
      </div>
    </>
  )
}
