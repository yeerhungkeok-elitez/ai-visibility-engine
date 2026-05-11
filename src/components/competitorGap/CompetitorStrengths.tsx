'use client'

import clsx from 'clsx'
import {
  Fingerprint, BookOpen, HelpCircle, Code2,
  Star, BarChart3, Link2, Bot, ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import { DIMENSIONS, DIMENSION_META, type GapDimension } from '@/types/competitorGap'
import type { CompetitorAnalysis } from '@/types/competitorGap'

const DIM_ICONS: Record<GapDimension, LucideIcon> = {
  'entity-clarity':       Fingerprint,
  'content-depth':        BookOpen,
  'faq-coverage':         HelpCircle,
  schema:                 Code2,
  reviews:                Star,
  'case-studies':         BarChart3,
  'third-party-mentions': Link2,
  'ai-visibility':        Bot,
  'trust-signals':        ShieldCheck,
}

interface CompetitorStrengthsProps {
  brand: CompetitorAnalysis
  competitors: CompetitorAnalysis[]
}

export function CompetitorStrengths({ brand, competitors }: CompetitorStrengthsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {competitors.map(comp => {
        const dimData = DIMENSIONS.map(d => ({
          dim: d,
          compScore: comp.scores[d].score,
          brandScore: brand.scores[d].score,
          gap: comp.scores[d].score - brand.scores[d].score,
          notes: comp.scores[d].notes,
        }))

        const strengths = dimData
          .filter(x => x.gap > 5)
          .sort((a, b) => b.gap - a.gap)
          .slice(0, 4)

        const brandEdges = dimData
          .filter(x => x.gap < -8)
          .sort((a, b) => a.gap - b.gap)
          .slice(0, 3)

        return (
          <div
            key={comp.name}
            className="rounded-xl border border-white/[0.07] bg-surface-50 p-4 space-y-4"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white">{comp.name}</h4>
              <div className="text-right">
                <span className="text-base font-bold text-slate-200">{comp.overallScore}</span>
                <span className="text-[10px] text-slate-500"> /100</span>
              </div>
            </div>

            {/* Their strengths vs brand */}
            {strengths.length > 0 && (
              <div>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-red-400/70">
                  Strengths vs you
                </p>
                <div className="space-y-2">
                  {strengths.map(({ dim, gap, notes }) => {
                    const Icon = DIM_ICONS[dim]
                    return (
                      <div
                        key={dim}
                        className="rounded-lg border border-red-500/10 bg-red-500/5 p-2.5"
                      >
                        <div className="mb-1 flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <Icon size={11} className="shrink-0 text-slate-500" />
                            <span className="text-[11px] font-semibold text-slate-200">
                              {DIMENSION_META[dim].label}
                            </span>
                          </div>
                          <span className="text-[10px] font-bold text-red-400">
                            +{gap} pts ahead
                          </span>
                        </div>
                        <p className="text-[10px] leading-relaxed text-slate-500">{notes}</p>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Where brand leads */}
            {brandEdges.length > 0 && (
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-emerald-400/70">
                  You have the edge
                </p>
                <div className="space-y-1.5">
                  {brandEdges.map(({ dim, gap }) => {
                    const Icon = DIM_ICONS[dim]
                    return (
                      <div key={dim} className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <Icon size={11} className="shrink-0 text-slate-500" />
                          {DIMENSION_META[dim].label}
                        </div>
                        <span className="text-[10px] font-bold text-emerald-400">
                          +{Math.abs(gap)} pts ahead
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {strengths.length === 0 && (
              <p className="text-[11px] text-slate-500 italic">
                You are ahead of {comp.name} across most dimensions.
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}
