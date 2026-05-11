'use client'

import { useState } from 'react'
import clsx from 'clsx'
import {
  Star, MapPin, Newspaper, Handshake, Code2, Check,
  type LucideIcon,
} from 'lucide-react'
import type { AuthorityAction } from '@/types/competitorGap'

const CATEGORY_META: Record<AuthorityAction['category'], { Icon: LucideIcon; label: string }> = {
  review:      { Icon: Star,      label: 'Reviews' },
  directory:   { Icon: MapPin,    label: 'Directory' },
  pr:          { Icon: Newspaper, label: 'PR / Media' },
  partnership: { Icon: Handshake, label: 'Partnerships' },
  schema:      { Icon: Code2,     label: 'Schema' },
}

const effortStyles: Record<AuthorityAction['effort'], string> = {
  'quick-win': 'text-emerald-400 bg-emerald-400/10 border-emerald-400/25',
  medium:      'text-yellow-400 bg-yellow-400/10 border-yellow-400/25',
  complex:     'text-purple-400 bg-purple-400/10 border-purple-400/25',
}

const impactStyles: Record<AuthorityAction['impact'], string> = {
  high:   'text-brand-400 bg-brand-500/10 border-brand-500/25',
  medium: 'text-slate-300 bg-slate-500/10 border-slate-500/25',
  low:    'text-slate-500 bg-slate-500/5 border-slate-500/15',
}

const effortLabel: Record<AuthorityAction['effort'], string> = {
  'quick-win': 'Quick Win',
  medium:      'Med. Effort',
  complex:     'Complex',
}

interface AuthorityActionsProps {
  actions: AuthorityAction[]
}

export function AuthorityActions({ actions }: AuthorityActionsProps) {
  const [done, setDone] = useState<Set<string>>(new Set())

  function toggle(id: string) {
    setDone(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  return (
    <div className="rounded-xl border border-white/[0.08] bg-surface-50 overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-white">Authority-Building Actions</h3>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Off-site actions to increase AI citation probability
          </p>
        </div>
        {done.size > 0 && (
          <span className="text-[11px] font-semibold text-emerald-400">
            {done.size}/{actions.length} completed
          </span>
        )}
      </div>

      <div className="divide-y divide-white/[0.04]">
        {actions.map(action => {
          const isDone = done.has(action.id)
          const { Icon: CatIcon, label: catLabel } = CATEGORY_META[action.category]

          return (
            <div
              key={action.id}
              className={clsx(
                'flex gap-4 p-4 transition-opacity',
                isDone && 'opacity-40'
              )}
            >
              {/* Checkbox */}
              <button
                type="button"
                onClick={() => toggle(action.id)}
                className={clsx(
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-all',
                  isDone
                    ? 'border-emerald-500 bg-emerald-500'
                    : 'border-white/20 hover:border-white/40'
                )}
              >
                {isDone && <Check size={11} className="text-white" />}
              </button>

              {/* Content */}
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <h4 className={clsx(
                    'text-sm font-semibold',
                    isDone ? 'text-slate-500 line-through' : 'text-white'
                  )}>
                    {action.title}
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    <span className={clsx(
                      'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                      impactStyles[action.impact]
                    )}>
                      {action.impact} impact
                    </span>
                    <span className={clsx(
                      'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                      effortStyles[action.effort]
                    )}>
                      {effortLabel[action.effort]}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">{action.description}</p>
              </div>

              {/* Category label */}
              <div className="flex shrink-0 items-start gap-1 pt-0.5 text-[10px] text-slate-600">
                <CatIcon size={11} className="mt-0.5 shrink-0" />
                <span className="hidden sm:block">{catLabel}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
