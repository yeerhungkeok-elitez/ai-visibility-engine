import { TrendingUp, AlertTriangle, Zap, ArrowRight } from 'lucide-react'
import clsx from 'clsx'
import { computeProjection } from '@/lib/scoring/projection'
import type { DetailedAuditResult, FixPackEntry } from '@/types'

// ─── Constants ────────────────────────────────────────────────────────────────

const DISCLAIMER =
  'Projection is based on detected AEO/GEO readiness improvements. Actual AI visibility depends on search engines, third-party mentions, backlinks, reviews, and platform-specific ranking systems.'

const CAT_SHORT: Record<string, string> = {
  'entity-clarity':        'Entity Clarity',
  'aeo-content-structure': 'AEO Structure',
  'geo-authority-signals': 'GEO Authority',
  'technical-seo':         'Technical SEO',
  'schema-readiness':      'Schema Readiness',
  'content-depth':         'Content Depth',
  'trust-and-proof':       'Trust & Proof',
  'off-site-visibility':   'Off-Site Visibility',
  'conversion-readiness':  'Conversion Readiness',
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function scoreColor(s: number): string {
  if (s >= 70) return '#10b981'
  if (s >= 50) return '#f59e0b'
  if (s >= 30) return '#f97316'
  return '#ef4444'
}

function gradeLetter(s: number): string {
  if (s >= 85) return 'A'
  if (s >= 70) return 'B'
  if (s >= 55) return 'C'
  if (s >= 40) return 'D'
  return 'F'
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ScoreCard({
  label, score, lift, accent,
}: {
  label: string
  score: number
  lift?: number
  accent?: boolean
}) {
  const col = scoreColor(score)
  return (
    <div className={clsx(
      'rounded-xl border p-4 text-center',
      accent ? 'border-brand-200 bg-brand-50' : 'border-slate-200 bg-slate-50',
    )}>
      <div
        className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full border-2 text-xl font-black"
        style={{ borderColor: col, color: col }}
      >
        {score}
      </div>
      {lift !== undefined && lift > 0 && (
        <p className="mb-1 text-xs font-bold text-emerald-600">+{lift} points</p>
      )}
      <p className="text-[11px] font-semibold text-slate-700">{label}</p>
      <p className="text-[10px] text-slate-400">Grade {gradeLetter(score)}</p>
    </div>
  )
}

// ─── Main export ──────────────────────────────────────────────────────────────

interface Props {
  result: DetailedAuditResult
  fixPack: FixPackEntry[]
}

export function ReportScoreProjection({ result, fixPack }: Props) {
  const proj = computeProjection(result, fixPack.map(e => e.issueId))

  const {
    currentOverall, afterQuickWins, afterMediumFixes, afterAllFixes, afterFixPack,
    fixPackActive, categoryProjections, topMovers, quickWinMovers, fixPackMovers,
  } = proj

  const qwLift  = afterQuickWins  - currentOverall
  const allLift = afterAllFixes   - currentOverall
  const fpLift  = afterFixPack    - currentOverall

  const displayMovers = fixPackActive ? fixPackMovers : topMovers

  // 4-week improvement path derived from the projection milestones
  const weeks = [
    {
      week: 'Week 1–2',
      theme: 'Quick Wins Applied',
      from: currentOverall,
      to: afterQuickWins,
      color: 'border-emerald-300 bg-emerald-50',
      headColor: 'text-emerald-800',
      desc: 'Schema additions, meta rewrites, FAQ section, H1 fixes',
    },
    {
      week: 'Week 2–3',
      theme: 'Content & Structure',
      from: afterQuickWins,
      to: afterMediumFixes,
      color: 'border-blue-300 bg-blue-50',
      headColor: 'text-blue-800',
      desc: 'Trust signals, case studies, page word count improvements',
    },
    {
      week: 'Week 3–4',
      theme: 'Authority & Off-Site',
      from: afterMediumFixes,
      to: Math.round((afterMediumFixes + afterAllFixes) / 2),
      color: 'border-purple-300 bg-purple-50',
      headColor: 'text-purple-800',
      desc: 'Directory listings, Knowledge Panel, backlink outreach',
    },
    {
      week: 'Month 2–3',
      theme: 'Full Plan Implemented',
      from: Math.round((afterMediumFixes + afterAllFixes) / 2),
      to: afterAllFixes,
      color: 'border-amber-300 bg-amber-50',
      headColor: 'text-amber-800',
      desc: 'Complex technical fixes, Wikidata entry, press mentions',
    },
  ]

  // Top categories by all-fixes lift
  const topCats = [...categoryProjections]
    .sort((a, b) => b.liftAllFixes - a.liftAllFixes)
    .slice(0, 6)

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm print:break-inside-avoid">

      {/* ── Section heading ── */}
      <div className="mb-5 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2">
          <TrendingUp size={16} className="text-brand-600 shrink-0" />
          <h2 className="text-base font-bold text-slate-900">
            Estimated Improvement After Implementation
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Projected AI Recommendation Score based on resolving identified issues
        </p>
      </div>

      {/* ── Score cards ── */}
      <div className={clsx(
        'grid gap-3 mb-6',
        fixPackActive ? 'grid-cols-4' : 'grid-cols-3',
      )}>
        <ScoreCard label="Current Score" score={currentOverall} />
        <ScoreCard label="After Quick Wins" score={afterQuickWins} lift={qwLift} />
        <ScoreCard label="Full Plan" score={afterAllFixes} lift={allLift} accent />
        {fixPackActive && (
          <ScoreCard
            label={`Your Fix Pack (${fixPack.length})`}
            score={afterFixPack}
            lift={fpLift}
          />
        )}
      </div>

      {/* ── Progress bar ── */}
      <div className="mb-6 space-y-2">
        <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="absolute inset-y-0 left-0 rounded-l-full bg-slate-300"
            style={{ width: `${currentOverall}%` }}
          />
          <div
            className="absolute inset-y-0 bg-brand-400/60"
            style={{ left: `${currentOverall}%`, width: `${qwLift}%` }}
          />
          <div
            className="absolute inset-y-0 rounded-r-full bg-emerald-400/50"
            style={{ left: `${afterQuickWins}%`, width: `${Math.max(0, allLift - qwLift)}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
          <span className="flex items-center gap-1">
            <span className="inline-block h-1.5 w-3 rounded-full bg-slate-300" />Current ({currentOverall})
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-1.5 w-3 rounded-full bg-brand-400/70" />After Quick Wins (+{qwLift})
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-1.5 w-3 rounded-full bg-emerald-400/60" />Full Plan (+{allLift})
          </span>
        </div>
      </div>

      {/* ── Two-column: Top movers + Category table ── */}
      <div className="mb-6 grid gap-6 sm:grid-cols-2">

        {/* Top contributing fixes */}
        <div>
          <p className="mb-3 text-xs font-bold text-slate-700">
            Top Score Contributors
          </p>
          <div className="space-y-2.5">
            {displayMovers.slice(0, 5).map((m, i) => (
              <div key={m.issueId} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-500">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-slate-800">{m.issueTitle}</p>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-1 rounded-full bg-brand-500"
                      style={{ width: `${Math.min(100, m.overallLift * 11)}%` }}
                    />
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  +{Math.round(m.overallLift)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Category before/after */}
        <div>
          <p className="mb-3 text-xs font-bold text-slate-700">
            Category Impact (Current → Full Plan)
          </p>
          <div className="space-y-2">
            {topCats.map(cat => (
              <div key={cat.id} className="flex items-center gap-2">
                <span className="w-28 shrink-0 truncate text-[10px] text-slate-600">
                  {CAT_SHORT[cat.id] ?? cat.id}
                </span>
                <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="absolute inset-y-0 left-0 rounded-l-full bg-slate-300"
                    style={{ width: `${cat.currentScore}%` }}
                  />
                  {cat.liftAllFixes > 0 && (
                    <div
                      className="absolute inset-y-0 rounded-r-full bg-emerald-400/60"
                      style={{ left: `${cat.currentScore}%`, width: `${cat.liftAllFixes}%` }}
                    />
                  )}
                </div>
                <span className="w-5 shrink-0 text-right text-[10px] text-slate-500">
                  {cat.currentScore}
                </span>
                <ArrowRight size={9} className="shrink-0 text-slate-400" />
                <span
                  className="w-5 shrink-0 text-right text-[10px] font-bold"
                  style={{ color: scoreColor(cat.afterAllFixes) }}
                >
                  {cat.afterAllFixes}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── 30-day improvement path ── */}
      <div className="mb-5">
        <p className="mb-3 text-xs font-bold text-slate-700">
          Expected 30-Day Improvement Path
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {weeks.map((w, i) => (
            <div key={i} className={clsx('rounded-lg border p-3', w.color)}>
              <p className={clsx('text-[10px] font-black uppercase tracking-wide', w.headColor)}>
                {w.week}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-slate-800">{w.theme}</p>
              <div className="mt-1.5 flex items-center gap-1">
                <span className="text-sm font-black" style={{ color: scoreColor(w.from) }}>
                  {w.from}
                </span>
                <ArrowRight size={10} className="text-slate-400" />
                <span className="text-sm font-black" style={{ color: scoreColor(w.to) }}>
                  {w.to}
                </span>
                {w.to > w.from && (
                  <span className="ml-1 text-[10px] font-bold text-emerald-600">
                    (+{w.to - w.from})
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[10px] leading-snug text-slate-500">{w.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Quick wins callout ── */}
      <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
        <div className="flex items-start gap-2">
          <Zap size={13} className="mt-0.5 shrink-0 text-emerald-600" />
          <div>
            <p className="text-xs font-semibold text-slate-800">
              Start with quick wins for fastest impact
            </p>
            <p className="mt-0.5 text-[11px] text-slate-600">
              {quickWinMovers.length} quick-win fixes could lift your score from{' '}
              <strong>{currentOverall}</strong> to <strong>{afterQuickWins}</strong>{' '}
              (+{qwLift} points) — achievable within the first 1–2 weeks with no complex development work.
            </p>
          </div>
        </div>
      </div>

      {/* ── Disclaimer ── */}
      <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
        <AlertTriangle size={11} className="mt-0.5 shrink-0 text-slate-400" />
        <p className="text-[10px] leading-relaxed text-slate-500">{DISCLAIMER}</p>
      </div>

    </section>
  )
}
