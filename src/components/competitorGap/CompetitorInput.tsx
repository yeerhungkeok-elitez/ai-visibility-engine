'use client'

import { useState } from 'react'
import { Search, X, RefreshCw } from 'lucide-react'
import clsx from 'clsx'

interface CompetitorInputProps {
  onAnalyze: (competitors: [string, string, string]) => void
  running: boolean
}

export function CompetitorInput({ onAnalyze, running }: CompetitorInputProps) {
  const [competitors, setCompetitors] = useState<[string, string, string]>(['', '', ''])

  function set(i: 0 | 1 | 2, val: string) {
    const next = [...competitors] as [string, string, string]
    next[i] = val
    setCompetitors(next)
  }

  const filled = competitors.filter(c => c.trim()).length
  const canAnalyze = filled >= 1

  function handleAnalyze() {
    if (canAnalyze) onAnalyze(competitors)
  }

  return (
    <div className="rounded-xl border border-white/[0.08] bg-surface-50 p-5">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600/20">
          <Search size={15} className="text-brand-400" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">Enter Competitors</h2>
          <p className="text-[11px] text-slate-500">
            Add up to 3 competitors to compare across 9 AI visibility dimensions
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        {([0, 1, 2] as const).map(i => (
          <div key={i} className="relative flex-1">
            <input
              type="text"
              value={competitors[i]}
              onChange={e => set(i, e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAnalyze() }}
              placeholder={`Competitor ${i + 1}${i === 0 ? '' : ' (optional)'}`}
              className="w-full rounded-lg border border-white/[0.08] bg-surface-DEFAULT px-4 py-2.5 pr-9 text-sm text-slate-200 placeholder-slate-600 outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all"
            />
            {competitors[i] && (
              <button
                type="button"
                onClick={() => set(i, '')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400 transition-colors"
              >
                <X size={13} />
              </button>
            )}
          </div>
        ))}

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={!canAnalyze || running}
          className={clsx(
            'flex shrink-0 items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-all',
            canAnalyze && !running
              ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/25 hover:bg-brand-500 active:scale-95'
              : 'bg-surface-300 text-slate-500 cursor-not-allowed'
          )}
        >
          {running ? (
            <>
              <RefreshCw size={13} className="animate-spin" />
              Analyzing…
            </>
          ) : (
            <>
              <Search size={13} />
              Analyze
            </>
          )}
        </button>
      </div>

      {filled > 0 && !running && (
        <p className="mt-3 text-[11px] text-slate-500">
          Comparing against{' '}
          <span className="text-slate-300">
            {competitors.filter(c => c.trim()).join(', ')}
          </span>
        </p>
      )}
    </div>
  )
}
