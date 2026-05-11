'use client'

import clsx from 'clsx'
import { getAIRiskLevel, AI_RISK_LABELS } from '@/lib/competitors/gapAnalysis'
import type { BrandScanResult } from '@/types/competitorScan'

const RISK_COLORS = {
  high:   'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  medium: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  low:    'border-red-500/25 bg-red-500/8 text-red-400',
}

const RISK_BAR = {
  high:   'bg-emerald-500',
  medium: 'bg-amber-500',
  low:    'bg-red-500',
}

const WHY_TEXT: Record<'high' | 'medium' | 'low', string> = {
  high:   'Strong schema, FAQ content, trust signals, and entity clarity — all factors AI tools look for.',
  medium: 'Some signals present but missing key coverage in FAQ content, schema, or trust indicators.',
  low:    'Weak entity signals, limited FAQ content, or insufficient schema and trust signals.',
}

interface Props {
  brands: BrandScanResult[]
}

export function AIRiskRank({ brands }: Props) {
  const ranked = [...brands].sort((a, b) => b.scores.overall - a.scores.overall)

  return (
    <div className="space-y-3">
      {ranked.map((b, i) => {
        const level    = getAIRiskLevel(b.scores.overall)
        const barWidth = Math.round((b.scores.overall / 100) * 100)
        return (
          <div
            key={b.name}
            className={clsx(
              'rounded-xl border p-4',
              b.isYourSite ? 'border-brand-500/30 bg-brand-500/5' : 'border-white/[0.06] bg-surface-50',
            )}
          >
            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-300 text-xs font-bold text-slate-400">
                {i + 1}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className={clsx('text-sm font-semibold', b.isYourSite ? 'text-brand-300' : 'text-white')}>
                    {b.name}
                    {b.isYourSite && <span className="ml-1.5 text-[10px] text-brand-400">(Your Website)</span>}
                  </span>
                  <span className={clsx(
                    'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                    RISK_COLORS[level],
                  )}>
                    {AI_RISK_LABELS[level]}
                  </span>
                  <span className="ml-auto font-mono text-sm font-bold text-slate-300">
                    {b.scores.overall}/100
                  </span>
                </div>
                <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-300">
                  <div
                    className={clsx('h-1.5 rounded-full transition-all', RISK_BAR[level])}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500">{WHY_TEXT[level]}</p>
                {b.scores['faq-coverage'] < 30 && (
                  <p className="mt-1 text-[10px] text-amber-400/80">⚠ Low FAQ coverage — a major factor in AI recommendation frequency</p>
                )}
                {b.scores['schema-readiness'] < 30 && (
                  <p className="mt-1 text-[10px] text-amber-400/80">⚠ Weak schema markup — limits AI ability to extract structured signals</p>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
