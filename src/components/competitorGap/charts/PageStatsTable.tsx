'use client'

import clsx from 'clsx'
import type { BrandScanResult } from '@/types/competitorScan'

const BRAND_ACCENT = [
  'text-brand-400',
  'text-emerald-400',
  'text-amber-400',
  'text-pink-400',
]

function StatCell({ value, best, isYou }: { value: number; best: number; isYou: boolean }) {
  const isWinner = value === best && best > 0
  return (
    <td className={clsx(
      'px-3 py-2.5 text-center text-sm font-semibold',
      isWinner ? 'text-emerald-400' : isYou ? 'text-brand-300' : 'text-slate-300',
    )}>
      {value}
      {isWinner && <span className="ml-1 text-[9px] text-emerald-500">▲</span>}
    </td>
  )
}

interface Props {
  brands: BrandScanResult[]
}

const COLUMNS: { key: keyof BrandScanResult['stats']; label: string }[] = [
  { key: 'pagesSucceeded',        label: 'Pages Scanned' },
  { key: 'avgWordCount',          label: 'Avg Words/Page' },
  { key: 'pagesWithFAQ',          label: 'FAQ Pages' },
  { key: 'pagesWithSchema',       label: 'Schema Pages' },
  { key: 'pagesWithCTA',          label: 'CTA Pages' },
  { key: 'pagesWithTrustSignals', label: 'Trust Signal Pages' },
  { key: 'avgInternalLinks',      label: 'Avg Internal Links' },
]

export function PageStatsTable({ brands }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-white/[0.06]">
            <th className="pb-2.5 pr-4 text-xs font-semibold text-slate-500">Metric</th>
            {brands.map((b, i) => (
              <th
                key={b.name}
                className={clsx('pb-2.5 px-3 text-center text-xs font-semibold', BRAND_ACCENT[i])}
              >
                {b.name}
                {b.isYourSite && <div className="text-[9px] text-slate-500 font-normal">(You)</div>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {COLUMNS.map(({ key, label }) => {
            const vals = brands.map(b => b.stats[key] as number)
            const best = Math.max(...vals)
            return (
              <tr key={key} className="border-b border-white/[0.04]">
                <td className="py-2.5 pr-4 text-xs text-slate-400 whitespace-nowrap">{label}</td>
                {brands.map((b, i) => (
                  <StatCell
                    key={b.name}
                    value={b.stats[key] as number}
                    best={best}
                    isYou={b.isYourSite}
                  />
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
