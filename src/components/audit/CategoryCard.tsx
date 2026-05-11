'use client'

import { useState } from 'react'
import {
  Fingerprint, FileQuestion, Globe2, Cpu, Code2,
  BookOpen, ShieldCheck, MapPin, Target,
  ChevronDown, CheckCircle2, AlertTriangle, AlertCircle, Info,
  Wand2, ExternalLink, Copy, Check,
  type LucideIcon,
} from 'lucide-react'
import clsx from 'clsx'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { getScoreColor } from '@/lib/scoring'
import { getAffectedUrl, getAutoFixAvailability, autoFixLabel, autoFixColor } from '@/lib/auditEngine/issueContext'
import { PAGE_TYPE_LABELS } from '@/lib/audit/pageType'
import type { CategoryResult, ScoringIssue, ImpactLevel } from '@/types'

interface CategoryCardProps {
  category: CategoryResult
  defaultOpen?: boolean
  onGenerateFix?: (issue: ScoringIssue) => void
  website?: string
}

const META: Record<string, {
  Icon: LucideIcon
  iconColor: string
  iconBg: string
}> = {
  'entity-clarity':        { Icon: Fingerprint,   iconColor: 'text-violet-400', iconBg: 'bg-violet-500/15' },
  'aeo-content-structure': { Icon: FileQuestion,   iconColor: 'text-blue-400',   iconBg: 'bg-blue-500/15' },
  'geo-authority-signals': { Icon: Globe2,          iconColor: 'text-cyan-400',   iconBg: 'bg-cyan-500/15' },
  'technical-seo':         { Icon: Cpu,             iconColor: 'text-emerald-400',iconBg: 'bg-emerald-500/15' },
  'schema-readiness':      { Icon: Code2,           iconColor: 'text-pink-400',   iconBg: 'bg-pink-500/15' },
  'content-depth':         { Icon: BookOpen,        iconColor: 'text-amber-400',  iconBg: 'bg-amber-500/15' },
  'trust-and-proof':       { Icon: ShieldCheck,     iconColor: 'text-green-400',  iconBg: 'bg-green-500/15' },
  'off-site-visibility':   { Icon: MapPin,          iconColor: 'text-orange-400', iconBg: 'bg-orange-500/15' },
  'conversion-readiness':  { Icon: Target,          iconColor: 'text-brand-400',  iconBg: 'bg-brand-500/15' },
}

const priorityColors: Record<string, string> = {
  P1: 'text-red-400 bg-red-400/10 border-red-400/25',
  P2: 'text-orange-400 bg-orange-400/10 border-orange-400/25',
  P3: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/25',
  P4: 'text-slate-400 bg-slate-400/10 border-slate-400/20',
}

const impactIcons: Record<ImpactLevel, React.ReactNode> = {
  critical: <AlertCircle size={11} className="text-red-400" />,
  high:     <AlertTriangle size={11} className="text-orange-400" />,
  medium:   <AlertTriangle size={11} className="text-yellow-400" />,
  low:      <Info size={11} className="text-sky-400" />,
}

const impactColors: Record<ImpactLevel, string> = {
  critical: 'text-red-400 bg-red-400/10 border-red-400/25',
  high:     'text-orange-400 bg-orange-400/10 border-orange-400/25',
  medium:   'text-yellow-400 bg-yellow-400/10 border-yellow-400/25',
  low:      'text-sky-400 bg-sky-400/10 border-sky-400/25',
}

const effortColors: Record<string, string> = {
  'quick-win': 'text-emerald-400 bg-emerald-400/10 border-emerald-400/25',
  'medium':    'text-yellow-400 bg-yellow-400/10 border-yellow-400/25',
  'complex':   'text-purple-400 bg-purple-400/10 border-purple-400/25',
}

const effortLabel: Record<string, string> = {
  'quick-win': 'Quick Win',
  'medium':    'Med. Effort',
  'complex':   'Complex',
}

function CopyButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={e => {
        e.stopPropagation()
        navigator.clipboard.writeText(url).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        })
      }}
      className="flex items-center gap-0.5 rounded border border-white/[0.07] bg-surface-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 transition-colors hover:text-slate-200"
    >
      {copied ? <Check size={9} className="text-emerald-400" /> : <Copy size={9} />}
      {copied ? 'Copied' : 'Copy URL'}
    </button>
  )
}

