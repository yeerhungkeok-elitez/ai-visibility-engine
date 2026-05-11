'use client'

import clsx from 'clsx'
import {
  Fingerprint, BookOpen, HelpCircle, Code2,
  Star, BarChart3, Link2, Bot, ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import { DIMENSION_META, type GapDimension } from '@/types/competitorGap'
import type { GapOpportunity } from '@/types/competitorGap'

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

const priorityStyles = {
  high:   'text-red-400 bg-red-400/10 border-red-400/25',
  medium: 'text-amber-400 bg-amber-400/10 border-amber-400/25',
  low:    'text-slate-400 bg-slate-400/10 border-slate-400/20',
}

const effortStyles = {
  'quick-win': 'text-emerald-400 bg-emerald-400/10 border-emerald-400/25',
  medium:      'text-yellow-400 bg-yellow-400/10 border-yellow-400/25',
  complex:     'text-purple-400 bg-purple-400/10 border-purple-400/25',
}

const effortLabel: Record<string, string> = {
  'quick-win': 'Quick Win',
  medium:      'Med. Effort',
  complex:     'Complex',
}

interface OpportunitiesProps {
  opportunities: GapOpportunity[]
}

export function Opportunities({ opportunities }: OpportunitiesProps) {
  if (opportunities.length === 0) {
    return (
      <p className="text-sm text-slate-500 italic">
        No significant gaps found — you are ahead of all competitors across all dimensions.
      </p>
    )
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {opportunities.map(opp => {
        const meta = DIMENSION_META[opp.dimension]
        const Icon = DIM_ICONS[opp.dimension]
        return (
          <div
            key={opp.id}
            className="rounded-xl border border-white/[0.07] bg-surface-50 p-4"
          >
            <div className="mb-3 flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-200">
                <Icon size={14} className="text-slate-400" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-start gap-2">
                  <h4 className="text-sm font-semibold text-white leading-snug">{opp.title}</h4>
                </div>
                <p className="text-[10px] text-slate-500">{meta.label}</p>
              </div>
              <span className={clsx(
                'shrink-0 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize',
                priorityStyles[opp.priority]
              )}>
                {opp.priority}
              </span>
            </div>

            <p className="mb-3 text-xs leading-relaxed text-slate-400">{opp.description}</p>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className={clsx(
                'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                effortStyles[opp.effort]
              )}>
                {effortLabel[opp.effort]}
              </span>
              <span className="inline-flex items-center rounded-full border border-red-400/20 bg-red-400/5 px-2 py-0.5 text-[10px] font-semibold text-red-400">
                {opp.maxGapPoints} pt gap to close
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
