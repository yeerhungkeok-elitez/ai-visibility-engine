'use client'

import { useState } from 'react'
import { ExternalLink, Copy, Check, ChevronDown, AlertCircle, AlertTriangle, Info, Layers } from 'lucide-react'
import clsx from 'clsx'
import { PAGE_TYPE_LABELS } from '@/lib/audit/pageType'
import type { PagePriority } from '@/lib/audit/pageIssueMapper'
import type { ImpactLevel } from '@/types'

const impactDot: Record<ImpactLevel, string> = {
  critical: 'bg-red-400',
  high:     'bg-orange-400',
  medium:   'bg-yellow-400',
  low:      'bg-sky-400',
}

const impactIcon: Record<ImpactLevel, React.ReactNode> = {
  critical: <AlertCircle size={10} className="text-red-400" />,
  high:     <AlertTriangle size={10} className="text-orange-400" />,
  medium:   <AlertTriangle size={10} className="text-yellow-400" />,
  low:      <Info size={10} className="text-sky-400" />,
}

function CopyBtn({ url }: { url: string }) {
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
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

function PageRow({ page }: { page: PagePriority }) {
  const [open, setOpen] = useState(false)

  const badgeClass =
    page.criticalCount > 0
      ? 'border-red-400/25 bg-red-400/10 text-red-400'
      : page.highCount > 0
      ? 'border-orange-400/25 bg-orange-400/10 text-orange-400'
      : 'border-yellow-400/25 bg-yellow-400/10 text-yellow-400'

  return (
    <div className="rounded-lg border border-white/[0.06] bg-surface-50 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-start gap-3 p-3 text-left hover:bg-white/[0.02] transition-colors"
      >
        {/* Severity dots */}
        <div className="mt-1 flex shrink-0 flex-col gap-0.5">
          {[...Array(Math.min(3, page.criticalCount))].map((_, i) => (
            <span key={`c${i}`} className="h-1.5 w-1.5 rounded-full bg-red-400" />
          ))}
          {[...Array(Math.min(3, page.highCount))].map((_, i) => (
            <span key={`h${i}`} className="h-1.5 w-1.5 rounded-full bg-orange-400" />
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-200 truncate max-w-[260px]">
              {page.pageTitle}
            </span>
            <span className="text-[9px] rounded-full border border-white/[0.07] bg-surface-300 px-1.5 py-0.5 text-slate-400">
              {PAGE_TYPE_LABELS[page.pageType]}
            </span>
            <span className={clsx('rounded-full border px-1.5 py-0.5 text-[10px] font-bold', badgeClass)}>
              {page.issueCount} issue{page.issueCount !== 1 ? 's' : ''}
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[10px] text-slate-500 truncate">{page.url}</p>
        </div>

        <ChevronDown
          size={13}
          className={clsx('mt-0.5 shrink-0 text-slate-600 transition-transform', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div className="border-t border-white/[0.05] px-3 pb-3 pt-2">
          {/* URL actions */}
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] text-slate-400 truncate max-w-[240px]">{page.url}</span>
            <a
              href={page.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-0.5 rounded border border-white/[0.07] bg-surface-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 transition-colors hover:text-slate-200"
            >
              <ExternalLink size={9} />
              View Page
            </a>
            <CopyBtn url={page.url} />
          </div>

          {/* Issue list */}
          <div className="space-y-1.5">
            {page.issues.map(issue => (
              <div key={issue.id} className="flex items-center gap-2">
                <span className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', impactDot[issue.impact])} />
                <span className="text-[11px] text-slate-300 truncate">{issue.title}</span>
                <span className="ml-auto shrink-0 text-[9px] capitalize text-slate-600">
                  {issue.impact}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

interface Props {
  pages: PagePriority[]
}

export function PagePriorityList({ pages }: Props) {
  const [open, setOpen] = useState(true)

  if (!pages.length) return null

  return (
    <div className="rounded-xl border border-white/[0.07] bg-surface-50 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-center justify-between px-5 py-4 hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/15">
            <Layers size={15} className="text-orange-400" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-white">Pages to Fix First</p>
            <p className="text-[11px] text-slate-500">
              {pages.length} page{pages.length !== 1 ? 's' : ''} ranked by issue severity
            </p>
          </div>
        </div>
        <ChevronDown
          size={15}
          className={clsx('text-slate-500 transition-transform', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div className="space-y-2 border-t border-white/[0.05] p-4">
          {pages.slice(0, 8).map(page => (
            <PageRow key={page.url} page={page} />
          ))}
        </div>
      )}
    </div>
  )
}