function IssueItem({
  issue,
  onGenerateFix,
  website,
}: {
  issue: ScoringIssue
  onGenerateFix?: (issue: ScoringIssue) => void
  website?: string
}) {
  const [expanded, setExpanded] = useState(false)
  // Prefer real scanned URL from enrichment; fall back to generic URL from issueContext
  const affectedUrl = issue.affectedUrl ?? (website ? getAffectedUrl(issue.id, website) : null)
  const autoFix = getAutoFixAvailability(issue.id)
  const pageTypeLabel = issue.pageType ? PAGE_TYPE_LABELS[issue.pageType] : null

  return (
    <div className="rounded-lg border border-white/[0.05] bg-surface-DEFAULT">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-start gap-3 p-3 text-left"
      >
        <div className="mt-0.5 shrink-0">{impactIcons[issue.impact]}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold text-slate-200">{issue.title}</span>
            <span className={clsx('inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-bold', priorityColors[issue.priority])}>
              {issue.priority}
            </span>
          </div>
          {!expanded && (
            <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{issue.description}</p>
          )}
        </div>
        <ChevronDown
          size={14}
          className={clsx('mt-0.5 shrink-0 text-slate-500 transition-transform', expanded && 'rotate-180')}
        />
      </button>

      {expanded && (
        <div className="border-t border-white/[0.05] px-4 pb-4 pt-3">
          <p className="mb-3 text-xs leading-relaxed text-slate-400">{issue.description}</p>

          {/* Exact page to change + auto-fix availability */}
          <div className="mb-3 space-y-2">
            {affectedUrl && (
              <div className="rounded-lg border border-white/[0.07] bg-surface-100 px-3 py-2">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Exact page to change
                  {pageTypeLabel && (
                    <span className="ml-1.5 rounded-full border border-white/[0.07] bg-surface-300 px-1.5 py-0.5 text-[9px] font-medium normal-case tracking-normal text-slate-400">
                      {pageTypeLabel}
                    </span>
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <MapPin size={10} className="shrink-0 text-slate-500" />
                  <span className="font-mono text-[10px] text-slate-300 truncate max-w-[200px]">{affectedUrl}</span>
                  <a
                    href={affectedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={e => e.stopPropagation()}
                    className="flex items-center gap-0.5 rounded border border-white/[0.07] bg-surface-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 transition-colors hover:text-slate-200"
                  >
                    <ExternalLink size={9} />
                    View Page
                  </a>
                  <CopyButton url={affectedUrl} />
                </div>
              </div>
            )}
            <div>
              <span className={clsx('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold', autoFixColor(autoFix))}>
                {autoFix === 'yes' ? '⚡ ' : autoFix === 'partial' ? '◑ ' : '○ '}
                {autoFixLabel(autoFix)}
              </span>
            </div>
          </div>

          <div className="mb-3 rounded-lg border border-amber-500/15 bg-amber-500/5 p-3">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-amber-400/70">Why it matters</p>
            <p className="text-xs leading-relaxed text-slate-300">{issue.whyItMatters}</p>
          </div>

          <div className="mb-3 rounded-lg border border-brand-500/15 bg-brand-500/5 p-3">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-brand-400/70">Recommended fix</p>
            <p className="text-xs leading-relaxed text-slate-300">{issue.fix}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <span className={clsx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold', impactColors[issue.impact])}>
                {impactIcons[issue.impact]}
                {issue.impact} impact
              </span>
              <span className={clsx('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold', effortColors[issue.effort])}>
                {effortLabel[issue.effort]}
              </span>
              <span className={clsx('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold', priorityColors[issue.priority])}>
                {issue.priority}
              </span>
            </div>

            {onGenerateFix && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onGenerateFix(issue)
                }}
                className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-md shadow-brand-600/20 transition-all hover:bg-brand-500 active:scale-95"
              >
                <Wand2 size={11} />
                Generate Fix
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function CategoryCard({ category, defaultOpen = false, onGenerateFix, website }: CategoryCardProps) {
  const [open, setOpen] = useState(defaultOpen)
  const meta = META[category.id] ?? { Icon: Target, iconColor: 'text-slate-400', iconBg: 'bg-slate-500/15' }
  const { Icon, iconColor, iconBg } = meta
  const scoreColor = getScoreColor(category.score)

  const criticalCount = category.issues.filter((i) => i.impact === 'critical').length
  const highCount     = category.issues.filter((i) => i.impact === 'high').length

  return (
    <div className={clsx(
      'rounded-xl border transition-colors',
      open ? 'border-white/[0.10] bg-surface-50' : 'border-white/[0.06] bg-surface-50 hover:border-white/[0.09]'
    )}>
      {/* Card header — always visible */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start gap-3 p-4 text-left"
      >
        <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', iconBg)}>
          <Icon size={16} className={iconColor} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-0.5 flex items-center gap-2">
            <span className="text-sm font-semibold text-white">{category.name}</span>
            {category.issues.length > 0 && (
              <span className={clsx(
                'inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-bold',
                criticalCount > 0 ? 'border-red-400/25 bg-red-400/10 text-red-400' :
                highCount > 0     ? 'border-orange-400/25 bg-orange-400/10 text-orange-400' :
                                    'border-yellow-400/25 bg-yellow-400/10 text-yellow-400'
              )}>
                {category.issues.length} issue{category.issues.length !== 1 ? 's' : ''}
              </span>
            )}
            {category.issues.length === 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                <CheckCircle2 size={10} /> Passing
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <ProgressBar value={category.score} showValue={false} className="flex-1" />
            <span className="w-8 shrink-0 text-right text-sm font-bold" style={{ color: scoreColor }}>
              {category.score}
            </span>
          </div>
        </div>

        <ChevronDown
          size={15}
          className={clsx('mt-1 shrink-0 text-slate-500 transition-transform', open && 'rotate-180')}
        />
      </button>

      {/* Expanded body */}
      {open && (
        <div className="border-t border-white/[0.06] px-4 pb-4 pt-4">
          <p className="mb-4 text-xs leading-relaxed text-slate-400">{category.description}</p>

          {/* Passed checks */}
          {category.passedChecks.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-emerald-500/70">
                Passing ({category.passedChecks.length})
              </p>
              <div className="space-y-1">
                {category.passedChecks.map((check) => (
                  <div key={check} className="flex items-center gap-2 text-xs text-slate-400">
                    <CheckCircle2 size={11} className="shrink-0 text-emerald-500" />
                    {check}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Issues */}
          {category.issues.length > 0 && (
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-red-400/70">
                Issues ({category.issues.length})
              </p>
              <div className="space-y-2">
                {category.issues.map((issue) => (
                  <IssueItem key={issue.id} issue={issue} onGenerateFix={onGenerateFix} website={website} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
