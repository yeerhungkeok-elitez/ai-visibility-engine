'use client'

import { useState } from 'react'
import clsx from 'clsx'
import {
  CheckCircle2, XCircle, Quote, Lightbulb, Wand2,
  ChevronDown, Clock, Loader2, Minus, FlaskConical,
} from 'lucide-react'
import type { PlatformTestResult, PlatformTestStatus } from '@/types/visibility'
import type { PlatformConfig } from '@/types/visibility'

interface PlatformCardProps {
  config: PlatformConfig
  status: PlatformTestStatus
  result?: PlatformTestResult
}

function MetricChip({
  label,
  value,
  colorClass,
  borderClass,
  bgClass,
}: {
  label: string
  value: boolean | null
  colorClass: string
  borderClass: string
  bgClass: string
}) {
  if (value === null) {
    return (
      <div className="flex items-center gap-1 rounded-full border border-white/[0.06] bg-surface-200 px-2.5 py-1 text-[10px] font-semibold text-slate-500">
        <Minus size={9} />
        {label}
      </div>
    )
  }
  return (
    <div className={clsx(
      'flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold',
      value
        ? `${borderClass} ${bgClass} ${colorClass}`
        : 'border-white/[0.06] bg-surface-200 text-slate-500'
    )}>
      {value ? <CheckCircle2 size={9} /> : <XCircle size={9} />}
      {label}
    </div>
  )
}

function ExpandableSection({
  title,
  icon,
  children,
  defaultOpen = false,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="rounded-lg border border-white/[0.05] bg-surface-DEFAULT overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left"
      >
        <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
          <span className="text-slate-400">{icon}</span>
          {title}
        </div>
        <ChevronDown size={12} className={clsx('shrink-0 text-slate-500 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="border-t border-white/[0.05] px-3 pb-3 pt-2.5 text-[11px] leading-relaxed text-slate-400 whitespace-pre-line">
          {children}
        </div>
      )}
    </div>
  )
}

export function PlatformCard({ config, status, result }: PlatformCardProps) {
  const isIdle    = status === 'idle'
  const isQueued  = status === 'queued'
  const isTesting = status === 'testing'
  const isDone    = status === 'done'

  const scoreColor = result
    ? result.platformScore >= 70 ? '#34d399'
      : result.platformScore >= 40 ? '#fbbf24'
      : '#f87171'
    : '#64748b'

  return (
    <div className={clsx(
      'rounded-xl border transition-all duration-300',
      isDone
        ? `${config.borderClass} bg-surface-50`
        : 'border-white/[0.06] bg-surface-50',
      isQueued && 'opacity-60',
    )}>
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <div className={clsx(
            'flex h-9 w-9 items-center justify-center rounded-lg text-lg',
            isDone ? config.bgClass : 'bg-surface-200',
          )}>
            {config.emoji}
          </div>
          <div>
            <p className={clsx(
              'text-sm font-semibold',
              isDone ? 'text-white' : 'text-slate-400',
            )}>
              {config.name}
            </p>
            <p className="text-[10px] text-slate-500">{config.company}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isTesting && (
            <div className="flex items-center gap-1.5 text-[11px]">
              <Loader2 size={12} className="animate-spin" style={{ color: config.color }} />
              <span style={{ color: config.color }}>Testing…</span>
            </div>
          )}
          {isQueued && (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Clock size={12} />
              Queued
            </div>
          )}
          {isIdle && <div className="text-[11px] text-slate-600">—</div>}
          {isDone && result && (
            <div className="text-right">
              <span className="block text-2xl font-bold leading-none" style={{ color: scoreColor }}>
                {result.platformScore}
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-widest text-slate-500">score</span>
            </div>
          )}
        </div>
      </div>

      {/* Testing animation */}
      {isTesting && (
        <div className="px-4 pb-4 space-y-2">
          {[60, 80, 45, 70].map((w, i) => (
            <div
              key={i}
              className="h-2 animate-pulse rounded-full bg-surface-200"
              style={{ width: `${w}%`, animationDelay: `${i * 150}ms` }}
            />
          ))}
        </div>
      )}

      {/* Idle state */}
      {isIdle && (
        <div className="px-4 pb-4">
          <p className="text-[11px] text-slate-600 italic">Run a test to see results</p>
        </div>
      )}

      {/* Done — full result */}
      {isDone && result && (
        <div className="border-t border-white/[0.06] px-4 pb-4 pt-4 space-y-3">
          {/* Simulated label */}
          <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/15 bg-amber-500/5 px-2.5 py-1.5">
            <FlaskConical size={10} className="text-amber-400 shrink-0" />
            <span className="text-[10px] font-semibold text-amber-400/90">Simulated Result</span>
            <span className="text-[10px] text-slate-500">— real API integration coming soon</span>
          </div>
          {/* Metric chips */}
          <div className="flex flex-wrap gap-1.5">
            <MetricChip
              label="Mentioned"
              value={result.mentioned}
              colorClass={config.colorClass}
              borderClass={config.borderClass}
              bgClass={config.bgClass}
            />
            <MetricChip
              label={result.recommendedRank ? `#${result.recommendedRank} Pick` : 'Recommended'}
              value={result.recommended}
              colorClass={config.colorClass}
              borderClass={config.borderClass}
              bgClass={config.bgClass}
            />
            <MetricChip
              label="Cited"
              value={result.cited}
              colorClass={config.colorClass}
              borderClass={config.borderClass}
              bgClass={config.bgClass}
            />
            {result.mentioned && (
              <div className={clsx(
                'flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold',
                config.borderClass, config.bgClass, config.colorClass,
              )}>
                {result.accuracyScore}% accuracy
              </div>
            )}
            <div className={clsx(
              'flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold',
              result.confidence === 'high'   ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' :
              result.confidence === 'medium' ? 'border-amber-500/20 bg-amber-500/10 text-amber-400' :
                                               'border-slate-500/20 bg-slate-500/10 text-slate-400'
            )}>
              {result.confidence} confidence
            </div>
          </div>

          {/* Competitors */}
          {result.competitorsMentioned.length > 0 && (
            <div>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                Competitors Mentioned
              </p>
              <div className="flex flex-wrap gap-1">
                {result.competitorsMentioned.map(c => (
                  <span
                    key={c}
                    className="rounded-full border border-red-400/15 bg-red-400/5 px-2 py-0.5 text-[10px] text-red-400/80"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Response snippet */}
          <ExpandableSection
            title="AI Response Snippet"
            icon={<Quote size={11} />}
            defaultOpen
          >
            {result.responseSnippet}
          </ExpandableSection>

          {/* Reason */}
          <ExpandableSection title="Why" icon={<Lightbulb size={11} />}>
            {result.reason}
          </ExpandableSection>

          {/* Suggested fix */}
          <ExpandableSection title="Suggested Fix" icon={<Wand2 size={11} />}>
            {result.suggestedFix}
          </ExpandableSection>

          {/* Citation source */}
          {result.cited && result.citationSource && (
            <p className="text-[10px] text-slate-500">
              Source:{' '}
              <span className="font-mono text-slate-400">{result.citationSource}</span>
            </p>
          )}
        </div>
      )}
    </div>
  )
}
