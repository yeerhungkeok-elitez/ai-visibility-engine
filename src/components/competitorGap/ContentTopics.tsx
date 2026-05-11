'use client'

import clsx from 'clsx'
import {
  FileText, HelpCircle, BarChart3, GitCompare, BookOpen, FileBarChart2,
  Fingerprint, Star, Link2, Bot, ShieldCheck, Code2,
  type LucideIcon,
} from 'lucide-react'
import { DIMENSION_META, type GapDimension } from '@/types/competitorGap'
import type { ContentTopic } from '@/types/competitorGap'

const FORMAT_META: Record<ContentTopic['format'], {
  label: string
  Icon: LucideIcon
  colorClass: string
  bgClass: string
  borderClass: string
}> = {
  blog:        { label: 'Blog Post',   Icon: FileText,      colorClass: 'text-blue-400',   bgClass: 'bg-blue-500/10',   borderClass: 'border-blue-500/25' },
  faq:         { label: 'FAQ Page',    Icon: HelpCircle,    colorClass: 'text-emerald-400', bgClass: 'bg-emerald-500/10', borderClass: 'border-emerald-500/25' },
  'case-study':{ label: 'Case Study',  Icon: BarChart3,     colorClass: 'text-amber-400',  bgClass: 'bg-amber-500/10',  borderClass: 'border-amber-500/25' },
  comparison:  { label: 'Comparison',  Icon: GitCompare,    colorClass: 'text-purple-400', bgClass: 'bg-purple-500/10', borderClass: 'border-purple-500/25' },
  guide:       { label: 'Guide',       Icon: BookOpen,      colorClass: 'text-cyan-400',   bgClass: 'bg-cyan-500/10',   borderClass: 'border-cyan-500/25' },
  whitepaper:  { label: 'Whitepaper',  Icon: FileBarChart2, colorClass: 'text-rose-400',   bgClass: 'bg-rose-500/10',   borderClass: 'border-rose-500/25' },
}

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

interface ContentTopicsProps {
  topics: ContentTopic[]
  brandName: string
}

export function ContentTopics({ topics, brandName }: ContentTopicsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {topics.map(topic => {
        const fmt  = FORMAT_META[topic.format]
        const meta = DIMENSION_META[topic.dimension]
        const DimIcon = DIM_ICONS[topic.dimension]
        const title = topic.title.replace('[brand]', brandName)

        return (
          <div
            key={topic.id}
            className="flex flex-col rounded-xl border border-white/[0.07] bg-surface-50 p-4"
          >
            {/* Format badge */}
            <div className={clsx(
              'mb-3 self-start flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold',
              fmt.colorClass, fmt.bgClass, fmt.borderClass
            )}>
              <fmt.Icon size={10} />
              {fmt.label}
            </div>

            {/* Title */}
            <h4 className="mb-2 flex-1 text-sm font-semibold leading-snug text-white">
              {title}
            </h4>

            {/* Rationale */}
            <p className="mb-3 text-[11px] leading-relaxed text-slate-500">
              {topic.rationale}
            </p>

            {/* Dimension tag */}
            <div className="flex items-center gap-1.5 text-[10px] text-slate-600">
              <DimIcon size={10} />
              Closes gap in: <span className="text-slate-500">{meta.label}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
