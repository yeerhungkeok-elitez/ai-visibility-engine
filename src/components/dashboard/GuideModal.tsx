'use client'

import { useEffect, useRef, useState } from 'react'
import {
  X, AlertCircle, BookOpen, MapPin, ListOrdered,
  Wand2, Copy, Check, TrendingUp, Zap, Clock, Wrench,
} from 'lucide-react'
import clsx from 'clsx'
import { getGuideContent } from '@/lib/guideContent'
import type { PriorityFix } from '@/types'

interface GuideModalProps {
  fix: PriorityFix | null
  onClose: () => void
}

const effortBadge: Record<string, { label: string; icon: React.ReactNode; cls: string }> = {
  'quick-win': { label: 'Quick Win', icon: <Zap size={11} />, cls: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-400' },
  'medium':    { label: 'Medium Effort', icon: <Clock size={11} />, cls: 'border-amber-400/25 bg-amber-400/10 text-amber-400' },
  'complex':   { label: 'Complex', icon: <Wrench size={11} />, cls: 'border-purple-400/25 bg-purple-400/10 text-purple-400' },
}

const impactBadge: Record<string, string> = {
  high:   'border-red-400/25 bg-red-400/10 text-red-400',
  medium: 'border-amber-400/25 bg-amber-400/10 text-amber-400',
  low:    'border-sky-400/25 bg-sky-400/10 text-sky-400',
}

function SectionLabel({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="mb-2 flex items-center gap-1.5">
      <span className="text-slate-500">{icon}</span>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">{label}</p>
    </div>
  )
}

function CopyBlock({ content }: { content: string }) {
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    navigator.clipboard.writeText(content).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    })
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-surface-DEFAULT">
      <div className="flex items-center justify-between border-b border-white/[0.05] px-4 py-2.5">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Ready to copy
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className={clsx(
            'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-all',
            copied
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
              : 'border-white/[0.08] bg-surface-300 text-slate-300 hover:text-white'
          )}
        >
          {copied ? <Check size={11} /> : <Copy size={11} />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <pre className="max-h-64 overflow-y-auto p-4 font-mono text-[11px] leading-relaxed text-emerald-300/90 whitespace-pre-wrap break-words">
        {content}
      </pre>
    </div>
  )
}

export function GuideModal({ fix, onClose }: GuideModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const isOpen = !!fix
  const guide = fix ? getGuideContent(fix) : null
  const effort = fix ? effortBadge[fix.effort] : null

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  return (
    <>
      {/* Backdrop */}
      <div
        className={clsx(
          'fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px] transition-opacity duration-300',
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
        onClick={onClose}
        aria-hidden
      />

      {/* Drawer */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Fix Guide"
        className={clsx(
          'fixed right-0 top-0 z-50 flex h-full w-full max-w-[680px] flex-col border-l border-white/[0.08] bg-[#13151f] shadow-2xl transition-transform duration-300 ease-out',
          isOpen ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.07] bg-surface-50/80 p-5 backdrop-blur-sm">
          <div className="flex items-start gap-3 min-w-0">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600/25">
              <BookOpen size={15} className="text-brand-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-semibold text-white">Fix Guide</h2>
                {effort && (
                  <span className={clsx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold', effort.cls)}>
                    {effort.icon}
                    {effort.label}
                  </span>
                )}
                {fix && (
                  <span className={clsx('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold', impactBadge[fix.impact])}>
                    {fix.impact} impact
                  </span>
                )}
              </div>
              {fix && (
                <p className="mt-0.5 text-xs font-medium text-slate-300 leading-snug">
                  {fix.title}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] text-slate-400 transition-colors hover:bg-surface-200 hover:text-slate-200"
            aria-label="Close guide"
          >
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!guide ? (
            <p className="text-sm text-slate-400">No guide available for this fix.</p>
          ) : (
            <>
              {/* What is wrong */}
              <div>
                <SectionLabel icon={<AlertCircle size={12} />} label="What is wrong" />
                <div className="rounded-lg border border-red-500/15 bg-red-500/5 p-3.5">
                  <p className="text-xs leading-relaxed text-slate-300">{guide.whatIsWrong}</p>
                </div>
              </div>

              {/* Why it matters */}
              <div>
                <SectionLabel icon={<BookOpen size={12} />} label="Why this affects AEO / GEO / AI visibility" />
                <div className="rounded-lg border border-amber-500/15 bg-amber-500/5 p-3.5">
                  <p className="text-xs leading-relaxed text-slate-300">{guide.whyItMatters}</p>
                </div>
              </div>

              {/* Affected pages */}
              <div>
                <SectionLabel icon={<MapPin size={12} />} label="Pages affected" />
                <p className="rounded-lg border border-white/[0.06] bg-surface-100 px-3.5 py-2.5 font-mono text-[11px] text-slate-300">
                  {guide.affectedPages}
                </p>
              </div>

              {/* Step-by-step fix */}
              <div>
                <SectionLabel icon={<ListOrdered size={12} />} label="Step-by-step fix" />
                <div className="space-y-2">
                  {guide.steps.map((step, i) => {
                    const isIndented = step.startsWith('  ')
                    return (
                      <div
                        key={i}
                        className={clsx(
                          'flex gap-3 rounded-lg px-3.5 py-2.5',
                          isIndented
                            ? 'ml-6 border border-white/[0.04] bg-surface-100/50'
                            : 'border border-white/[0.06] bg-surface-100'
                        )}
                      >
                        {!isIndented && (
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-600/20 text-[10px] font-bold text-brand-400">
                            {i + 1}
                          </span>
                        )}
                        <p className={clsx('text-xs leading-relaxed', isIndented ? 'text-slate-500 font-mono' : 'text-slate-300')}>
                          {isIndented ? step.trim() : step}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Auto-fix suggestion */}
              <div>
                <SectionLabel icon={<Wand2 size={12} />} label="Auto-fix suggestion" />
                <div className="rounded-lg border border-brand-500/15 bg-brand-500/5 p-3.5">
                  <p className="text-xs leading-relaxed text-slate-300">{guide.autoFixNote}</p>
                </div>
              </div>

              {/* Copyable code */}
              {guide.copyableContent && (
                <div>
                  <SectionLabel icon={<Copy size={12} />} label="Ready-to-copy template" />
                  <CopyBlock content={guide.copyableContent} />
                </div>
              )}

              {/* Expected impact */}
              <div>
                <SectionLabel icon={<TrendingUp size={12} />} label="Expected impact" />
                <div className="rounded-lg border border-emerald-500/15 bg-emerald-500/5 p-3.5">
                  <p className="text-xs leading-relaxed text-slate-300">{guide.expectedImpact}</p>
                  {fix && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500">Estimated score lift:</span>
                      <span className="text-sm font-bold text-emerald-400">+{fix.estimatedLift} pts</span>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-white/[0.06] bg-surface-50/60 px-5 py-3">
          <p className="text-center text-[10px] text-slate-500">
            Use the{' '}
            <span className="text-brand-400">Website Audit → Generate Fix</span>
            {' '}panel to auto-generate code and copy for any issue.
          </p>
        </div>
      </div>
    </>
  )
}
