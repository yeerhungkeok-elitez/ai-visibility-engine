'use client'

import { ScoreRing } from '@/components/ui/ScoreRing'
import { getScoreColor, getScoreLabel, getGradeLetter } from '@/lib/scoring'
import type { DetailedAuditResult } from '@/types'
import {
  Fingerprint, FileQuestion, Globe2, Cpu, Code2,
  BookOpen, ShieldCheck, MapPin, Target,
  AlertCircle, TrendingUp, Zap,
  type LucideIcon,
} from 'lucide-react'

interface AuditOverviewProps {
  result: DetailedAuditResult
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'entity-clarity':        Fingerprint,
  'aeo-content-structure': FileQuestion,
  'geo-authority-signals': Globe2,
  'technical-seo':         Cpu,
  'schema-readiness':      Code2,
  'content-depth':         BookOpen,
  'trust-and-proof':       ShieldCheck,
  'off-site-visibility':   MapPin,
  'conversion-readiness':  Target,
}

const CATEGORY_COLORS: Record<string, string> = {
  'entity-clarity':        'text-violet-400',
  'aeo-content-structure': 'text-blue-400',
  'geo-authority-signals': 'text-cyan-400',
  'technical-seo':         'text-emerald-400',
  'schema-readiness':      'text-pink-400',
  'content-depth':         'text-amber-400',
  'trust-and-proof':       'text-green-400',
  'off-site-visibility':   'text-orange-400',
  'conversion-readiness':  'text-brand-400',
}

function miniBarColor(score: number) {
  if (score >= 70) return 'bg-emerald-500'
  if (score >= 45) return 'bg-amber-500'
  return 'bg-red-500'
}

export function AuditOverview({ result }: AuditOverviewProps) {
  const color = getScoreColor(result.overallScore)
  const label = getScoreLabel(result.overallScore)

  return (
    <div className="rounded-xl border border-white/[0.06] bg-surface-50 p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Overall AI Visibility Score</h2>
          <p className="text-xs text-slate-500">
            Audited {new Date(result.auditedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            {' · '}{result.domain}
          </p>
        </div>
        <span
          className="rounded-full px-3 py-1 text-xs font-bold"
          style={{ backgroundColor: `${color}18`, color }}
        >
          {label}
        </span>
      </div>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        {/* Score ring */}
        <div className="flex shrink-0 flex-col items-center gap-3">
          <div className="relative">
            <ScoreRing score={result.overallScore} size={160} strokeWidth={13} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-black text-white leading-none">{result.overallScore}</span>
              <span className="text-xs text-slate-400">/100</span>
            </div>
          </div>
          <div
            className="flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-black"
            style={{ backgroundColor: `${color}18`, color }}
          >
            {result.grade}
          </div>
        </div>

        {/* 9-category mini grid */}
        <div className="flex-1">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-slate-500">Score by Category</p>
          <div className="grid grid-cols-3 gap-2">
            {result.categories.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id] ?? Target
              const iconColor = CATEGORY_COLORS[cat.id] ?? 'text-slate-400'
              const scoreColor = getScoreColor(cat.score)
              return (
                <div key={cat.id} className="rounded-lg border border-white/[0.05] bg-surface-200 p-2.5">
                  <div className="mb-1.5 flex items-center gap-1.5">
                    <Icon size={12} className={iconColor} />
                    <span className="truncate text-[10px] font-medium text-slate-400">{cat.name}</span>
                  </div>
                  <div className="mb-1.5 text-lg font-black leading-none" style={{ color: scoreColor }}>
                    {cat.score}
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-surface-DEFAULT">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${miniBarColor(cat.score)}`}
                      style={{ width: `${cat.score}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Stats strip */}
      <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-5">
        <StatTile
          icon={<AlertCircle size={14} className="text-red-400" />}
          label="Issues Found"
          value={result.totalIssues.toString()}
          sub={`${result.criticalIssues} critical`}
          color="text-red-400"
        />
        <StatTile
          icon={<TrendingUp size={14} className="text-emerald-400" />}
          label="Potential Lift"
          value={`+${result.potentialLift}`}
          sub="score points"
          color="text-emerald-400"
        />
        <StatTile
          icon={<Zap size={14} className="text-brand-400" />}
          label="Quick Wins"
          value={result.categories
            .flatMap((c) => c.issues)
            .filter((i) => i.effort === 'quick-win')
            .length.toString()}
          sub="low-effort fixes"
          color="text-brand-400"
        />
      </div>
    </div>
  )
}

function StatTile({
  icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ReactNode
  label: string
  value: string
  sub: string
  color: string
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-white/[0.05] bg-surface-200 p-3">
      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
        {icon}
        {label}
      </div>
      <span className={`text-2xl font-black leading-none ${color}`}>{value}</span>
      <span className="text-[10px] text-slate-500">{sub}</span>
    </div>
  )
}
