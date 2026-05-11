'use client'

import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, Cell, ResponsiveContainer,
} from 'recharts'
import { DIMENSION_SHORT } from '@/types/competitorScan'
import type { DimensionGap } from '@/types/competitorScan'

interface Props {
  gaps: DimensionGap[]
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  const v = payload[0].value as number
  return (
    <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
      <p style={{ color: '#e2e8f0', fontWeight: 600, marginBottom: 4 }}>{label}</p>
      <p style={{ color: v >= 0 ? '#10b981' : '#ef4444', fontWeight: 700 }}>
        {v >= 0 ? `+${v}` : v} points
      </p>
      <p style={{ color: '#94a3b8', fontSize: 10, marginTop: 2 }}>
        {v >= 0 ? 'You lead' : 'Competitor leads'}
      </p>
    </div>
  )
}

export function GapBarChart({ gaps }: Props) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  if (!mounted) return <div className="h-72 animate-pulse rounded-xl bg-surface-100" />

  // Show non-zero gaps, sorted worst first
  const data = gaps
    .filter(g => g.gap !== 0)
    .map(g => ({ dim: DIMENSION_SHORT[g.dimension], gap: g.gap }))

  return (
    <ResponsiveContainer width="100%" height={Math.max(240, data.length * 28)}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 40, left: 80, bottom: 4 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
        <XAxis
          type="number"
          domain={['auto', 'auto']}
          tick={{ fill: '#94a3b8', fontSize: 10 }}
          axisLine={{ stroke: '#334155' }}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="dim"
          tick={{ fill: '#94a3b8', fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          width={78}
        />
        <Tooltip content={<CustomTooltip />} />
        <ReferenceLine x={0} stroke="#475569" strokeWidth={1} />
        <Bar dataKey="gap" radius={[0, 3, 3, 0]} maxBarSize={18}>
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.gap >= 0 ? '#10b981' : '#ef4444'} fillOpacity={0.8} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
