'use client'

import clsx from 'clsx'
import { Eye, ThumbsUp, Link2, Target, ArrowRight, FlaskConical } from 'lucide-react'
import Link from 'next/link'
import type { VisibilityTestRun } from '@/types/visibility'
import { PLATFORM_CONFIGS } from '@/lib/visibilityTest/platforms'

interface TestSummaryProps {
  run: VisibilityTestRun
}

function StatBox({
  label,
  value,
  max,
  icon,
  colorClass,
}: {
  label: string
  value: number | string
  max?: number
  icon: React.ReactNode
  colorClass: string
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-white/[0.06] bg-surface-DEFAULT p-4">
      <div className={clsx('flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest', colorClass)}>
        {icon}
        {label}
      </div>
      <p className="text-2xl font-bold text-white">
        {value}
        {max !== undefined && <span className="text-sm font-normal text-slate-500"> / {max}</span>}
      </p>
    </div>
  )
}

export function TestSummary({ run }: TestSummaryProps) {
  const total = run.selectedPlatforms.length
  const scoreColor =
    run.overallScore >= 70 ? '#34d399' :
    run.overallScore >= 40 ? '#fbbf24' : '#f87171'
  const grade =
    run.overallScore >= 80 ? 'A' :
    run.overallScore >= 65 ? 'B' :
    run.overallScore >= 50 ? 'C' :
    run.overallScore >= 35 ? 'D' : 'F'

  return (
    <div className="rounded-xl border border-white/[0.08] bg-surface-50 p-5 space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* Index score */}
        <div className="flex shrink-0 flex-col items-center justify-center rounded-xl border border-white/[0.06] bg-surface-DEFAULT px-8 py-5">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            AI Visibility Index
          </p>
          <p className="text-5xl font-bold leading-none" style={{ color: scoreColor }}>
            {run.overallScore}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Grade:{' '}
            <span className="font-bold text-slate-200">{grade}</span>
          </p>
        </div>

        {/* Stat grid */}
        <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox
            label="Mentioned"
            value={run.mentionCount}
            max={total}
            icon={<Eye size={10} />}
            colorClass="text-blue-400"
          />
          <StatBox
            label="Recommended"
            value={run.recommendedCount}
            max={total}
            icon={<ThumbsUp size={10} />}
            colorClass="text-emerald-400"
          />
          <StatBox
            label="Cited"
            value={run.citedCount}
            max={total}
            icon={<Link2 size={10} />}
            colorClass="text-indigo-400"
          />
          <StatBox
            label="Avg Accuracy"
            value={`${run.averageAccuracy}%`}
            icon={<Target size={10} />}
            colorClass="text-amber-400"
          />
        </div>
      </div>

      {/* Per-platform badges */}
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Results:
        </p>
        {run.selectedPlatforms.map(pid => {
          const config = PLATFORM_CONFIGS.find(p => p.id === pid)
          const result = run.results[pid]
          if (!config || !result) return null
          return (
            <div
              key={pid}
              className={clsx(
                'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold',
                result.mentioned
                  ? `${config.borderClass} ${config.bgClass} ${config.colorClass}`
                  : 'border-white/[0.06] bg-surface-200 text-slate-500'
              )}
            >
              <span>{config.emoji}</span>
              {config.name}
              <span className="font-bold">{result.platformScore}</span>
            </div>
          )
        })}
      </div>

      {/* Prompt */}
      <div className="rounded-lg border border-white/[0.05] bg-surface-DEFAULT px-3 py-2">
        <p className="text-[10px] text-slate-500">Tested prompt</p>
        <p className="mt-0.5 text-xs text-slate-300">"{run.prompt}"</p>
      </div>

      {/* Actions + disclaimer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <FlaskConical size={11} className="text-amber-400" />
          Simulated results based on industry data. Real API mode coming soon.
        </div>
        <Link
          href="/audit"
          className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-[12px] font-semibold text-white shadow-md shadow-brand-600/20 transition-all hover:bg-brand-500 active:scale-95"
        >
          Generate Visibility Improvement Plan
          <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  )
}
