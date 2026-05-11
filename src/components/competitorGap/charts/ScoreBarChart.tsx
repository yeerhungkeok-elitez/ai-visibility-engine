'use client'

import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer,
} from 'recharts'
import { BAR_DIMENSIONS, DIMENSION_SHORT } from '@/types/competitorScan'
import type { BrandScanResult } from '@/types/competitorScan'

const BRAND_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899']

interface Props {
  brands: BrandScanResult[]
}

export function ScoreBarChart({ brands }: Props) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  if (!mounted) return <div className="h-72 animate-pulse rounded-xl bg-surface-100" />

  const data = BAR_DIMENSIONS.map(dim => {
    const row: Record<string, string | number> = { dim: DIMENSION_SHORT[dim] }
    brands.forEach(b => { row[b.name] = b.scores[dim] })
    return row
  })

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 4, right: 16, left: -16, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
        <XAxis
          dataKey="dim"
          tick={{ fill: '#94a3b8', fontSize: 11 }}
          axisLine={{ stroke: '#334155' }}
          tickLine={false}
        />
        <YAxis
          domain={[0, 100]}
          tick={{ fill: '#94a3b8', fontSize: 10 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: '#e2e8f0', fontWeight: 600 }}
          itemStyle={{ color: '#94a3b8' }}
        />
        <Legend
          wrapperStyle={{ fontSize: 11, color: '#94a3b8', paddingTop: 8 }}
        />
        {brands.map((b, i) => (
          <Bar
            key={b.name}
            dataKey={b.name}
            fill={BRAND_COLORS[i] ?? '#64748b'}
            radius={[3, 3, 0, 0]}
            maxBarSize={28}
            name={b.isYourSite ? `${b.name} (You)` : b.name}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}
