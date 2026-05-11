'use client'

import { useState, useCallback, useEffect } from 'react'
import { Header } from '@/components/layout/Header'
import { ScoreBarChart } from '@/components/competitorGap/charts/ScoreBarChart'
import { CompetitorRadar } from '@/components/competitorGap/charts/CompetitorRadar'
import { GapBarChart } from '@/components/competitorGap/charts/GapBarChart'
import { StrengthMatrix } from '@/components/competitorGap/charts/StrengthMatrix'
import { AIRiskRank } from '@/components/competitorGap/charts/AIRiskRank'
import { PageStatsTable } from '@/components/competitorGap/charts/PageStatsTable'
import { scanCompetitor } from '@/lib/competitors/scanCompetitor'
import { scoreDimensionsFromPages, computePageStats } from '@/lib/competitors/scoreFromScans'
import { computeGaps, buildActionPlan } from '@/lib/competitors/gapAnalysis'
import { saveCompetitorReport, loadCompetitorReport } from '@/lib/competitors/competitorStorage'
import { exportCompetitorMD, exportCompetitorHTML } from '@/lib/competitors/exportReport'
import { loadDetailedAudit, loadProfile } from '@/lib/storage'
import {
  SCAN_DIMENSIONS, DIMENSION_LABELS,
} from '@/types/competitorScan'
import type {
  CompetitorEntry, BrandScanResult, CompetitorScanReport, ScanDimension,
} from '@/types/competitorScan'
import {
  GitCompare, ScanSearch, Plus, X, Loader2, AlertTriangle, RefreshCw,
  Download, Copy, Check, ChevronDown, ExternalLink, TrendingUp, Layers,
  BarChart2, Target, Zap, Clock, Shield,
  LayoutDashboard,
} from 'lucide-react'
import Link from 'next/link'
import clsx from 'clsx'

// ─── Brand colors ──────────────────────────────────────────────────────────────

const BRAND_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899']
const BRAND_BG     = ['bg-brand-500/15', 'bg-emerald-500/15', 'bg-amber-500/15', 'bg-pink-500/15']
const BRAND_TEXT   = ['text-brand-400', 'text-emerald-400', 'text-amber-400', 'text-pink-400']

// ─── Helpers ──────────────────────────────────────────────────────────────────

function host(url: string): string {
  try { return new URL(url.startsWith('http') ? url : `https://${url}`).hostname.replace(/^www\./, '') } catch { return url }
}

function scoreColor(s: number): string {
  if (s >= 70) return 'text-emerald-400'
  if (s >= 50) return 'text-amber-400'
  if (s >= 30) return 'text-orange-400'
  return 'text-red-400'
}

