'use client'

import clsx from 'clsx'
import {
  CheckCircle2, AlertCircle, AlertTriangle, Info,
  Fingerprint, BookOpen, HelpCircle, Code2,
  Star, BarChart3, Link2, Bot, ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import { getScoreColor } from '@/lib/scoring'
import { DIMENSION_META, DIMENSIONS, type GapDimension } from '@/types/competitorGap'
import type { ReportData } from '@/lib/reportGenerator'
import type { ScoringIssue, ImpactLevel } from '@/types'

// ─── Mini helpers ─────────────────────────────────────────────────────────────

const IMPACT_ICONS: Record<ImpactLevel, React.ReactNode> = {
  critical: <AlertCircle size={11} className="text-red-400" />,
  high:     <AlertTriangle size={11} className="text-orange-400" />,
  medium:   <AlertTriangle size={11} className="text-yellow-400" />,
  low:      <Info size={11} className="text-sky-400" />,
}

const IMPACT_CHIP: Record<ImpactLevel, string> = {
  critical: 'text-red-400 bg-red-400/10 border-red-400/25',
  high:     'text-orange-400 bg-orange-400/10 border-orange-400/25',
  medium:   'text-yellow-400 bg-yellow-400/10 border-yellow-400/25',
  low:      'text-sky-400 bg-sky-400/10 border-sky-400/25',
}

const PRIORITY_CHIP: Record<string, string> = {
  P1: 'text-red-400 bg-red-400/10 border-red-400/25',
  P2: 'text-orange-400 bg-orange-400/10 border-orange-400/25',
  P3: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/25',
  P4: 'text-slate-400 bg-slate-400/10 border-slate-400/20',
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

const WEEK_LABELS: Record<number, string> = {
  1: 'Week 1 — Quick Wins',
  2: 'Week 2 — Content Foundation',
  3: 'Week 3 — Authority Building',
  4: 'Week 4 — AI Optimization',
}

const WEEK_DATES: Record<number, string> = {
  1: 'Days 1–7',
  2: 'Days 8–14',
  3: 'Days 15–21',
  4: 'Days 22–30',
}

const CAT_COLORS: Record<string, string> = {
  schema:    'text-indigo-400 bg-indigo-400/10 border-indigo-400/25',
  content:   'text-blue-400 bg-blue-400/10 border-blue-400/25',
  authority: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/25',
  ai:        'text-amber-400 bg-amber-400/10 border-amber-400/25',
  technical: 'text-slate-400 bg-slate-400/10 border-slate-400/25',
}

const PHASE_COLORS = [
  { border: 'border-blue-500/30', bg: 'bg-blue-500/10', text: 'text-blue-400', bar: 'bg-blue-500' },
  { border: 'border-purple-500/30', bg: 'bg-purple-500/10', text: 'text-purple-400', bar: 'bg-purple-500' },
  { border: 'border-emerald-500/30', bg: 'bg-emerald-500/10', text: 'text-emerald-400', bar: 'bg-emerald-500' },
]

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionHeader({ num, title, subtitle }: { num: string; title: string; subtitle?: string }) {
  return (
    <div className="mb-5 flex items-baseline gap-3 border-b border-white/[0.06] pb-3">
      <span className="shrink-0 text-[10px] font-bold uppercase tracking-widest text-slate-600">{num}</span>
      <div>
        <h2 className="text-base font-bold text-white">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>}
      </div>
    </div>
  )
}

function ScoreRing({ score, grade }: { score: number; grade: string }) {
  const color = getScoreColor(score)
  const r = 44
  const circ = 2 * Math.PI * r
  const offset = circ - (score / 100) * circ

  return (
    <div className="relative flex h-28 w-28 items-center justify-center">
      <svg width="112" height="112" className="-rotate-90">
        <circle cx="56" cy="56" r={r} fill="none" stroke="#1e293b" strokeWidth="8" />
        <circle
          cx="56" cy="56" r={r}
          fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold leading-none" style={{ color }}>{score}</span>
        <span className="text-[10px] text-slate-500">Grade {grade}</span>
      </div>
    </div>
  )
}

function MiniBar({ score }: { score: number }) {
  const color = getScoreColor(score)
  return (
    <div className="flex flex-1 items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-200">
        <div className="h-full rounded-full" style={{ width: `${score}%`, backgroundColor: color }} />
      </div>
      <span className="w-7 shrink-0 text-right text-xs font-bold tabular-nums" style={{ color }}>{score}</span>
    </div>
  )
}

function IssueRow({ issue }: { issue: ScoringIssue }) {
  return (
    <div className="rounded-lg border border-white/[0.05] bg-surface-DEFAULT p-3">
      <div className="mb-1 flex flex-wrap items-center gap-1.5">
        <span className="shrink-0">{IMPACT_ICONS[issue.impact]}</span>
        <span className="text-xs font-semibold text-slate-200">{issue.title}</span>
        <span className={clsx('inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-bold', PRIORITY_CHIP[issue.priority])}>
          {issue.priority}
        </span>
        <span className={clsx('inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-bold', IMPACT_CHIP[issue.impact])}>
          {issue.impact}
        </span>
      </div>
      <p className="mb-1.5 text-[11px] leading-relaxed text-slate-500">{issue.description}</p>
      <div className="rounded border-l-2 border-brand-500/50 bg-brand-500/5 px-2.5 py-1.5 text-[11px] text-slate-300">
        <span className="font-semibold text-brand-400">Fix: </span>{issue.fix}
      </div>
    </div>
  )
}

// ─── Main preview ─────────────────────────────────────────────────────────────

interface ReportPreviewProps {
  report: ReportData
}

export function ReportPreview({ report }: ReportPreviewProps) {
  const { profile, auditResult, executiveSummary, topIssues, fixGroups, competitorGap, thirtyDayPlan, ninetyDayRoadmap } = report
  const date = new Date(report.generatedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

  const quickWins = auditResult.categories
    .flatMap(c => c.issues)
    .filter(i => i.effort === 'quick-win')
    .slice(0, 5)

  let sectionNum = 0
  function nextNum() { sectionNum++; return String(sectionNum).padStart(2, '0') }

  return (
    <div className="space-y-6">

      {/* Cover */}
      <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-br from-[#0d1117] via-[#0f172a] to-[#1e3a5f] p-8">
        <div className="mb-5 inline-flex items-center rounded-full border border-white/[0.12] bg-white/[0.06] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          AI Visibility Report
        </div>
        <h1 className="mb-1 text-3xl font-extrabold tracking-tight text-white">{profile.companyName}</h1>
        <p className="mb-8 text-sm text-slate-400">{date} &nbsp;·&nbsp; {profile.website} &nbsp;·&nbsp; {profile.industry}</p>

        <div className="flex flex-wrap gap-6">
          <div className="flex items-center gap-5 rounded-xl border border-white/[0.10] bg-white/[0.05] px-6 py-4">
            <ScoreRing score={auditResult.overallScore} grade={auditResult.grade} />
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">AI Readiness Score</p>
              <p className="text-sm text-slate-300">{auditResult.totalIssues} issues · {auditResult.criticalIssues} critical</p>
              <p className="text-sm text-slate-300">Up to +{auditResult.potentialLift} pts potential lift</p>
            </div>
          </div>
        </div>
      </div>

      {/* 01 Executive Summary */}
      <div className="rounded-xl border border-white/[0.07] bg-surface-50 p-6">
        <SectionHeader num={nextNum()} title="Executive Summary" />
        <p className="mb-3 text-sm font-semibold text-white">{executiveSummary.headline}</p>
        <p className="mb-4 text-[12px] leading-relaxed text-slate-400">{executiveSummary.overview}</p>

        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-emerald-500/15 bg-emerald-500/5 p-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-emerald-500/70">Strengths</p>
            <ul className="space-y-1">
              {executiveSummary.strengths.map((s, i) => (
                <li key={i} className="flex gap-2 text-[11px] text-slate-300">
                  <CheckCircle2 size={11} className="mt-0.5 shrink-0 text-emerald-500" />
                  {s}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-red-500/15 bg-red-500/5 p-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-red-500/70">Critical Gaps</p>
            <ul className="space-y-1">
              {executiveSummary.gaps.map((g, i) => (
                <li key={i} className="flex gap-2 text-[11px] text-slate-300">
                  <AlertCircle size={11} className="mt-0.5 shrink-0 text-red-400" />
                  {g}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-lg border border-brand-500/15 bg-brand-500/5 px-4 py-3">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-brand-400/70">Strategic Recommendation</p>
          <p className="text-[11px] leading-relaxed text-slate-300">{executiveSummary.recommendation}</p>
        </div>
      </div>

      {/* 02 AI Readiness Score */}
      <div className="rounded-xl border border-white/[0.07] bg-surface-50 p-6">
        <SectionHeader num={nextNum()} title="AI Recommendation Readiness Score" subtitle="Score breakdown across all 9 audit categories" />

        <div className="mb-6 flex flex-wrap items-center gap-6">
          <ScoreRing score={auditResult.overallScore} grade={auditResult.grade} />
          <div className="text-sm text-slate-400 space-y-1">
            <p><span className="text-white font-semibold">{auditResult.totalIssues}</span> total issues identified</p>
            <p><span className="text-red-400 font-semibold">{auditResult.criticalIssues}</span> critical · requires immediate action</p>
            <p><span className="text-emerald-400 font-semibold">+{auditResult.potentialLift} pts</span> estimated improvement potential</p>
          </div>
        </div>

        <div className="space-y-2">
          {auditResult.categories
            .sort((a, b) => b.score - a.score)
            .map(cat => (
              <div key={cat.id} className="flex items-center gap-3">
                <span className="w-44 shrink-0 text-[11px] text-slate-400">{cat.name}</span>
                <MiniBar score={cat.score} />
                <span className="w-16 shrink-0 text-right text-[10px] text-slate-600">
                  {cat.issues.length > 0 ? `${cat.issues.length} issue${cat.issues.length !== 1 ? 's' : ''}` : 'Passing'}
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* 03 Top Issues */}
      <div className="rounded-xl border border-white/[0.07] bg-surface-50 p-6">
        <SectionHeader num={nextNum()} title="Top Issues" subtitle="Critical and high-impact issues requiring action" />
        <div className="space-y-2">
          {topIssues.map(issue => <IssueRow key={issue.id} issue={issue} />)}
        </div>
      </div>

      {/* 04 Priority Fixes */}
      <div className="rounded-xl border border-white/[0.07] bg-surface-50 p-6">
        <SectionHeader num={nextNum()} title="Priority Fixes" subtitle="Quick-win fixes you can implement this week" />
        {quickWins.length > 0 ? (
          <div className="space-y-2">
            {quickWins.map((issue, i) => (
              <div key={issue.id} className="flex gap-3 rounded-lg border border-emerald-500/10 bg-emerald-500/5 p-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[10px] font-bold text-emerald-400">
                  {i + 1}
                </span>
                <div>
                  <p className="text-xs font-semibold text-slate-200">{issue.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{issue.fix}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[12px] text-slate-500 italic">No quick-win fixes identified — all issues require medium or complex effort.</p>
        )}
      </div>

      {/* 05 Fix Assets */}
      <div className="rounded-xl border border-white/[0.07] bg-surface-50 p-6">
        <SectionHeader
          num={nextNum()}
          title="Auto-Generated Fix Assets"
          subtitle={`${fixGroups.reduce((n, g) => n + g.fixes.length, 0)} ready-to-use assets across ${fixGroups.length} categories — open Fix Generator to copy`}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {fixGroups.map(group => (
            <div key={group.id} className="rounded-lg border border-white/[0.06] bg-surface-DEFAULT p-3">
              <p className="mb-0.5 text-xs font-semibold text-slate-300">{group.label}</p>
              <p className="mb-2 text-2xl font-bold text-brand-400">{group.fixes.length}</p>
              <ul className="space-y-0.5">
                {group.fixes.slice(0, 3).map(f => (
                  <li key={f.id} className="truncate text-[10px] text-slate-600">· {f.label}</li>
                ))}
                {group.fixes.length > 3 && (
                  <li className="text-[10px] text-slate-600">+ {group.fixes.length - 3} more</li>
                )}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* 06 Competitor Gap */}
      {competitorGap && (
        <div className="rounded-xl border border-white/[0.07] bg-surface-50 p-6">
          <SectionHeader num={nextNum()} title="Competitor Gap Analysis" subtitle={`Your brand vs ${competitorGap.competitors.map(c => c.name).join(', ')}`} />

          {/* Mini comparison table */}
          <div className="mb-5 overflow-x-auto rounded-lg border border-white/[0.06]">
            <table className="w-full min-w-[480px] text-[11px]">
              <thead>
                <tr className="border-b border-white/[0.06] bg-surface-DEFAULT">
                  <th className="px-4 py-2.5 text-left text-[10px] font-bold uppercase tracking-widest text-slate-500">Dimension</th>
                  <th className="px-4 py-2.5 text-center text-[10px] font-bold uppercase tracking-widest text-brand-400">{profile.companyName}</th>
                  {competitorGap.competitors.map(c => (
                    <th key={c.name} className="px-4 py-2.5 text-center text-[10px] font-bold uppercase tracking-widest text-slate-500">{c.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DIMENSIONS.map(dim => {
                  const Icon = DIM_ICONS[dim]
                  const brandScore = competitorGap.brand.scores[dim].score
                  return (
                    <tr key={dim} className="border-b border-white/[0.04] hover:bg-surface-DEFAULT/40 transition-colors">
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-1.5">
                          <Icon size={11} className="shrink-0 text-slate-500" />
                          <span className="text-slate-400">{DIMENSION_META[dim].label}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2 text-center font-bold" style={{ color: getScoreColor(brandScore) }}>{brandScore}</td>
                      {competitorGap.competitors.map(comp => {
                        const s = comp.scores[dim].score
                        const ahead = s > brandScore
                        return (
                          <td key={comp.name} className={clsx('px-4 py-2 text-center', ahead ? 'font-bold text-red-400' : 'text-slate-500')}>
                            {s}{ahead ? ' ↑' : ''}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Top opportunities */}
          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Top Gaps to Close</p>
            {competitorGap.opportunities.slice(0, 4).map(opp => (
              <div key={opp.id} className="flex items-start gap-3 rounded-lg border border-white/[0.05] bg-surface-DEFAULT p-3">
                <div className="mt-0.5">
                  {(() => { const Icon = DIM_ICONS[opp.dimension]; return <Icon size={13} className="text-slate-500" /> })()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-200">{opp.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{opp.description}</p>
                </div>
                <span className="shrink-0 rounded-full border border-red-400/20 bg-red-400/5 px-2 py-0.5 text-[10px] font-bold text-red-400">
                  {opp.maxGapPoints} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 30-Day Plan */}
      <div className="rounded-xl border border-white/[0.07] bg-surface-50 p-6">
        <SectionHeader num={nextNum()} title="30-Day Action Plan" subtitle="Week-by-week implementation roadmap" />
        <div className="space-y-4">
          {([1, 2, 3, 4] as const).map(week => {
            const items = thirtyDayPlan.filter(a => a.week === week)
            return (
              <div key={week} className="rounded-lg border border-white/[0.06] overflow-hidden">
                <div className="flex items-center justify-between bg-surface-DEFAULT px-4 py-2.5">
                  <span className="text-xs font-semibold text-slate-300">{WEEK_LABELS[week]}</span>
                  <span className="text-[10px] text-slate-600">{WEEK_DATES[week]}</span>
                </div>
                <div className="divide-y divide-white/[0.04]">
                  {items.map(item => (
                    <div key={item.title} className="flex gap-3 p-3">
                      <div className="mt-0.5 h-4 w-4 shrink-0 rounded border border-white/[0.15]" />
                      <div className="min-w-0">
                        <div className="mb-0.5 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-200">{item.title}</span>
                          <span className={clsx('inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-bold', CAT_COLORS[item.category])}>
                            {item.category}
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-slate-500">{item.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 90-Day Roadmap */}
      <div className="rounded-xl border border-white/[0.07] bg-surface-50 p-6">
        <SectionHeader num={nextNum()} title="90-Day GEO Roadmap" subtitle="Three-phase strategy to achieve consistent AI recommendation presence" />
        <div className="space-y-4">
          {ninetyDayRoadmap.map((phase, i) => {
            const colors = PHASE_COLORS[i]
            return (
              <div key={phase.phase} className={clsx('rounded-xl border overflow-hidden', colors.border)}>
                <div className={clsx('px-5 py-4', colors.bg)}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className={clsx('text-[10px] font-bold uppercase tracking-widest mb-1', colors.text)}>
                        Phase {phase.phase}
                      </p>
                      <p className="text-base font-bold text-white">{phase.label}</p>
                      <p className="text-[11px] text-slate-400">{phase.timeframe}</p>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-400 max-w-xs text-right">{phase.goal}</p>
                  </div>
                </div>
                <div className="grid gap-4 p-5 sm:grid-cols-2">
                  <div>
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">Actions</p>
                    <ul className="space-y-1.5">
                      {phase.actions.map((a, j) => (
                        <li key={j} className="flex gap-2 text-[11px] text-slate-400">
                          <span className="mt-0.5 shrink-0 text-slate-600">→</span>
                          {a}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">KPIs</p>
                    <ul className="space-y-1.5">
                      {phase.kpis.map((k, j) => (
                        <li key={j} className="flex gap-2 text-[11px] text-slate-400">
                          <CheckCircle2 size={11} className="mt-0.5 shrink-0 text-emerald-500" />
                          {k}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center">
        <p className="text-[11px] text-slate-600">AI Visibility Report · {profile.companyName} · Generated {date}</p>
      </div>

    </div>
  )
}
