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

interface ComparisonTableProps {
  brand: CompetitorAnalysis
  competitors: CompetitorAnalysis[]
}

function ScoreCell({
  score,
  isLeader,
  isBrand,
}: {
  score: number
  isLeader: boolean
  isBrand: boolean
}) {
  const textColor =
    isLeader && isBrand  ? 'text-emerald-400' :
    isLeader             ? 'text-red-400' :
    isBrand              ? 'text-slate-200' :
                           'text-slate-500'

  const barColor =
    isLeader && isBrand ? 'bg-emerald-500' :
    isLeader            ? 'bg-red-500' :
    isBrand             ? 'bg-slate-400' :
                          'bg-slate-600/50'

  const cellBg =
    isLeader && isBrand ? 'bg-emerald-500/10' :
    isLeader            ? 'bg-red-500/10' :
                          ''

  return (
    <div className={clsx('flex flex-col items-center gap-1.5 rounded-lg px-3 py-2', cellBg)}>
      <span className={clsx('text-base font-bold tabular-nums', textColor)}>
        {score}
      </span>
      <div className="h-1 w-12 overflow-hidden rounded-full bg-surface-300">
        <div className={clsx('h-full rounded-full', barColor)} style={{ width: `${score}%` }} />
      </div>
    </div>
  )
}

export function ComparisonTable({ brand, competitors }: ComparisonTableProps) {
  const all = [brand, ...competitors]

  return (
    <div className="rounded-xl border border-white/[0.08] bg-surface-50 overflow-hidden">
      <div className="border-b border-white/[0.06] px-5 py-4">
        <h3 className="text-sm font-semibold text-white">Side-by-Side Comparison</h3>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Scores out of 100 · green = you lead · red = competitor leads
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px]">
          <thead>
            <tr className="border-b border-white/[0.05] bg-surface-DEFAULT">
              <th className="w-48 px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                Dimension
              </th>
              {all.map((entity, i) => (
                <th key={entity.name} className="px-4 py-3 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className={clsx(
                      'text-[11px] font-semibold',
                      i === 0 ? 'text-brand-400' : 'text-slate-300'
                    )}>
                      {entity.name}
                    </span>
                    <span className={clsx(
                      'rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide',
                      i === 0 ? 'bg-brand-600/20 text-brand-300' : 'bg-surface-300 text-slate-500'
                    )}>
                      {i === 0 ? 'Your Brand' : `Competitor ${i}`}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {DIMENSIONS.map(dim => {
              const meta   = DIMENSION_META[dim]
              const Icon   = DIM_ICONS[dim]
              const scores = all.map(e => e.scores[dim].score)
              const max    = Math.max(...scores)

              return (
                <tr
                  key={dim}
                  className="border-b border-white/[0.04] transition-colors hover:bg-surface-DEFAULT/50"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <Icon size={14} className="shrink-0 text-slate-500" />
                      <div>
                        <p className="text-xs font-medium text-slate-200">{meta.label}</p>
                        <p className="hidden text-[10px] text-slate-600 sm:block">
                          {meta.description}
                        </p>
                      </div>
                    </div>
                  </td>
                  {all.map((entity, i) => (
                    <td key={entity.name} className="px-4 py-3">
                      <div className="flex justify-center">
                        <ScoreCell
                          score={entity.scores[dim].score}
                          isLeader={entity.scores[dim].score === max}
                          isBrand={i === 0}
                        />
                      </div>
                    </td>
                  ))}
                </tr>
              )
            })}

            {/* Overall score row */}
            <tr className="border-t border-white/[0.08] bg-surface-DEFAULT/80">
              <td className="px-5 py-3">
                <p className="text-xs font-bold text-white">Overall Score</p>
              </td>
              {all.map((entity, i) => {
                const maxOverall = Math.max(...all.map(e => e.overallScore))
                return (
                  <td key={entity.name} className="px-4 py-3">
                    <div className="flex justify-center">
                      <ScoreCell
                        score={entity.overallScore}
                        isLeader={entity.overallScore === maxOverall}
                        isBrand={i === 0}
                      />
                    </div>
                  </td>
                )
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
