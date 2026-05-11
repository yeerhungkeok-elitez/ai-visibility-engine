'use client'

import { useState, useEffect, useCallback } from 'react'
import { Header } from '@/components/layout/Header'
import { AuditOverview } from '@/components/audit/AuditOverview'
import { CategoryCard } from '@/components/audit/CategoryCard'
import { ScoreProjection } from '@/components/audit/ScoreProjection'
import { PagePriorityList } from '@/components/audit/PagePriorityList'
import { WebsiteScanner } from '@/components/audit/WebsiteScanner'
import { FixGeneratorPanel } from '@/components/fixes/FixGeneratorPanel'
import { FixPackBar } from '@/components/fixes/FixPackBar'
import { runFullAudit } from '@/lib/auditEngine/engine'
import { getMockDataForDomain } from '@/lib/auditEngine/websiteData'
import { loadProfile, saveDetailedAudit, saveFixPack } from '@/lib/storage'
import { enrichIssuesWithRealUrls, computePagePriorities } from '@/lib/audit/pageIssueMapper'
import { type ScanContext } from '@/lib/fixGenerator'
import type { DetailedAuditResult, ScoringIssue, CompanyProfile, FixPackEntry } from '@/types'
import type { ExtractedWebsiteData } from '@/lib/auditEngine/websiteData'
import type { PageScanResult } from '@/lib/scanner/types'
import type { PagePriority } from '@/lib/audit/pageIssueMapper'
import { ScanSearch, LayoutDashboard, RefreshCw, FlaskConical, Globe } from 'lucide-react'
import Link from 'next/link'
import clsx from 'clsx'

type SortMode = 'priority' | 'score-asc' | 'score-desc'

function sortCategories(cats: DetailedAuditResult['categories'], mode: SortMode) {
  return [...cats].sort((a, b) => {
    if (mode === 'score-asc') return a.score - b.score
    if (mode === 'score-desc') return b.score - a.score
    const critA = a.issues.filter(i => i.impact === 'critical').length
    const critB = b.issues.filter(i => i.impact === 'critical').length
    if (critB !== critA) return critB - critA
    return a.score - b.score
  })
}