function scoreBg(s: number): string {
  if (s >= 70) return 'bg-emerald-500/15 border-emerald-500/25'
  if (s >= 50) return 'bg-amber-500/15 border-amber-500/25'
  if (s >= 30) return 'bg-orange-500/15 border-orange-500/25'
  return 'bg-red-500/15 border-red-500/25'
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function SectionCard({ title, subtitle, icon, children, id }: {
  title: string; subtitle?: string; icon?: React.ReactNode; children: React.ReactNode; id?: string
}) {
  return (
    <div id={id} className="rounded-xl border border-white/[0.07] bg-surface-50 overflow-hidden">
      <div className="flex items-center gap-3 border-b border-white/[0.05] px-5 py-4">
        {icon && (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600/20">
            {icon}
          </div>
        )}
        <div>
          <p className="text-sm font-semibold text-white">{title}</p>
          {subtitle && <p className="text-[11px] text-slate-500">{subtitle}</p>}
        </div>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

function ScoreRing({ score, size = 'md', color }: { score: number; size?: 'sm' | 'md'; color?: string }) {
  const c = color ?? (score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : score >= 30 ? '#f97316' : '#ef4444')
  const dim = size === 'md' ? 'h-14 w-14 text-xl' : 'h-10 w-10 text-base'
  return (
    <div
      className={clsx('flex items-center justify-center rounded-full border-2 font-black', dim)}
      style={{ borderColor: c, color: c }}
    >
      {score}
    </div>
  )
}

// ─── Competitor input form ─────────────────────────────────────────────────────

function CompetitorInputForm({
  entries,
  onChange,
  onScan,
  scanning,
}: {
  entries: CompetitorEntry[]
  onChange: (entries: CompetitorEntry[]) => void
  onScan: () => void
  scanning: boolean
}) {
  function set(i: number, field: keyof CompetitorEntry, val: string) {
    const next = [...entries]
    next[i] = { ...next[i], [field]: val }
    onChange(next)
  }

  function addEntry() {
    if (entries.length < 3) onChange([...entries, { name: '', url: '' }])
  }

  function removeEntry(i: number) {
    onChange(entries.filter((_, idx) => idx !== i))
  }

  const canScan = entries.some(e => e.url.trim())

  return (
    <div className="rounded-xl border border-white/[0.08] bg-surface-50 p-5">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600/20">
          <GitCompare size={15} className="text-brand-400" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">Add Competitors to Compare</h2>
          <p className="text-[11px] text-slate-500">
            Enter 1–3 competitor websites. We'll scan each one and compare across 15 AI visibility dimensions.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {entries.map((entry, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-lg border border-white/[0.06] bg-surface-DEFAULT p-3 sm:flex-row sm:items-start">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white mt-1.5"
              style={{ background: BRAND_COLORS[i + 1] ?? '#64748b' }}>
              {i + 1}
            </div>
            <div className="flex-1 grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={entry.name}
                onChange={e => set(i, 'name', e.target.value)}
                placeholder={`Competitor ${i + 1} name (e.g. Acme Corp)`}
                className="rounded-lg border border-white/[0.08] bg-surface-50 px-3 py-2 text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all"
              />
              <input
                type="url"
                value={entry.url}
                onChange={e => set(i, 'url', e.target.value)}
                placeholder="Website URL (e.g. https://acme.com)"
                className="rounded-lg border border-white/[0.08] bg-surface-50 px-3 py-2 text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all"
              />
            </div>
            {entries.length > 1 && (
              <button
                type="button"
                onClick={() => removeEntry(i)}
                className="mt-1.5 shrink-0 text-slate-600 hover:text-slate-400 transition-colors"
              >
                <X size={14} />
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {entries.length < 3 && (
          <button
            type="button"
            onClick={addEntry}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-surface-200 px-3 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
          >
            <Plus size={12} />
            Add Competitor
          </button>
        )}
        <button
          type="button"
          onClick={onScan}
          disabled={!canScan || scanning}
          className={clsx(
            'ml-auto flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-all',
            canScan && !scanning
              ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/25 hover:bg-brand-500 active:scale-95'
              : 'bg-surface-300 text-slate-500 cursor-not-allowed',
          )}
        >
          {scanning ? (
            <><Loader2 size={13} className="animate-spin" /> Scanning…</>
          ) : (
            <><ScanSearch size={13} /> Scan & Compare</>
          )}
        </button>
      </div>

      <p className="mt-3 text-[10px] text-slate-600">
        We scan each competitor's homepage + up to 5 priority pages. Scores are estimated from publicly available signals only — domain authority and backlinks are not included.
      </p>
    </div>
  )
}

// ─── Scan progress ────────────────────────────────────────────────────────────

type ScanStatus = 'queued' | 'scanning' | 'done' | 'error'

interface ScanState {
  name: string
  url: string
  status: ScanStatus
  pagesScanned: number
  currentPage?: string
  error?: string
}

function ScanProgress({ scans }: { scans: ScanState[] }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-surface-50 p-5 space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative flex h-7 w-7 shrink-0 items-center justify-center">
          <div className="absolute inset-0 animate-ping rounded-full bg-brand-600/20" />
          <ScanSearch size={13} className="text-brand-400" />
        </div>
        <p className="text-sm font-semibold text-white">Scanning competitors…</p>
      </div>
      {scans.map((s, i) => (
        <div key={s.name} className="flex items-start gap-3 rounded-lg border border-white/[0.05] bg-surface-DEFAULT px-3 py-2.5">
          <div
            className="mt-0.5 h-6 w-6 shrink-0 flex items-center justify-center rounded-full text-[9px] font-bold text-white"
            style={{ background: BRAND_COLORS[i + 1] ?? '#64748b' }}
          >
            {i + 1}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-200 truncate">{s.name || host(s.url)}</span>
              <span className={clsx('text-[10px] font-medium', {
                'text-slate-500': s.status === 'queued',
                'text-brand-400': s.status === 'scanning',
                'text-emerald-400': s.status === 'done',
                'text-red-400': s.status === 'error',
              })}>
                {s.status === 'queued'   ? 'Queued'
                : s.status === 'scanning' ? 'Scanning…'
                : s.status === 'done'     ? `Done — ${s.pagesScanned} pages`
                : `Error: ${s.error}`}
              </span>
            </div>
            {s.status === 'scanning' && s.currentPage && (
              <p className="mt-0.5 truncate text-[10px] text-slate-500">{s.currentPage}</p>
            )}
          </div>
          {s.status === 'scanning' && (
            <Loader2 size={13} className="mt-0.5 shrink-0 animate-spin text-brand-400" />
          )}
          {s.status === 'done'    && <Check size={13} className="mt-0.5 shrink-0 text-emerald-400" />}
          {s.status === 'error'   && <AlertTriangle size={13} className="mt-0.5 shrink-0 text-red-400" />}
        </div>
      ))}
    </div>
  )
}

// ─── Overview table ────────────────────────────────────────────────────────────

function OverviewTable({ brands }: { brands: BrandScanResult[] }) {
  const cols: { dim: ScanDimension; label: string }[] = [
    { dim: 'overall',          label: 'Overall' },
    { dim: 'aeo-readiness',    label: 'AEO' },
    { dim: 'geo-readiness',    label: 'GEO' },
    { dim: 'trust-authority',  label: 'Trust' },
    { dim: 'schema-readiness', label: 'Schema' },
    { dim: 'content-depth',    label: 'Content' },
  ]

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-white/[0.06]">
            <th className="pb-3 pr-4 text-xs font-semibold text-slate-500">Brand</th>
            <th className="pb-3 px-3 text-xs font-semibold text-slate-500">URL</th>
            <th className="pb-3 px-3 text-xs font-semibold text-slate-500">Pages</th>
            {cols.map(c => (
              <th key={c.dim} className="pb-3 px-3 text-center text-xs font-semibold text-slate-500">{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {brands.map((b, i) => (
            <tr key={b.name} className={clsx('border-b border-white/[0.04]', b.isYourSite && 'bg-brand-500/5')}>
              <td className="py-3 pr-4">
                <div className="flex items-center gap-2">
                  <div
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ background: BRAND_COLORS[i] ?? '#64748b' }}
                  />
                  <span className={clsx('text-sm font-semibold', BRAND_TEXT[i])}>
                    {b.name}
                    {b.isYourSite && <span className="ml-1 text-[10px] text-slate-500">(You)</span>}
                  </span>
                </div>
              </td>
              <td className="py-3 px-3">
                <a
                  href={b.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-300 transition-colors"
                >
                  <ExternalLink size={9} />
                  {host(b.url)}
                </a>
              </td>
              <td className="py-3 px-3 text-center text-[11px] text-slate-400">
                {b.stats.pagesSucceeded}
              </td>
              {cols.map(c => (
                <td key={c.dim} className="py-3 px-3 text-center">
                  <span className={clsx(
                    'inline-block rounded-full border px-2 py-0.5 text-[11px] font-bold',
                    scoreBg(b.scores[c.dim]),
                    scoreColor(b.scores[c.dim]),
                  )}>
                    {b.scores[c.dim]}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── Category comparison table ─────────────────────────────────────────────────

function CategoryTable({ brands, gaps }: { brands: BrandScanResult[]; gaps: ReturnType<typeof computeGaps> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-white/[0.06]">
            <th className="pb-3 pr-3 text-xs font-semibold text-slate-500">Dimension</th>
            {brands.map((b, i) => (
              <th key={b.name} className={clsx('pb-3 px-2 text-center text-xs font-semibold', BRAND_TEXT[i])}>
                {b.name}{b.isYourSite ? ' ✦' : ''}
              </th>
            ))}
            <th className="pb-3 px-2 text-center text-xs font-semibold text-slate-500">Gap</th>
            <th className="pb-3 pl-3 text-xs font-semibold text-slate-500">Recommended Action</th>
          </tr>
        </thead>
        <tbody>
          {gaps.map(g => (
            <tr key={g.dimension} className="border-b border-white/[0.04]">
              <td className="py-2.5 pr-3 text-slate-300 whitespace-nowrap font-medium">
                {DIMENSION_LABELS[g.dimension]}
              </td>
              {brands.map(b => (
                <td key={b.name} className="py-2.5 px-2 text-center">
                  <span className={clsx('font-semibold', scoreColor(b.scores[g.dimension]))}>
                    {b.scores[g.dimension]}
                  </span>
                </td>
              ))}
              <td className="py-2.5 px-2 text-center">
                <span className={clsx('font-bold text-sm', g.gap >= 0 ? 'text-emerald-400' : 'text-red-400')}>
                  {g.gap >= 0 ? `+${g.gap}` : g.gap}
                </span>
              </td>
              <td className="py-2.5 pl-3 text-slate-500 text-[10px] max-w-xs">
                {g.winner === 'competitor' ? g.action : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── Gap summary cards ─────────────────────────────────────────────────────────

function GapSummaryCards({ gaps }: { gaps: ReturnType<typeof computeGaps> }) {
  const winning = gaps.filter(g => g.winner === 'you')
  const losing  = gaps.filter(g => g.winner === 'competitor')
  const quickWins = losing.filter(g =>
    ['faq-coverage', 'schema-readiness', 'technical-seo', 'cta-strength', 'conversion-readiness'].includes(g.dimension)
  ).slice(0, 3)

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-400">
          Where You Win ({winning.length})
        </p>
        <div className="space-y-1.5">
          {winning.slice(0, 4).map(g => (
            <div key={g.dimension} className="flex items-center justify-between">
              <span className="text-[11px] text-slate-300">{DIMENSION_LABELS[g.dimension]}</span>
              <span className="text-[11px] font-bold text-emerald-400">+{g.gap}</span>
            </div>
          ))}
          {winning.length === 0 && <p className="text-[11px] text-slate-500">None yet — scan to discover.</p>}
        </div>
      </div>

      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-red-400">
          Biggest Gaps ({losing.length})
        </p>
        <div className="space-y-1.5">
          {losing.slice(0, 4).map(g => (
            <div key={g.dimension} className="flex items-center justify-between">
              <span className="text-[11px] text-slate-300">{DIMENSION_LABELS[g.dimension]}</span>
              <span className="text-[11px] font-bold text-red-400">{g.gap}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-brand-500/20 bg-brand-500/5 p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-400">
          Quick Wins to Close
        </p>
        <div className="space-y-2">
          {quickWins.map(g => (
            <div key={g.dimension}>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300">{DIMENSION_LABELS[g.dimension]}</span>
                <span className="text-[11px] text-amber-400">{g.gap}</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">{g.action.slice(0, 60)}…</p>
            </div>
          ))}
          {quickWins.length === 0 && (
            <p className="text-[11px] text-slate-500">No quick wins identified — check category table.</p>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Action plan ───────────────────────────────────────────────────────────────

function ActionPlanSection({ gaps }: { gaps: ReturnType<typeof computeGaps> }) {
  const plan = buildActionPlan(gaps)
  const weeks = [
    { key: 'week1',  label: '7-Day Quick Wins',          color: 'border-emerald-300 bg-emerald-50', headColor: 'text-emerald-800', icon: <Zap size={13} className="text-emerald-600" />, items: plan.week1 },
    { key: 'month1', label: '30-Day Content Fixes',       color: 'border-blue-300 bg-blue-50',       headColor: 'text-blue-800',    icon: <Target size={13} className="text-blue-600" />, items: plan.month1 },
    { key: 'month3', label: '90-Day Authority Building',  color: 'border-purple-300 bg-purple-50',   headColor: 'text-purple-800',  icon: <Shield size={13} className="text-purple-600" />, items: plan.month3 },
  ] as const

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {weeks.map(w => (
        <div key={w.key} className={clsx('rounded-xl border p-4', w.color)}>
          <div className="mb-3 flex items-center gap-2">
            {w.icon}
            <p className={clsx('text-xs font-black uppercase tracking-wide', w.headColor)}>{w.label}</p>
          </div>
          {w.items.length === 0 ? (
            <p className="text-xs text-slate-500">No gaps in this tier.</p>
          ) : (
            <ul className="space-y-2">
              {w.items.map((item, i) => (
                <li key={i} className="flex items-start gap-1.5 text-xs text-slate-700">
                  <span className="mt-0.5 shrink-0 text-slate-400">→</span>
                  {item.title}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  )
}

// ─── Competitor strengths section ──────────────────────────────────────────────

function CompetitorStrengthsSection({ brands }: { brands: BrandScanResult[] }) {
  const competitors = brands.filter(b => !b.isYourSite)
  const yourSite    = brands.find(b => b.isYourSite)
  if (!yourSite) return null

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {competitors.map((comp, i) => {
        const strengths = SCAN_DIMENSIONS
          .filter(d => d !== 'overall' && comp.scores[d] > yourSite.scores[d] + 5)
          .sort((a, b) => (comp.scores[b] - yourSite.scores[b]) - (comp.scores[a] - yourSite.scores[a]))
          .slice(0, 4)

        const weaknesses = SCAN_DIMENSIONS
          .filter(d => d !== 'overall' && comp.scores[d] < yourSite.scores[d] - 5)
          .slice(0, 3)

        return (
          <div key={comp.name} className="rounded-xl border border-white/[0.06] bg-surface-50 p-4">
            <div className="mb-3 flex items-center gap-2">
              <div
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ background: BRAND_COLORS[i + 1] ?? '#64748b' }}
              />
              <span className={clsx('text-sm font-semibold', BRAND_TEXT[i + 1])}>
                {comp.name}
              </span>
              <span className={clsx('ml-auto rounded-full border px-2 py-0.5 text-[11px] font-bold', scoreBg(comp.scores.overall), scoreColor(comp.scores.overall))}>
                {comp.scores.overall}
              </span>
            </div>

            {strengths.length > 0 && (
              <div className="mb-3">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-red-400/70">
                  Stronger than you in
                </p>
                <div className="space-y-1">
                  {strengths.map(d => (
                    <div key={d} className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">{DIMENSION_LABELS[d]}</span>
                      <span className="text-[10px] text-red-400 font-semibold">
                        {comp.scores[d]} vs {yourSite.scores[d]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {weaknesses.length > 0 && (
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400/70">
                  You lead here
                </p>
                <div className="space-y-1">
                  {weaknesses.map(d => (
                    <div key={d} className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">{DIMENSION_LABELS[d]}</span>
                      <span className="text-[10px] text-emerald-400 font-semibold">
                        {yourSite.scores[d]} vs {comp.scores[d]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {comp.scanError && (
              <p className="mt-2 text-[10px] text-amber-400">
                ⚠ Scan partial: {comp.scanError}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── Pages to create / improve ─────────────────────────────────────────────────

function PageRecommendations({ gaps }: { gaps: ReturnType<typeof computeGaps> }) {
  const recs: { title: string; type: 'create' | 'improve'; reason: string }[] = []

  const g = Object.fromEntries(gaps.map(g => [g.dimension, g]))

  if (g['faq-coverage']?.winner === 'competitor')
    recs.push({ type: 'create', title: 'Dedicated FAQ Page', reason: `Competitor leads by ${Math.abs(g['faq-coverage'].gap)} points — add FAQPage schema with 15+ questions.` })
  if (g['case-study-coverage']?.winner === 'competitor')
    recs.push({ type: 'create', title: '3 Case Study Pages', reason: 'Case studies are the highest-trust content AI systems cite in recommendations.' })
  if (g['blog-insights']?.winner === 'competitor')
    recs.push({ type: 'create', title: 'Blog / Insights Hub', reason: `Content library gap of ${Math.abs(g['blog-insights']?.gap ?? 0)} points — publish regular insights targeting buyer questions.` })
  if (g['service-depth']?.winner === 'competitor')
    recs.push({ type: 'improve', title: 'Service Pages (expand to 700+ words)', reason: 'Add use cases, FAQ sections, and Service schema to each service page.' })
  if (g['entity-clarity']?.winner === 'competitor')
    recs.push({ type: 'improve', title: 'About / Company Page', reason: 'Add Organization schema with sameAs links (LinkedIn, Crunchbase) for entity clarity.' })
  if (g['trust-authority']?.winner === 'competitor')
    recs.push({ type: 'improve', title: 'Trust & Credentials Page', reason: 'Add certifications, security page, and client logos above the fold on key pages.' })
  if (g['aeo-readiness']?.winner === 'competitor')
    recs.push({ type: 'create', title: 'Comparison & Alternative Pages', reason: 'Comparison pages are highly cited by AI tools when users ask "which is better".' })

  if (!recs.length) {
    return <p className="text-sm text-slate-500">No specific page creation gaps detected — you're competitive across all dimensions.</p>
  }

  return (
    <div className="space-y-3">
      {recs.map((r, i) => (
        <div key={i} className="flex items-start gap-3 rounded-lg border border-white/[0.06] bg-surface-DEFAULT p-3">
          <span className={clsx(
            'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold',
            r.type === 'create'
              ? 'bg-brand-500/15 text-brand-400'
              : 'bg-amber-500/15 text-amber-400',
          )}>
            {r.type === 'create' ? 'Create' : 'Improve'}
          </span>
          <div>
            <p className="text-xs font-semibold text-slate-200">{r.title}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">{r.reason}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Copy summary ──────────────────────────────────────────────────────────────

function copySummaryText(brands: BrandScanResult[], gaps: ReturnType<typeof computeGaps>): string {
  const your = brands.find(b => b.isYourSite)
  const best = [...brands.filter(b => !b.isYourSite)].sort((a, b) => b.scores.overall - a.scores.overall)[0]
  if (!your || !best) return ''
  const losing = gaps.filter(g => g.winner === 'competitor').slice(0, 3)
  let txt = `Competitor Gap Summary — ${your.name} vs ${brands.filter(b => !b.isYourSite).map(b => b.name).join(', ')}\n\n`
  txt += `Your AI Score: ${your.scores.overall}/100 | Best Competitor (${best.name}): ${best.scores.overall}/100\n\n`
  txt += `Top Gaps to Close:\n`
  losing.forEach((g, i) => { txt += `${i + 1}. ${DIMENSION_LABELS[g.dimension]}: You ${g.yourScore} vs ${g.bestCompetitorScore} (gap: ${g.gap})\n` })
  return txt
}

// ─── Main page ──────────────────────────────────────────────────────────────────

export default function CompetitorGapPage() {
  const [entries, setEntries]   = useState<CompetitorEntry[]>([{ name: '', url: '' }])
  const [scanStates, setScanStates] = useState<ScanState[]>([])
  const [scanning, setScanning] = useState(false)
  const [report, setReport]     = useState<CompetitorScanReport | null>(null)
  const [copied, setCopied]     = useState(false)
  const [noProfile, setNoProfile] = useState(false)

  // Load saved report on mount
  useEffect(() => {
    const saved = loadCompetitorReport()
    if (saved) {
      setReport(saved.report)
      setEntries(saved.entries.length ? saved.entries : [{ name: '', url: '' }])
    }
  }, [])

  const handleScan = useCallback(async () => {
    const filledEntries = entries.filter(e => e.url.trim())
    if (!filledEntries.length) return

    // Load user's own scan result (from audit page) OR fake from profile
    const auditResult = loadDetailedAudit()
    const profile     = loadProfile()
    if (!profile) { setNoProfile(true); return }
    setNoProfile(false)

    setScanning(true)
    setReport(null)

    // Init scan state
    const initialStates: ScanState[] = filledEntries.map(e => ({
      name: e.name || host(e.url),
      url:  e.url,
      status: 'queued',
      pagesScanned: 0,
    }))
    setScanStates(initialStates)

    const competitorResults: BrandScanResult[] = []

    for (let i = 0; i < filledEntries.length; i++) {
      const entry = filledEntries[i]

      setScanStates(prev => prev.map((s, idx) =>
        idx === i ? { ...s, status: 'scanning' } : s,
      ))

      const { pages, error } = await scanCompetitor(entry.url, (phase, pageUrl, done, total) => {
        setScanStates(prev => prev.map((s, idx) =>
          idx === i ? { ...s, currentPage: pageUrl, pagesScanned: done } : s,
        ))
      })

      setScanStates(prev => prev.map((s, idx) =>
        idx === i ? {
          ...s,
          status:       error && pages.filter(p => p.status === 'success').length === 0 ? 'error' : 'done',
          pagesScanned: pages.filter(p => p.status === 'success').length,
          error,
        } : s,
      ))

      const scores = scoreDimensionsFromPages(pages)
      const stats  = computePageStats(pages)

      competitorResults.push({
        name:       entry.name || host(entry.url),
        url:        entry.url,
        notes:      entry.notes,
        isYourSite: false,
        pages,
        scores,
        stats,
        scanError:  error,
        scannedAt:  new Date().toISOString(),
      })
    }

    // Build your site's BrandScanResult from audit data
    // If no real scan exists, we derive scores from audit categories
    let yourPages = auditResult ? [] : []
    let yourScores: Record<ScanDimension, number> | null = null

    if (auditResult) {
      // Map audit category scores to our 15 dimensions
      const catMap: Record<string, number> = {}
      auditResult.categories.forEach(c => { catMap[c.id] = c.score })
      yourScores = {
        'overall':              auditResult.overallScore,
        'aeo-readiness':        catMap['aeo-content-structure'] ?? 30,
        'geo-readiness':        catMap['geo-authority-signals'] ?? 30,
        'entity-clarity':       catMap['entity-clarity']        ?? 30,
        'technical-seo':        catMap['technical-seo']         ?? 30,
        'schema-readiness':     catMap['schema-readiness']      ?? 30,
        'trust-authority':      catMap['trust-and-proof']       ?? 30,
        'content-depth':        catMap['content-depth']         ?? 30,
        'conversion-readiness': catMap['conversion-readiness']  ?? 30,
        'faq-coverage':         Math.round((catMap['aeo-content-structure'] ?? 30) * 0.9),
        'case-study-coverage':  Math.round((catMap['trust-and-proof'] ?? 30) * 0.8),
        'blog-insights':        Math.round((catMap['content-depth'] ?? 30) * 0.85),
        'service-depth':        Math.round((catMap['content-depth'] ?? 30) * 0.9),
        'internal-linking':     Math.round((catMap['technical-seo'] ?? 30) * 0.85),
        'cta-strength':         Math.round((catMap['conversion-readiness'] ?? 30) * 0.9),
      }
    }

    const yourSite: BrandScanResult = {
      name:       profile.companyName,
      url:        profile.website,
      isYourSite: true,
      pages:      yourPages,
      scores:     yourScores ?? scoreDimensionsFromPages([]),
      stats:      computePageStats(yourPages),
      scannedAt:  new Date().toISOString(),
    }

    const gaps = computeGaps(yourSite, competitorResults)
    const newReport: CompetitorScanReport = {
      yourSite,
      competitors: competitorResults,
      gaps,
      generatedAt: new Date().toISOString(),
    }

    setReport(newReport)
    saveCompetitorReport(filledEntries, newReport)
    setScanning(false)
  }, [entries])

  function handleCopySummary() {
    if (!report) return
    const text = copySummaryText([report.yourSite, ...report.competitors], report.gaps)
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const allBrands = report ? [report.yourSite, ...report.competitors] : []
  const bestComp  = report
    ? [...report.competitors].sort((a, b) => b.scores.overall - a.scores.overall)[0]
    : null

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <Header
        title="Competitor Gap Scanner"
        subtitle="Compare your AI visibility against up to 3 competitors across 15 dimensions"
      />

      <main className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-5xl space-y-6">

          {/* No audit profile warning */}
          {noProfile && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/5 py-10 text-center">
              <AlertTriangle size={24} className="mb-3 text-amber-400" />
              <h2 className="mb-1.5 text-sm font-bold text-white">Run a website audit first</h2>
              <p className="mb-4 max-w-sm text-xs text-slate-400">
                We use your audit scores as your baseline. Run a website audit on the Audit page, then come back here.
              </p>
              <Link href="/audit" className="flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-500">
                <LayoutDashboard size={14} /> Go to Audit
              </Link>
            </div>
          )}

          {/* Input form */}
          <CompetitorInputForm
            entries={entries}
            onChange={setEntries}
            onScan={handleScan}
            scanning={scanning}
          />

          {/* Scan progress */}
          {scanning && scanStates.length > 0 && (
            <ScanProgress scans={scanStates} />
          )}

          {/* Results */}
          {report && !scanning && (
            <div className="space-y-6 animate-fade-up">

              {/* Export bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-surface-50 px-4 py-3">
                <p className="text-xs text-slate-500">
                  Scanned {allBrands.length} brands · {new Date(report.generatedAt).toLocaleString()}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className={clsx(
                      'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-all',
                      copied
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                        : 'border-white/[0.08] bg-surface-200 text-slate-400 hover:text-slate-200',
                    )}
                  >
                    {copied ? <Check size={10} /> : <Copy size={10} />}
                    {copied ? 'Copied!' : 'Copy Summary'}
                  </button>
                  <button
                    type="button"
                    onClick={() => exportCompetitorMD(report)}
                    className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-surface-200 px-3 py-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    <Download size={10} /> Export MD
                  </button>
                  <button
                    type="button"
                    onClick={() => exportCompetitorHTML(report)}
                    className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-500 transition-colors shadow-lg shadow-brand-600/20"
                  >
                    <Download size={10} /> Export HTML
                  </button>
                  <button
                    type="button"
                    onClick={() => { setReport(null); setScanStates([]) }}
                    className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-surface-200 px-3 py-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    <RefreshCw size={10} /> Re-scan
                  </button>
                </div>
              </div>

              {/* 1. Competitor Overview */}
              <SectionCard
                title="Competitor Overview"
                subtitle="Overall AI visibility scores across all brands"
                icon={<BarChart2 size={15} className="text-brand-400" />}
              >
                <OverviewTable brands={allBrands} />
              </SectionCard>

              {/* 2. Visual Score Comparison */}
              <SectionCard
                title="Visual Score Comparison"
                subtitle="Side-by-side charts across 6 key AI visibility dimensions"
                icon={<TrendingUp size={15} className="text-brand-400" />}
              >
                <div className="space-y-6">
                  <div>
                    <p className="mb-1 text-xs font-semibold text-slate-300">Score Bar Chart</p>
                    <p className="mb-3 text-[11px] text-slate-500">
                      Compares all brands side-by-side across overall score and 5 key dimensions. Taller bars = stronger AI visibility signal in that area.
                    </p>
                    <ScoreBarChart brands={allBrands} />
                  </div>

                  {bestComp && (
                    <div>
                      <p className="mb-1 text-xs font-semibold text-slate-300">Radar Chart — You vs Best Competitor</p>
                      <p className="mb-3 text-[11px] text-slate-500">
                        The blue shape is your site; green is the strongest competitor. Larger area = stronger AI readiness. Focus on dimensions where the green shape extends beyond yours.
                      </p>
                      <CompetitorRadar yourSite={report.yourSite} bestCompetitor={bestComp} />
                    </div>
                  )}

                  <div>
                    <p className="mb-1 text-xs font-semibold text-slate-300">Gap Difference Chart</p>
                    <p className="mb-3 text-[11px] text-slate-500">
                      Green bars = you lead. Red bars = competitor leads. Longer red bar = bigger priority gap to close.
                    </p>
                    <GapBarChart gaps={report.gaps} />
                  </div>
                </div>
              </SectionCard>

              {/* 3. Gap Summary */}
              <SectionCard
                title="Gap Summary"
                subtitle="Where you're winning, where competitors lead, and the fastest gaps to close"
                icon={<Target size={15} className="text-brand-400" />}
              >
                <GapSummaryCards gaps={report.gaps} />
              </SectionCard>

              {/* 4. Category Comparison */}
              <SectionCard
                title="15-Dimension Category Comparison"
                subtitle="Full breakdown across all AI visibility dimensions with recommended actions"
                icon={<Layers size={15} className="text-brand-400" />}
              >
                <CategoryTable brands={allBrands} gaps={report.gaps} />
              </SectionCard>

              {/* 5. Competitor Strengths */}
              <SectionCard
                title="Competitor Strengths"
                subtitle="What each competitor does better and where you already lead"
                icon={<Shield size={15} className="text-brand-400" />}
              >
                <CompetitorStrengthsSection brands={allBrands} />
              </SectionCard>

              {/* 6. Strength Matrix */}
              <SectionCard
                title="Competitor Strength Matrix"
                subtitle="Color-coded grid showing strong / moderate / weak across 8 key dimensions"
                icon={<Layers size={15} className="text-brand-400" />}
              >
                <StrengthMatrix brands={allBrands} />
                <p className="mt-3 text-[10px] text-slate-600">
                  Strong = 68+, Moderate = 40–67, Weak = below 40. Scores derived from publicly scanned pages.
                </p>
              </SectionCard>

              {/* 7. Pages Scanned Comparison */}
              <SectionCard
                title="Pages Scanned — Content Comparison"
                subtitle="Word count, FAQ, schema, CTA, and trust signal coverage per brand"
                icon={<BarChart2 size={15} className="text-brand-400" />}
              >
                <PageStatsTable brands={allBrands} />
                <p className="mt-3 text-[10px] text-slate-600">
                  ▲ = highest value in category. Based on scanned pages only — estimates for your site use audit data.
                </p>
              </SectionCard>

              {/* 8. AI Recommendation Risk */}
              <SectionCard
                title="AI Recommendation Likelihood"
                subtitle="Which brands are most likely to appear in AI-generated recommendations"
                icon={<ScanSearch size={15} className="text-brand-400" />}
              >
                <AIRiskRank brands={allBrands} />
                <div className="mt-4 rounded-lg border border-amber-500/15 bg-amber-500/5 px-4 py-3">
                  <p className="text-[11px] text-slate-400">
                    <span className="font-semibold text-amber-400">How this is calculated:</span>{' '}
                    AI recommendation likelihood is based on schema coverage, FAQ content, entity clarity, trust signals, and content depth — the primary factors that influence how often AI tools like ChatGPT, Perplexity, and Gemini cite a brand.
                  </p>
                </div>
              </SectionCard>

              {/* 9. Pages to Create / Improve */}
              <SectionCard
                title="Pages to Create or Improve"
                subtitle="Based on competitor gaps — new content and page improvements that will close gaps fastest"
                icon={<Zap size={15} className="text-brand-400" />}
              >
                <PageRecommendations gaps={report.gaps} />
              </SectionCard>

              {/* 10. Action Plan */}
              <SectionCard
                title="Competitor Gap Action Plan"
                subtitle="Week-by-week plan to close the most important gaps"
                icon={<Clock size={15} className="text-brand-400" />}
              >
                <ActionPlanSection gaps={report.gaps} />
              </SectionCard>

            </div>
          )}

          {/* Empty state */}
          {!report && !scanning && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-white/[0.06] bg-surface-50 py-16 text-center">
              <div className="mb-5 flex items-center gap-3 opacity-30">
                {['A', 'B', 'C'].map(l => (
                  <div
                    key={l}
                    className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/[0.08] bg-surface-200 text-lg font-bold text-slate-400"
                  >
                    {l}
                  </div>
                ))}
              </div>
              <h3 className="text-sm font-semibold text-slate-300">
                Enter competitor URLs to start scanning
              </h3>
              <p className="mt-1.5 max-w-xs text-xs text-slate-500">
                We'll scan each competitor's homepage + up to 5 priority pages and compare across 15 AI visibility dimensions with visual charts.
              </p>
            </div>
          )}

        </div>
      </main>
    </div>
  )
}
