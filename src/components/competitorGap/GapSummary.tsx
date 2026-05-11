'use client'

import clsx from 'clsx'
import { TrendingDown, TrendingUp, Minus } from 'lucide-react'
import { DIMENSIONS, DIMENSION_META } from '@/types/competitorGap'
import type { CompetitorAnalysis } from '@/types/competitorGap'

interface GapSummaryProps {
  brand: CompetitorAnalysis
  competitors: CompetitorAnalysis[]
}

export function GapSummary({ brand, competitors }: GapSummaryProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {competitors.map(comp => {
        const overallGap = brand.overallScore - comp.overallScore

        const dimGaps = DIMENSIONS.map(d => ({
          dim: d,
          gap: brand.scores[d].score - comp.scores[d].score,
        }))

        const theyLead = dimGaps
          .filter(x => x.gap < -8)
          .sort((a, b) => a.gap - b.gap)
          .slice(0, 3)

        const weLead = dimGaps
          .filter(x => x.gap > 8)
          .sort((a, b) => b.gap - a.gap)
          .slice(0, 3)

        const winning = overallGap >= 0
        const gapLabel = overallGap > 0 ? `+${overallGap}` : `${overallGap}`

        return (
          <div
            key={comp.name}
            className="rounded-xl border border-white/[0.07] bg-surface-50 p-4 space-y-3"
          >
            {/* Header chip */}
            <div className={clsx(
              'flex items-center justify-between rounded-lg border px-3 py-2',
              winning
                ? 'border-emerald-500/20 bg-emerald-500/10'
                : 'border-red-500/20 bg-red-500/10'
            )}>
              <span className="text-sm font-bold text-white">{comp.name}</span>
              <div className="flex items-center gap-1">
                {overallGap > 0 ? (
                  <TrendingUp size={13} className="text-emerald-400" />
                ) : overallGap < 0 ? (
                  <TrendingDown size={13} className="text-red-400" />
                ) : (
                  <Minus size={13} className="text-slate-400" />
                )}
                <span className={clsx(
                  'text-sm font-bold',
                  winning ? 'text-emerald-400' : 'text-red-400'
                )}>
                  {gapLabel}
                </span>
                <span className="text-[10px] text-slate-500">pts overall</span>
              </div>
            </div>

            {/* They lead */}
            {theyLead.length > 0 && (
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-red-400/70">
                  They lead
                </p>
                <div className="space-y-1">
                  {theyLead.map(({ dim, gap }) => (
                    <div key={dim} className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">{DIMENSION_META[dim].label}</span>
                      <span className="font-semibold text-red-400">{gap} pts</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* We lead */}
            {weLead.length > 0 && (
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-emerald-400/70">
                  You lead
                </p>
                <div className="space-y-1">
                  {weLead.map(({ dim, gap }) => (
                    <div key={dim} className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">{DIMENSION_META[dim].label}</span>
                      <span className="font-semibold text-emerald-400">+{gap} pts</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tied */}
            {theyLead.length === 0 && weLead.length === 0 && (
              <p className="text-[11px] text-slate-500 italic">Scores are closely matched across all dimensions.</p>
            )}
          </div>
        )
      })}
    </div>
  )
}