export default function AuditPage() {
  const [result, setResult]               = useState<DetailedAuditResult | null>(null)
  const [loading, setLoading]             = useState(true)
  const [noProfile, setNoProfile]         = useState(false)
  const [sortMode, setSortMode]           = useState<SortMode>('priority')
  const [filterImpact, setFilterImpact]   = useState<'all' | 'critical' | 'high'>('all')
  const [selectedIssue, setSelectedIssue] = useState<ScoringIssue | null>(null)
  const [activeProfile, setActiveProfile] = useState<CompanyProfile | null>(null)
  const [isRealScan, setIsRealScan]           = useState(false)
  const [showScanner, setShowScanner]         = useState(false)
  const [scanCtx, setScanCtx]                 = useState<ScanContext | null>(null)
  const [fixPack, setFixPack]                 = useState<FixPackEntry[]>([])
  const [pagePriorities, setPagePriorities]   = useState<PagePriority[]>([])

  // ── Mock / profile-based audit ─────────────────────────────────────────────
  function runMockAudit() {
    setLoading(true)
    setIsRealScan(false)
    setScanCtx(null)
    setPagePriorities([])
    setTimeout(() => {
      const profile = loadProfile()
      if (!profile) {
        setNoProfile(true)
        setLoading(false)
        return
      }
      setActiveProfile(profile)
      const domain = profile.website
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .split('/')[0]
      const websiteData = getMockDataForDomain(domain)
      setResult(runFullAudit(websiteData))
      setLoading(false)
    }, 1200)
  }

  useEffect(() => { runMockAudit() }, [])

  // ── Persist audit result to storage so the Report page can load it ─────────
  useEffect(() => { if (result) saveDetailedAudit(result) }, [result])

  // ── Persist fix pack so the Report page reflects the latest selections ──────
  useEffect(() => { saveFixPack(fixPack) }, [fixPack])

  // ── Real scan callback ─────────────────────────────────────────────────────
  const handleScanComplete = useCallback((
    websiteData: ExtractedWebsiteData,
    pages: PageScanResult[],
  ) => {
    const profile = loadProfile()
    if (profile) setActiveProfile(profile)
    const baseResult = runFullAudit(websiteData)
    const domain     = websiteData.domain ?? websiteData.url ?? ''
    const enriched   = enrichIssuesWithRealUrls(baseResult.categories, pages, domain)
    const enrichedResult = { ...baseResult, categories: enriched }
    setResult(enrichedResult)
    setPagePriorities(computePagePriorities(enriched, pages))
    setScanCtx({ pages, siteData: websiteData })
    setIsRealScan(true)
    setShowScanner(false)
  }, [])

  // ── Fix pack handlers ──────────────────────────────────────────────────────
  function handleMarkGenerated(entry: FixPackEntry) {
    setFixPack(prev => [...prev, entry])
  }

  function handleRemoveFromPack(id: string) {
    setFixPack(prev => prev.filter(e => e.id !== id))
  }

  // ── Derived state ──────────────────────────────────────────────────────────
  const sorted = result ? sortCategories(result.categories, sortMode) : []
  const filteredCategories = sorted.map(cat => ({
    ...cat,
    issues:
      filterImpact === 'all'
        ? cat.issues
        : cat.issues.filter(i => i.impact === filterImpact),
  }))

  const scannerUrl = activeProfile?.website ?? ''

  return (
    <>
      <FixGeneratorPanel
        issue={selectedIssue}
        profile={activeProfile}
        scanCtx={scanCtx}
        onClose={() => setSelectedIssue(null)}
        onMarkGenerated={handleMarkGenerated}
      />
      <FixPackBar
        entries={fixPack}
        onRemove={handleRemoveFromPack}
        onClear={() => setFixPack([])}
      />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header
          title="Website Audit"
          subtitle={
            result
              ? `${isRealScan ? 'Multi-page scan' : 'Mock audit'} — ${result.domain}`
              : 'AI Visibility Engine'
          }
          onRunAudit={result ? runMockAudit : undefined}
        />

        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-5xl space-y-6">

            {/* ── Loading skeleton ─────────────────────────────────────────── */}
            {loading && (
              <div className="space-y-4">
                <div className="h-72 animate-pulse rounded-xl bg-surface-50" />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-24 animate-pulse rounded-xl bg-surface-50"
                      style={{ animationDelay: `${i * 80}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* ── No profile ───────────────────────────────────────────────── */}
            {!loading && noProfile && (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600/20">
                  <ScanSearch size={28} className="text-brand-400" />
                </div>
                <h2 className="mb-2 text-xl font-bold text-white">No audit profile yet</h2>
                <p className="mb-6 max-w-md text-sm text-slate-400">
                  Run your first audit from the Dashboard to set up your company profile. Then come back here for your full 9-category analysis.
                </p>
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-600/30 transition-all hover:bg-brand-500"
                >
                  <LayoutDashboard size={15} />
                  Go to Dashboard
                </Link>
              </div>
            )}

            {/* ── Results ──────────────────────────────────────────────────── */}
            {!loading && result && (
              <div className="space-y-6 animate-fade-up">

                {/* Data source banner */}
                <div className={clsx(
                  'flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3',
                  isRealScan
                    ? 'border-emerald-500/20 bg-emerald-500/5'
                    : 'border-amber-500/15 bg-amber-500/5',
                )}>
                  <div className="flex items-center gap-2">
                    {isRealScan
                      ? <Globe size={13} className="text-emerald-400" />
                      : <FlaskConical size={13} className="text-amber-400" />
                    }
                    <span className={clsx('text-xs font-semibold', isRealScan ? 'text-emerald-400' : 'text-amber-400')}>
                      {isRealScan ? 'Real Scan Data' : 'Representative Mock Data'}
                    </span>
                    <span className="text-xs text-slate-500">
                      {isRealScan
                        ? '— Audit scores are based on your actual homepage signals.'
                        : '— Audit is based on industry-typical signals. Scan your website for real results.'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowScanner(v => !v)}
                    className={clsx(
                      'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all',
                      showScanner
                        ? 'bg-surface-300 text-slate-300'
                        : 'bg-brand-600 text-white shadow-md shadow-brand-600/20 hover:bg-brand-500',
                    )}
                  >
                    <ScanSearch size={11} />
                    {showScanner ? 'Hide Scanner' : isRealScan ? 'Re-scan Website' : 'Scan Real Website'}
                  </button>
                </div>

                {/* Real scanner panel */}
                {showScanner && (
                  <WebsiteScanner
                    initialUrl={scannerUrl}
                    companyName={activeProfile?.companyName ?? ''}
                    onScanComplete={handleScanComplete}
                    onFallbackToMock={() => { runMockAudit(); setShowScanner(false) }}
                  />
                )}

                {pagePriorities.length > 0 && (
                  <PagePriorityList pages={pagePriorities} />
                )}

                <AuditOverview result={result} />

                {/* Score projection */}
                <ScoreProjection result={result} fixPack={fixPack} />

                {/* Category analysis */}
                <div>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Detailed Category Analysis</h3>
                      <p className="text-xs text-slate-500">
                        Click any category to expand issues and recommended fixes
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Impact filter */}
                      <div className="flex items-center gap-1 rounded-lg border border-white/[0.06] bg-surface-50 p-1">
                        {(['all', 'critical', 'high'] as const).map(f => (
                          <button
                            key={f}
                            onClick={() => setFilterImpact(f)}
                            className={clsx(
                              'rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors',
                              filterImpact === f
                                ? 'bg-surface-300 text-slate-100'
                                : 'text-slate-500 hover:text-slate-300',
                            )}
                          >
                            {f === 'all' ? 'All Issues' : f}
                          </button>
                        ))}
                      </div>

                      {/* Sort */}
                      <div className="flex items-center gap-1 rounded-lg border border-white/[0.06] bg-surface-50 p-1">
                        {([
                          { key: 'priority', label: 'Priority' },
                          { key: 'score-asc', label: 'Worst first' },
                          { key: 'score-desc', label: 'Best first' },
                        ] as { key: SortMode; label: string }[]).map(s => (
                          <button
                            key={s.key}
                            onClick={() => setSortMode(s.key)}
                            className={clsx(
                              'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
                              sortMode === s.key
                                ? 'bg-surface-300 text-slate-100'
                                : 'text-slate-500 hover:text-slate-300',
                            )}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={runMockAudit}
                        className="flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-surface-200 px-3 py-1.5 text-[11px] font-medium text-slate-400 transition-colors hover:text-slate-200"
                      >
                        <RefreshCw size={11} />
                        Reset to Mock
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {filteredCategories.map((cat, i) => (
                      <CategoryCard
                        key={cat.id}
                        category={cat}
                        defaultOpen={i === 0}
                        onGenerateFix={setSelectedIssue}
                        website={activeProfile?.website}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  )
}
