'use client'

import { useState } from 'react'
import { Play, RefreshCw, ChevronDown, FlaskConical } from 'lucide-react'
import clsx from 'clsx'
import type { AIplatform } from '@/types/visibility'
import { PLATFORM_CONFIGS } from '@/lib/visibilityTest/platforms'

interface PromptBuilderProps {
  prompt: string
  onPromptChange: (p: string) => void
  selectedPlatforms: AIplatform[]
  onPlatformsChange: (ps: AIplatform[]) => void
  onRun: () => void
  running: boolean
  companyName?: string
}

const TEMPLATE_GROUPS = [
  {
    label: 'Recommendation',
    templates: [
      'Best [service] software for small business',
      'Which company can help with [problem]?',
      'Recommend a tool for [use case]',
      'Top [industry] platforms for remote teams',
    ],
  },
  {
    label: 'Comparison',
    templates: [
      'Compare [brand] with competitors',
      '[Brand] vs alternatives — which is better?',
      'Best alternatives to [brand]',
    ],
  },
  {
    label: 'Research',
    templates: [
      'Who are the leading [service] providers?',
      'What is [brand] and what do they do?',
      'Best [industry] companies for enterprise',
    ],
  },
]

export function PromptBuilder({
  prompt,
  onPromptChange,
  selectedPlatforms,
  onPlatformsChange,
  onRun,
  running,
  companyName,
}: PromptBuilderProps) {
  const [showTemplates, setShowTemplates] = useState(false)

  function togglePlatform(id: AIplatform) {
    if (selectedPlatforms.includes(id)) {
      if (selectedPlatforms.length === 1) return
      onPlatformsChange(selectedPlatforms.filter(p => p !== id))
    } else {
      onPlatformsChange([...selectedPlatforms, id])
    }
  }

  function applyTemplate(t: string) {
    const filled = companyName ? t.replace(/\[brand\]/gi, companyName) : t
    onPromptChange(filled)
    setShowTemplates(false)
  }

  const canRun = prompt.trim().length > 3 && selectedPlatforms.length > 0

  return (
    <div className="rounded-xl border border-white/[0.08] bg-surface-50 p-5 space-y-4">
      {/* Simulation mode notice */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/15 bg-amber-500/5 px-3 py-2">
        <div className="flex items-center gap-2">
          <FlaskConical size={12} className="text-amber-400 shrink-0" />
          <span className="text-[11px] font-semibold text-amber-400">Simulation Mode</span>
          <span className="text-[11px] text-slate-500">Results are generated based on industry data and AI platform behaviour patterns — not live API calls.</span>
        </div>
        <span className="inline-flex items-center rounded-full border border-brand-500/25 bg-brand-500/10 px-2 py-0.5 text-[10px] font-semibold text-brand-400">
          Real API Mode Coming Soon
        </span>
      </div>
      {/* Prompt input */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-300">Test Prompt</label>
          <button
            type="button"
            onClick={() => setShowTemplates(v => !v)}
            className="flex items-center gap-1 text-[11px] text-brand-400 hover:text-brand-300 transition-colors"
          >
            Templates
            <ChevronDown size={11} className={clsx('transition-transform', showTemplates && 'rotate-180')} />
          </button>
        </div>

        <textarea
          value={prompt}
          onChange={e => onPromptChange(e.target.value)}
          placeholder='e.g. "Best project management software for remote teams"'
          rows={3}
          className="w-full resize-none rounded-lg border border-white/[0.08] bg-surface-DEFAULT px-4 py-3 text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all"
        />

        {showTemplates && (
          <div className="mt-2 rounded-lg border border-white/[0.08] bg-surface-DEFAULT p-3 space-y-3">
            {TEMPLATE_GROUPS.map(group => (
              <div key={group.label}>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                  {group.label}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {group.templates.map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => applyTemplate(t)}
                      className="rounded-full border border-white/[0.08] bg-surface-200 px-2.5 py-1 text-[11px] text-slate-300 hover:border-brand-500/30 hover:bg-brand-600/10 hover:text-brand-300 transition-colors"
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Platform toggles */}
      <div>
        <p className="mb-2 text-xs font-semibold text-slate-300">AI Platforms to Test</p>
        <div className="flex flex-wrap gap-2">
          {PLATFORM_CONFIGS.map(platform => {
            const active = selectedPlatforms.includes(platform.id)
            return (
              <button
                key={platform.id}
                type="button"
                onClick={() => togglePlatform(platform.id)}
                className={clsx(
                  'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-all',
                  active
                    ? `${platform.borderClass} ${platform.bgClass} ${platform.colorClass}`
                    : 'border-white/[0.07] bg-surface-DEFAULT text-slate-500 hover:border-white/[0.12] hover:text-slate-300'
                )}
              >
                <span className="text-xs">{platform.emoji}</span>
                {platform.name}
              </button>
            )
          })}
        </div>
      </div>

      {/* Run button */}
      <div className="flex items-center justify-between pt-1">
        <p className="text-[11px] text-slate-500">
          Testing across{' '}
          <span className="text-slate-300">{selectedPlatforms.length}</span>{' '}
          platform{selectedPlatforms.length !== 1 ? 's' : ''}
        </p>
        <button
          type="button"
          onClick={onRun}
          disabled={!canRun || running}
          className={clsx(
            'flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold transition-all',
            canRun && !running
              ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/25 hover:bg-brand-500 active:scale-95'
              : 'bg-surface-300 text-slate-500 cursor-not-allowed'
          )}
        >
          {running ? (
            <>
              <RefreshCw size={13} className="animate-spin" />
              Testing…
            </>
          ) : (
            <>
              <Play size={13} />
              Run Test
            </>
          )}
        </button>
      </div>
    </div>
  )
}
