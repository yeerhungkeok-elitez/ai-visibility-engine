'use client'

import { useMemo, useState } from 'react'
import { TrendingUp, ChevronDown, Zap, AlertTriangle, Package } from 'lucide-react'
import clsx from 'clsx'
import { computeProjection, type IssueLift, type CategoryProjection } from '@/lib/scoring/projection'
import type { DetailedAuditResult, FixPackEntry } from '@/types'

// ─── Constants ────────────────────────────────────────────────────────────────

const DISCLAIMER =
  'Projection is based on detected AEO/GEO readiness improvements. Actual AI visibility depends on search engines, third-party mentions, backlinks, reviews, and platform-specific ranking systems.'

// Short label for category table rows
const CAT_SHORT: Record<string, string> = {
  'entity-clarity':        'Entity Clarity',
  'aeo-content-structure': 'AEO Structure',
  'geo-authority-signals': 'GEO Authority',
  'technical-seo':         'Technical SEO',
  'schema-readiness':      'Schema',
  'content-depth':         'Content Depth',
  'trust-and-proof':       'Trust & Proof',
  'off-site-visibility':   'Off-Site',
  'conversion-readiness':  'Conversion',
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function scoreRingColor(s: number) {
  if (s >= 70) return 'border-emerald-400 text-emerald-400'
  if (s >= 50) return 'border-amber-400 text-amber-400'
  if (s >= 30) return 'border-orange-400 text-orange-400'
  return 'border-red-400 text-red-400'
}

function ScorePillar({
  label, score, lift, size = 'md', muted = false,
}: {
  label: string
  score: number
  lift?: number
  size?: 'sm' | 'md'
  muted?: boolean
}) {
  const ring = muted ? 'border-slate-600 text-slate-500' : scoreRingColor(score)
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className={clsx(
        'flex items-center justify-center rounded-full border-2 font-black',
        size === 'md' ? 'h-16 w-16 text-xl' : 'h-12 w-12 text-base',
        ring,
      )}>
        {score}
      </div>
      {lift !== undefined && lift > 0 && (
        <span className="text-[10px] font-bold text-emerald-400">+{lift} pts</span>
      )}
      <span className="max-w-[80px] text-center text-[10px] leading-tight text-slate-500">
        {label}
      </span>
    </div>
  )
}

function LiftChip({ lift }: { lift: number }) {
  if (lift <= 0) return <span className="text-[10px] text-slate-600">—</span>
  const cls =
    lift >= 10 ? 'bg-emerald-500/15 text-emerald-400' :
    lift >= 5  ? 'bg-brand-600/15 text-brand-400' :
                 'bg-slate-500/15 text-slate-400'
  return (
    <span className={clsx('rounded-full px-2 py-0.5 text-[10px] font-bold', cls)}>
      +{lift}
    </span>
  )
}

function MoverRow({ mover, rank }: { mover: IssueLift; rank: number }) {
  const barWidth = Math.min(100, Math.round(mover.overallLift * 11))
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-surface-300 text-[9px] font-bold text-slate-500">
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] text-slate-300">{mover.issueTitle}</p>
        <div className="mt-0.5 flex items-center gap-2">
          <div className="h-1 w-20 overflow-hidden rounded-full bg-surface-300">
            <div className="h-1 rounded-full bg-brand-500" style={{ width: `${barWidth}%` }} />
          </div>
          <span className="text-[9px] text-slate-600">
            {CAT_SHORT[mover.categoryId] ?? mover.categoryId}
          </span>
        </div>
        {mover.affectedUrl && (
          <a
            href={mover.affectedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-0.5 block truncate text-[9px] text-slate-600 hover:text-slate-400 transition-colors"
            onClick={e => e.stopPropagation()}
          >
            {mover.affectedUrl}
          </a>
        )}
      </div>
      <LiftChip lift={Math.round(mover.overallLift)} />
    </div>
  )
}

