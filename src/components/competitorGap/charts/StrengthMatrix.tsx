'use client'

import clsx from 'clsx'
import { getStrengthLevel } from '@/lib/competitors/gapAnalysis'
import { DIMENSION_SHORT } from '@/types/competitorScan'
import type { BrandScanResult, ScanDimension } from '@/types/competitorScan'

const MATRIX_DIMS: ScanDimension[] = [
  'entity-clarity',
  'faq-coverage',
  'schema-readiness',
  'trust-authority',
  'content-depth',
  'service-depth',
  'cta-strength',
  'blog-insights',
]

const BRAND_HEADER_COLORS = [
  'text-brand-400',
  'text-emerald-400',
  'text-amber-400',
  'text-pink-400',
]

const STRENGTH_STYLES = {
  strong:   'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25',
  moderate: 'bg-amber-500/15 text-amber-400 border border-amber-500/25',
  weak:     'bg-red-500/15 text-red-400 border border-red-500/25',
}

const STRENGTH_LABELS = {
  strong:   'Strong',
  moderate: 'Moderate',
  weak:     'Weak',
}

interface Props {
  brands: BrandScanResult[]
}

export function StrengthMatrix({ brands }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[11px]">
        <thead>
          <tr>
            <th className="pb-3 pr-4 text-xs font-semibold text-slate-500 whitespace-nowrap">
              Dimension
            </th>
            {brands.map((b, i) => (
              <th
                key={b.name}
                className={clsx('pb-3 px-2 text-xs font-semibold whitespace-nowrap', BRAND_HEADER_COLORS[i])}
              >
                {b.name}
                {b.isYourSite && <span className="ml-1 text-[9px] text-slate-500">(You)</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MATRIX_DIMS.map(dim => (
            <tr key={dim} className="border-t border-white/[0.04]">
              <td className="py-2.5 pr-4 text-slate-400 whitespace-nowrap">
                {DIMENSION_SHORT[dim]}
              </td>
              {brands.map(b => {
                const level = getStrengthLevel(b.scores[dim])
                return (
                  <td key={b.name} className="px-2 py-2">
                    <span className={clsx(
                      'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold',
                      STRENGTH_STYLES[level],
                    )}>
                      {STRENGTH_LABELS[level]}
                    </span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
