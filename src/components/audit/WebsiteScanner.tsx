'use client'

import { useState } from 'react'
import {
  ScanSearch, Loader2, AlertTriangle, CheckCircle2, ExternalLink,
  ChevronDown, ArrowRight, ShieldAlert, XCircle, Globe, Download,
  Wand2, Layers,
} from 'lucide-react'
import clsx from 'clsx'
import type { ScanSignals, ScanFailure, PageScanResult } from '@/lib/scanner/types'
import type { ExtractedWebsiteData } from '@/lib/auditEngine/websiteData'
import { prioritisePages } from '@/lib/scanner/crawl'
import { mergeScans } from '@/lib/scanner/mergeScans'

// ─── Props ────────────────────────────────────────────────────────────────────

interface WebsiteScannerProps {
  initialUrl?: string
  companyName?: string
  onScanComplete: (data: ExtractedWebsiteData, pages: PageScanResult[]) => void
  onFallbackToMock?: () => void
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pageHealthScore(s: ScanSignals): number {
  let score = 0
  if (s.title) score += s.titleLength >= 20 && s.titleLength <= 65 ? 15 : 8
  if (s.metaDescription) score += s.metaDescriptionLength >= 50 && s.metaDescriptionLength <= 165 ? 20 : 12
  if (s.h1Tags.length === 1) score += 15
  else if (s.h1Tags.length > 1) score += 8
  if (s.wordCount >= 500) score += 15
  else if (s.wordCount >= 200) score += 8
  if (s.schemaTypes.length > 0) score += 15
  if (s.hasCTA) score += 10
  if (s.imageCount > 0 && s.imagesWithoutAlt === 0) score += 10
  else if (s.imageCount === 0) score += 5
  return score
}

function pageLabel(url: string): string {
  try {
    const pathname = new URL(url).pathname.replace(/\/$/, '') || '/'
    if (pathname === '/') return 'Homepage'
    const last = pathname.split('/').filter(Boolean).pop() ?? ''
    return last.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
  } catch {
    return url
  }
}

function shortHost(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

interface SiteIssue {
  label: string
  severity: 'error' | 'warn'
  urls: string[]
}

function getSiteWideIssues(pages: PageScanResult[]): SiteIssue[] {
  const ok = pages.filter(
    (p): p is PageScanResult & { signals: ScanSignals } =>
      p.status === 'success' && p.signals !== undefined,
  )
  const checks: { label: string; severity: SiteIssue['severity']; test: (s: ScanSignals) => boolean }[] = [
    { label: 'Missing H1 tag',            severity: 'error', test: s => s.h1Tags.length === 0 },
    { label: 'Missing meta description',  severity: 'error', test: s => !s.metaDescription },
    { label: 'No schema markup',          severity: 'error', test: s => s.schemaTypes.length === 0 },
    { label: 'No FAQ section',            severity: 'warn',  test: s => !s.hasFAQSection },
    { label: 'Thin content (<300 words)', severity: 'warn',  test: s => s.wordCount < 300 },
    { label: 'No CTA detected',           severity: 'warn',  test: s => !s.hasCTA },
    { label: 'Images missing alt text',   severity: 'warn',  test: s => s.imagesWithoutAlt > 0 },
    { label: 'No trust signals',          severity: 'warn',  test: s => s.trustSignals.length === 0 },
  ]
  return checks
    .map(c => ({ label: c.label, severity: c.severity, urls: ok.filter(p => c.test(p.signals)).map(p => p.url) }))
    .filter(c => c.urls.length > 0)
}

function exportMarkdownReport(pages: PageScanResult[], domain: string): void {
  const successful = pages.filter(p => p.status === 'success' && p.signals)
  const now = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  const issues = getSiteWideIssues(pages)

  let md = `# AI Visibility Engine — Multi-Page Audit Report\n\n`
  md += `**Domain:** ${domain}  \n**Scanned:** ${now}  \n**Pages Scanned:** ${successful.length} of ${pages.length} discovered\n\n`
  md += `---\n\n## Site-Wide Issues\n\n`
  if (issues.length === 0) {
    md += `No site-wide issues detected. ✓\n\n`
  } else {
    for (const issue of issues) {
      md += `- **${issue.label}**: ${issue.urls.length} page${issue.urls.length !== 1 ? 's' : ''} (${issue.urls.map(u => pageLabel(u)).slice(0, 4).join(', ')}${issue.urls.length > 4 ? '…' : ''})\n`
    }
    md += '\n'
  }

  md += `---\n\n## Page Results\n\n`
  pages.forEach((p, i) => {
    const s = p.signals
    if (p.status === 'error' || !s) {
      md += `### ${i + 1}. ${pageLabel(p.url)} — SCAN FAILED\n- **URL:** ${p.url}\n- **Error:** ${p.errorMessage ?? 'Unknown error'}\n\n`
      return
    }
    const score = pageHealthScore(s)
    md += `### ${i + 1}. ${pageLabel(p.url)} (${score}/100)\n`
    md += `- **URL:** ${p.url}\n`
    md += `- **H1:** ${s.h1Tags[0] ? `"${s.h1Tags[0]}"` : '⚠ Missing'}\n`
    md += `- **Title:** ${s.title ? `"${s.title}" (${s.titleLength} chars)` : '⚠ Missing'}\n`
    md += `- **Meta description:** ${s.metaDescription ? `${s.metaDescriptionLength} chars` : '⚠ Missing'}\n`
    md += `- **Word count:** ${s.wordCount}${s.wordCount < 200 ? ' ⚠ very thin' : s.wordCount < 500 ? ' ⚠ thin' : ''}\n`
    md += `- **Schema:** ${s.schemaTypes.length > 0 ? s.schemaTypes.join(', ') : '⚠ None'}\n`
    md += `- **FAQ section:** ${s.hasFAQSection ? '✓ Found' : '⚠ Not detected'}\n`
    md += `- **CTA:** ${s.hasCTA ? '✓ Detected' : '⚠ None'}\n`
    md += `- **Trust signals:** ${s.trustSignals.length > 0 ? s.trustSignals.join(', ') : 'None'}\n`
    md += `- **Images missing alt:** ${s.imagesWithoutAlt === 0 ? '✓ None' : `⚠ ${s.imagesWithoutAlt}`}\n\n`
  })

  md += `---\n\n*Generated by AI Visibility Engine · ${now}*\n`

  const blob = new Blob([md], { type: 'text/markdown; charset=utf-8' })
  const blobUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = `${domain}-audit-${new Date().toISOString().slice(0, 10)}.md`
  a.click()
  URL.revokeObjectURL(blobUrl)
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SignalRow({ label, value, status }: {
  label: string
  value: string
  status: 'ok' | 'warn' | 'error' | 'neutral'
}) {
  const dot = status === 'ok' ? 'bg-emerald-400' : status === 'warn' ? 'bg-amber-400' : status === 'error' ? 'bg-red-400' : 'bg-slate-600'
  const text = status === 'ok' ? 'text-emerald-400' : status === 'warn' ? 'text-amber-400' : status === 'error' ? 'text-red-400' : 'text-slate-400'
  return (
    <div className="flex items-start justify-between gap-2 py-1">
      <span className="text-[11px] text-slate-500 shrink-0">{label}</span>
      <div className="flex items-center gap-1.5 text-right min-w-0">
        <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0 mt-0.5', dot)} />
        <span className={clsx('text-[11px] font-medium break-all', text)}>{value}</span>
      </div>
    </div>
  )
}

function ScanError({ error, onRetry, onUseMock }: {
  error: ScanFailure
  onRetry: () => void
  onUseMock?: () => void
}) {
  const icon =
    error.error === 'timeout'       ? <Loader2 size={20} className="text-amber-400" /> :
    error.error === 'blocked'       ? <ShieldAlert size={20} className="text-amber-400" /> :
    error.error === 'network_error' ? <XCircle size={20} className="text-red-400" /> :
                                      <AlertTriangle size={20} className="text-amber-400" />
  const title =
    error.error === 'blocked'       ? 'Website blocked scanning' :
    error.error === 'timeout'       ? 'Homepage scan timed out' :
    error.error === 'network_error' ? 'Could not reach website' :
    error.error === 'not_html'      ? 'URL is not a web page' : 'Scan failed'
  return (
    <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0">{icon}</div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white">{title}</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">{error.userMessage}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={onRetry}
              className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-surface-200 px-3 py-1.5 text-[11px] font-medium text-slate-300 hover:text-white">
              Try again
            </button>
            {onUseMock && (
              <button type="button" onClick={onUseMock}
                className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-500">
                <Wand2 size={11} />
                Use representative mock data instead
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

interface ScanPhaseState {
  phase: 'homepage' | 'pages'
  currentUrl: string
  pageNum: number
  totalPages: number
  completed: number
}

function ScanningProgress({ phase, currentUrl, pageNum, totalPages, completed, completedPages }: ScanPhaseState & { completedPages: PageScanResult[] }) {
  const pct = totalPages > 1 ? Math.round((completed / totalPages) * 100) : 0
  return (
    <div className="py-4 space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
          <div className="absolute inset-0 animate-ping rounded-full bg-brand-600/20" />
          <div className="absolute inset-1 animate-spin rounded-full border-2 border-transparent border-t-brand-500" />
          <ScanSearch size={16} className="text-brand-400" />
        </div>
        <div className="min-w-0">
          {phase === 'homepage' ? (
            <>
              <p className="text-sm font-semibold text-white">Scanning homepage…</p>
              <p className="text-[11px] text-slate-500 truncate">{shortHost(currentUrl)}</p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-white">
                Scanning page {pageNum} of {totalPages}
              </p>
              <p className="text-[11px] text-slate-500 truncate max-w-xs">
                {currentUrl ? shortHost(currentUrl) + new URL(currentUrl).pathname : 'Discovering pages…'}
              </p>
            </>
          )}
        </div>
      </div>

      {phase === 'pages' && totalPages > 1 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>{completed} of {totalPages} pages scanned</span>
            <span>{pct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-surface-300 overflow-hidden">
            <div className="h-1.5 rounded-full bg-brand-500 transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      {completedPages.length > 0 && (
        <div className="space-y-1">
          {completedPages.map(p => (
            <div key={p.url} className="flex items-center gap-2">
              <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0',
                p.status === 'success' ? 'bg-emerald-400' : 'bg-red-400')} />
              <span className="truncate text-[11px] text-slate-400">{pageLabel(p.url)}</span>
              {p.status === 'success' && p.signals && (
                <span className="ml-auto shrink-0 text-[10px] text-slate-600">{p.signals.wordCount}w</span>
              )}
              {p.status === 'error' && (
                <span className="ml-auto shrink-0 text-[10px] text-red-400">failed</span>
              )}
            </div>
          ))}
        </div>
      )}

      <p className="text-[10px] text-slate-600">
        Pages are scanned sequentially to avoid rate limiting. Please wait…
      </p>
    </div>
  )
}

function PageRow({ page, index }: { page: PageScanResult; index: number }) {
  const [open, setOpen] = useState(false)

  if (page.status === 'error' || !page.signals) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-red-500/10 bg-red-500/5 px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] text-slate-600 shrink-0">#{index + 1}</span>
          <span className="truncate text-xs text-slate-400">{pageLabel(page.url)}</span>
          <span className="shrink-0 text-[10px] text-red-400">scan failed</span>
        </div>
        <a href={page.url} target="_blank" rel="noopener noreferrer"
          className="flex shrink-0 items-center gap-1 text-[10px] text-slate-500 hover:text-slate-300">
          <ExternalLink size={9} /> View
        </a>
      </div>
    )
  }

  const s = page.signals
  const score = pageHealthScore(s)
  const scoreColor = score >= 70 ? 'text-emerald-400' : score >= 40 ? 'text-amber-400' : 'text-red-400'
  const scoreBg   = score >= 70 ? 'bg-emerald-500/10' : score >= 40 ? 'bg-amber-500/10' : 'bg-red-500/10'

  return (
    <div className="rounded-lg border border-white/[0.06] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-center gap-2 px-3 py-2.5 hover:bg-white/[0.02] transition-colors"
      >
        <span className="w-5 shrink-0 text-[11px] text-slate-600">#{index + 1}</span>
        <span className="flex-1 truncate text-left text-xs text-slate-300">{pageLabel(page.url)}</span>
        {/* Status dots: H1 · Meta · Schema · FAQ · CTA */}
        <div className="flex items-center gap-1 shrink-0" title="H1 · Meta · Schema · FAQ · CTA">
          <span className={clsx('w-1.5 h-1.5 rounded-full', s.h1Tags.length > 0 ? 'bg-emerald-400' : 'bg-red-400')} />
          <span className={clsx('w-1.5 h-1.5 rounded-full', s.metaDescription ? 'bg-emerald-400' : 'bg-red-400')} />
          <span className={clsx('w-1.5 h-1.5 rounded-full', s.schemaTypes.length > 0 ? 'bg-emerald-400' : 'bg-amber-400')} />
          <span className={clsx('w-1.5 h-1.5 rounded-full', s.hasFAQSection ? 'bg-emerald-400' : 'bg-amber-400')} />
          <span className={clsx('w-1.5 h-1.5 rounded-full', s.hasCTA ? 'bg-emerald-400' : 'bg-amber-400')} />
        </div>
        <span className="shrink-0 text-[10px] text-slate-500">{s.wordCount}w</span>
        <span className={clsx('shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold', scoreBg, scoreColor)}>{score}%</span>
        <ChevronDown size={11} className={clsx('shrink-0 text-slate-500 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="border-t border-white/[0.05] px-3 py-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] text-slate-500">{page.url}</span>
            <a href={page.url} target="_blank" rel="noopener noreferrer"
              className="flex shrink-0 items-center gap-1 text-[10px] text-slate-500 hover:text-slate-300">
              <ExternalLink size={9} /> View Page
            </a>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-600">Content</p>
              <SignalRow label="H1" value={s.h1Tags[0] ? `"${s.h1Tags[0].slice(0, 45)}${s.h1Tags[0].length > 45 ? '…' : ''}"` : '⚠ Missing'} status={s.h1Tags.length > 0 ? 'ok' : 'error'} />
              <SignalRow label="Title" value={s.title ? `${s.titleLength} chars` : '⚠ Missing'} status={s.title ? (s.titleLength >= 20 && s.titleLength <= 65 ? 'ok' : 'warn') : 'error'} />
              <SignalRow label="Meta description" value={s.metaDescription ? `${s.metaDescriptionLength} chars` : '⚠ Missing'} status={s.metaDescription ? (s.metaDescriptionLength >= 50 ? 'ok' : 'warn') : 'error'} />
              <SignalRow label="Word count" value={`${s.wordCount}`} status={s.wordCount >= 500 ? 'ok' : s.wordCount >= 200 ? 'warn' : 'error'} />
              <SignalRow label="H2 headings" value={`${s.h2Tags.length}`} status={s.h2Tags.length >= 2 ? 'ok' : s.h2Tags.length > 0 ? 'warn' : 'error'} />
            </div>
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-600">AEO Signals</p>
              <SignalRow label="Schema" value={s.schemaTypes.length > 0 ? s.schemaTypes.slice(0, 2).join(', ') : '⚠ None'} status={s.schemaTypes.length > 0 ? 'ok' : 'error'} />
              <SignalRow label="FAQ section" value={s.hasFAQSection ? '✓ Found' : '⚠ None'} status={s.hasFAQSection ? 'ok' : 'warn'} />
              <SignalRow label="CTA" value={s.hasCTA ? '✓ Found' : '⚠ None'} status={s.hasCTA ? 'ok' : 'warn'} />
              <SignalRow label="Trust signals" value={`${s.trustSignals.length}`} status={s.trustSignals.length >= 2 ? 'ok' : s.trustSignals.length > 0 ? 'warn' : 'error'} />
              <SignalRow label="Alt text issues" value={s.imagesWithoutAlt === 0 ? '✓ None' : `⚠ ${s.imagesWithoutAlt}`} status={s.imagesWithoutAlt === 0 ? 'ok' : 'warn'} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function MultiPageResults({ pages, mergedData, onUseData, onExport }: {
  pages: PageScanResult[]
  mergedData: ExtractedWebsiteData
  onUseData: () => void
  onExport: () => void
}) {
  const successful = pages.filter(p => p.status === 'success' && p.signals)
  const issues = getSiteWideIssues(pages)
  const criticalIssues = issues.filter(i => i.severity === 'error')
  const warnIssues     = issues.filter(i => i.severity === 'warn')

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
        <div className="flex items-center gap-3">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-white">
              Scanned {successful.length} of {pages.length} pages
            </p>
            <p className="text-[10px] text-slate-500">
              {mergedData.domain} · {issues.length} issue type{issues.length !== 1 ? 's' : ''} found
              {pages.length - successful.length > 0 && ` · ${pages.length - successful.length} page${pages.length - successful.length !== 1 ? 's' : ''} failed`}
            </p>
          </div>
        </div>
        <button type="button" onClick={onExport}
          className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-surface-200 px-3 py-1.5 text-[11px] font-medium text-slate-400 hover:text-white transition-colors">
          <Download size={11} />
          Export Audit Summary
        </button>
      </div>

      {/* Site-wide issues */}
      {issues.length > 0 && (
        <div className="rounded-lg border border-white/[0.06] bg-surface-DEFAULT overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/[0.05] px-3 py-2.5">
            <Layers size={12} className="text-slate-500" />
            <span className="text-xs font-semibold text-slate-300">Site-Wide Issues</span>
            {criticalIssues.length > 0 && (
              <span className="ml-auto rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-400">
                {criticalIssues.length} critical
              </span>
            )}
          </div>
          <div className="divide-y divide-white/[0.03]">
            {issues.map(issue => (
              <div key={issue.label} className="flex items-start gap-2 px-3 py-2">
                <span className={clsx('mt-1 h-1.5 w-1.5 shrink-0 rounded-full',
                  issue.severity === 'error' ? 'bg-red-400' : 'bg-amber-400')} />
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] text-slate-300">{issue.label}</span>
                  <span className="ml-1.5 text-[11px] text-slate-500">
                    — {issue.urls.length} page{issue.urls.length !== 1 ? 's' : ''}
                    {' '}({issue.urls.map(u => pageLabel(u)).slice(0, 3).join(', ')}{issue.urls.length > 3 ? `… +${issue.urls.length - 3}` : ''})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dot legend */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500">
        <span className="font-medium text-slate-400">Dots per page:</span>
        {['H1', 'Meta', 'Schema', 'FAQ', 'CTA'].map(label => (
          <span key={label} className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />{label}
          </span>
        ))}
        <span className="ml-auto text-slate-600">Green=found · Amber=missing · Red=critical</span>
      </div>

      {/* Per-page rows */}
      <div className="space-y-1.5">
        {pages.map((p, i) => (
          <PageRow key={p.url} page={p} index={i} />
        ))}
      </div>

      {/* CTA */}
      <button type="button" onClick={onUseData}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition-all hover:bg-brand-500 active:scale-[0.98]">
        <Wand2 size={15} />
        Use {successful.length}-Page Scan Data for Audit
        <ArrowRight size={14} />
      </button>
      <p className="text-center text-[10px] text-slate-500">
        Audit scores update to reflect signals found across all {successful.length} scanned pages.
        Unknown signals (domain authority, backlinks) use neutral defaults.
      </p>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

type ScanState = 'idle' | 'scanning' | 'done' | 'error'

export function WebsiteScanner({
  initialUrl = '',
  companyName = '',
  onScanComplete,
  onFallbackToMock,
}: WebsiteScannerProps) {
  const [url, setUrl]             = useState(initialUrl)
  const [state, setState]         = useState<ScanState>('idle')
  const [scanPhase, setScanPhase] = useState<ScanPhaseState | null>(null)
  const [pages, setPages]         = useState<PageScanResult[]>([])
  const [mergedData, setMergedData] = useState<ExtractedWebsiteData | null>(null)
  const [error, setError]         = useState<ScanFailure | null>(null)

  async function fetchOnePage(pageUrl: string): Promise<PageScanResult> {
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: pageUrl }),
      })
      const data = await res.json()
      if (data.success) return { url: pageUrl, status: 'success', signals: data.signals }
      return { url: pageUrl, status: 'error', errorMessage: data.userMessage ?? 'Failed to scan this page.' }
    } catch {
      return { url: pageUrl, status: 'error', errorMessage: 'Network error scanning this page.' }
    }
  }

  async function startScan() {
    const trimmed = url.trim()
    if (!trimmed) return

    setState('scanning')
    setPages([])
    setMergedData(null)
    setError(null)
    setScanPhase({ phase: 'homepage', currentUrl: trimmed, pageNum: 1, totalPages: 1, completed: 0 })

    // 1. Scan homepage
    const homepageResult = await fetchOnePage(trimmed)

    if (homepageResult.status === 'error') {
      // Surface the API error details if available, otherwise generic
      setError({
        success: false,
        error: 'network_error',
        userMessage: homepageResult.errorMessage ?? 'Failed to scan the homepage. Please check the URL and try again.',
      })
      setState('error')
      return
    }

    const hp = homepageResult.signals!

    // 2. Discover additional pages from homepage internal links
    const priorityUrls = prioritisePages(hp.internalLinks, trimmed, 7)
    const totalPages   = 1 + priorityUrls.length
    const completed: PageScanResult[] = [homepageResult]

    setPages([homepageResult])
    setScanPhase({ phase: 'pages', currentUrl: '', pageNum: 1, totalPages, completed: 1 })

    // 3. Scan each additional page sequentially
    for (let i = 0; i < priorityUrls.length; i++) {
      const pageUrl = priorityUrls[i]
      setScanPhase({ phase: 'pages', currentUrl: pageUrl, pageNum: i + 2, totalPages, completed: i + 1 })

      const result = await fetchOnePage(pageUrl)
      completed.push(result)
      setPages([...completed])
    }

    // 4. Merge and finish
    try {
      const merged = mergeScans(completed, companyName)
      setMergedData(merged)
      setPages(completed)
      setState('done')
    } catch {
      setError({
        success: false,
        error: 'network_error',
        userMessage: 'Could not process the scan results. Please try again.',
      })
      setState('error')
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') startScan()
  }

  function handleExport() {
    if (!pages.length) return
    let domain = 'website'
    try { domain = new URL(pages[0].url).hostname.replace(/^www\./, '') } catch {}
    exportMarkdownReport(pages, domain)
  }

  return (
    <div className="rounded-xl border border-white/[0.08] bg-surface-50 p-5">
      {/* Header */}
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600/20">
          <ScanSearch size={16} className="text-brand-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-white">Multi-Page Website Scanner</h2>
            <span className="rounded-full border border-brand-600/30 bg-brand-600/10 px-2 py-0.5 text-[10px] font-medium text-brand-400">
              Up to 8 pages
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Discovers and scans homepage, about, services, FAQ, blog, and other key pages for a site-wide AEO/GEO audit.
          </p>
        </div>
      </div>

      {/* URL input */}
      <div className="mb-4 flex gap-2">
        <div className="relative flex-1">
          <Globe size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="url"
            value={url}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="https://yourwebsite.com"
            disabled={state === 'scanning'}
            className={clsx(
              'w-full rounded-lg border bg-surface-DEFAULT py-2.5 pl-8 pr-3 text-sm text-slate-200 placeholder-slate-600 outline-none transition-all',
              state === 'scanning'
                ? 'border-white/[0.04] cursor-not-allowed opacity-60'
                : 'border-white/[0.08] focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20',
            )}
          />
        </div>
        <button
          type="button"
          onClick={startScan}
          disabled={!url.trim() || state === 'scanning'}
          className={clsx(
            'flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all whitespace-nowrap',
            url.trim() && state !== 'scanning'
              ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/25 hover:bg-brand-500 active:scale-95'
              : 'bg-surface-300 text-slate-500 cursor-not-allowed',
          )}
        >
          {state === 'scanning' ? (
            <><Loader2 size={13} className="animate-spin" />Scanning…</>
          ) : (
            <><ScanSearch size={13} />Scan Website</>
          )}
        </button>
      </div>

      {/* Idle hint */}
      {state === 'idle' && (
        <p className="text-[10px] text-slate-600">
          Scans up to 8 pages server-side (bypasses browser CORS). Prioritises: homepage → about → services → FAQ → blog → case studies → contact.
          Most sites complete in 20–90 seconds depending on page load times.
        </p>
      )}

      {/* Scanning progress */}
      {state === 'scanning' && scanPhase && (
        <ScanningProgress {...scanPhase} completedPages={pages} />
      )}

      {/* Homepage error */}
      {state === 'error' && error && (
        <ScanError error={error} onRetry={startScan} onUseMock={onFallbackToMock} />
      )}

      {/* Multi-page results */}
      {state === 'done' && mergedData && (
        <MultiPageResults
          pages={pages}
          mergedData={mergedData}
          onUseData={() => onScanComplete(mergedData, pages)}
          onExport={handleExport}
        />
      )}
    </div>
  )
}