function CatRow({ cat, mode }: { cat: CategoryProjection; mode: 'qw' | 'all' | 'pack' }) {
  const projected =
    mode === 'qw'   ? cat.afterQuickWins :
    mode === 'pack' ? cat.afterFixPack   : cat.afterAllFixes
  const lift =
    mode === 'qw'   ? cat.liftQuickWins :
    mode === 'pack' ? cat.liftFixPack   : cat.liftAllFixes

  return (
    <div className="flex items-center gap-2">
      <span className="w-[88px] shrink-0 truncate text-[10px] text-slate-500">
        {CAT_SHORT[cat.id] ?? cat.id}
      </span>
      {/* Stacked bar: gray = current, brand = projected lift */}
      <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-surface-300">
        <div
          className="absolute inset-y-0 left-0 rounded-l-full bg-slate-500/70"
          style={{ width: `${cat.currentScore}%` }}
        />
        {lift > 0 && (
          <div
            className="absolute inset-y-0 rounded-r-full bg-brand-500/55"
            style={{ left: `${cat.currentScore}%`, width: `${lift}%` }}
          />
        )}
      </div>
      <span className="w-6 shrink-0 text-right font-mono text-[10px] text-slate-500">
        {cat.currentScore}
      </span>
      <span className="text-[9px] text-slate-600">→</span>
      <span className={clsx(
        'w-6 shrink-0 text-right font-mono text-[10px] font-semibold',
        lift > 0 ? 'text-emerald-400' : 'text-slate-500',
      )}>
        {projected}
      </span>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  result: DetailedAuditResult
  fixPack: FixPackEntry[]
}

type ViewMode = 'qw' | 'all' | 'pack'

export function ScoreProjection({ result, fixPack }: Props) {
  const [open, setOpen]         = useState(true)
  const [mode, setMode]         = useState<ViewMode>('all')

  const projection = useMemo(
    () => computeProjection(result, fixPack.map(e => e.issueId)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [result, fixPack.length, fixPack.map(e => e.issueId).join(',')],
  )

  const {
    currentOverall, afterQuickWins, afterAllFixes, afterFixPack,
    fixPackActive, categoryProjections, topMovers, quickWinMovers, fixPackMovers,
  } = projection

  const allLift = afterAllFixes - currentOverall
  const qwLift  = afterQuickWins - currentOverall
  const fpLift  = afterFixPack - currentOverall

  const activeMovers =
    mode === 'qw'   ? quickWinMovers :
    mode === 'pack' ? fixPackMovers  : topMovers

  // Sort categories by their lift in the current mode (most improved first)
  const sortedCats = [...categoryProjections].sort((a, b) => {
    const liftA = mode === 'qw' ? a.liftQuickWins : mode === 'pack' ? a.liftFixPack : a.liftAllFixes
    const liftB = mode === 'qw' ? b.liftQuickWins : mode === 'pack' ? b.liftFixPack : b.liftAllFixes
    return liftB - liftA
  })

  return (
    <div className="rounded-xl border border-white/[0.07] bg-surface-50 overflow-hidden">

      {/* ── Header ── */}
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-center justify-between px-5 py-4 hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600/20">
            <TrendingUp size={15} className="text-brand-400" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-white">Score Projection</p>
            <p className="text-[11px] text-slate-500">
              Estimated improvement · up to <span className="font-semibold text-slate-300">+{allLift} points</span> if all fixes applied
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {fixPackActive && (
            <span className="flex items-center gap-1 rounded-full border border-brand-600/30 bg-brand-600/10 px-2 py-0.5 text-[10px] font-semibold text-brand-400">
              <Package size={9} />
              {fixPack.length} in pack
            </span>
          )}
          <ChevronDown
            size={15}
            className={clsx('text-slate-500 transition-transform', open && 'rotate-180')}
          />
        </div>
      </button>

      {open && (
        <div className="space-y-5 border-t border-white/[0.05] p-5">

          {/* ── Score pillars ── */}
          <div className="flex flex-wrap items-end justify-center gap-6">
            <ScorePillar label="Current Score" score={currentOverall} muted />
            <div className="mb-5 text-slate-600 text-sm">→</div>
            <ScorePillar label="After Quick Wins" score={afterQuickWins} lift={qwLift} />
            <div className="mb-5 text-slate-600 text-sm">→</div>
            <ScorePillar label="After All Fixes" score={afterAllFixes} lift={allLift} />
            {fixPackActive && (
              <>
                <div className="mb-5 self-center text-[10px] text-slate-600">vs</div>
                <ScorePillar
                  label={`Your Pack (${fixPack.length})`}
                  score={afterFixPack}
                  lift={fpLift}
                  size="sm"
                />
              </>
            )}
          </div>

          {/* ── Stacked progress bar ── */}
          <div className="space-y-1.5">
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-surface-300">
              {/* Current baseline */}
              <div
                className="absolute inset-y-0 left-0 rounded-l-full bg-slate-500/60"
                style={{ width: `${currentOverall}%` }}
              />
              {/* Quick-wins lift */}
              <div
                className="absolute inset-y-0 bg-brand-500/50"
                style={{ left: `${currentOverall}%`, width: `${qwLift}%` }}
              />
              {/* Remaining lift (medium + complex fixes) */}
              <div
                className="absolute inset-y-0 rounded-r-full bg-emerald-400/35"
                style={{ left: `${afterQuickWins}%`, width: `${Math.max(0, allLift - qwLift)}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-[9px] text-slate-600">
              <span className="flex items-center gap-1">
                <span className="inline-block h-1.5 w-3 rounded-full bg-slate-500/60" />
                Current ({currentOverall})
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-1.5 w-3 rounded-full bg-brand-500/60" />
                Quick Wins (+{qwLift})
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-1.5 w-3 rounded-full bg-emerald-400/50" />
                All Fixes (+{allLift})
              </span>
            </div>
          </div>

          {/* ── Mode tabs ── */}
          <div className="flex items-center gap-1 self-start rounded-lg border border-white/[0.06] bg-surface-100/50 p-1">
            {([
              { key: 'qw',   label: `Quick Wins (+${qwLift})` },
              { key: 'all',  label: `All Fixes (+${allLift})` },
              ...(fixPackActive ? [{ key: 'pack', label: `Fix Pack (+${fpLift})` }] as const : []),
            ] as { key: ViewMode; label: string }[]).map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setMode(tab.key)}
                className={clsx(
                  'rounded-md px-3 py-1.5 text-[11px] font-medium transition-colors',
                  mode === tab.key
                    ? 'bg-surface-300 text-slate-100'
                    : 'text-slate-500 hover:text-slate-300',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* ── Two-column layout ── */}
          <div className="grid gap-5 lg:grid-cols-2">

            {/* Top movers */}
            <div>
              <p className="mb-3 text-xs font-semibold text-slate-300">
                Top Score Movers
                <span className="ml-1.5 text-[10px] font-normal text-slate-600">
                  (weighted overall contribution)
                </span>
              </p>
              <div className="space-y-2.5">
                {activeMovers.map((m, i) => (
                  <MoverRow key={m.issueId} mover={m} rank={i + 1} />
                ))}
                {activeMovers.length === 0 && (
                  <p className="text-[11px] text-slate-600">No fixes in this set.</p>
                )}
              </div>
            </div>

            {/* Category breakdown */}
            <div>
              <p className="mb-3 text-xs font-semibold text-slate-300">
                Category Breakdown
                <span className="ml-1.5 text-[10px] font-normal text-slate-600">
                  current → projected
                </span>
              </p>
              <div className="space-y-2">
                {sortedCats.map(cat => (
                  <CatRow key={cat.id} cat={cat} mode={mode} />
                ))}
              </div>
            </div>
          </div>

          {/* ── Fix pack nudge (shown only when pack is empty) ── */}
          {!fixPackActive && (
            <div className="flex items-start gap-2.5 rounded-lg border border-brand-600/15 bg-brand-600/5 px-4 py-3">
              <Zap size={12} className="mt-0.5 shrink-0 text-brand-400" />
              <p className="text-[11px] leading-relaxed text-slate-400">
                <span className="font-semibold text-brand-300">Tip:</span>
                {' '}Add fixes to your Fix Pack via the Fix Generator to see a personalised
                projection for the specific improvements you plan to implement.
              </p>
            </div>
          )}

          {/* ── Disclaimer ── */}
          <div className="flex items-start gap-2 rounded-lg border border-white/[0.05] bg-surface-100/30 px-3 py-2.5">
            <AlertTriangle size={11} className="mt-0.5 shrink-0 text-slate-600" />
            <p className="text-[10px] leading-relaxed text-slate-600">{DISCLAIMER}</p>
          </div>

        </div>
      )}
    </div>
  )
}
