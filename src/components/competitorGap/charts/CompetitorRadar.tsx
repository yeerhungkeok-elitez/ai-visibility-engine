'use client'

import { useEffect, useState } from 'react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Legend, Tooltip,
} from 'recharts'
import { RADAR_DIMENSIONS, DIMENSION_SHORT } from '@/types/competitorScan'
import type { BrandScanResult } from '@/types/competitorScan'

interface Props {
  yourSite: BrandScanResult
  bestCompetitor: BrandScanResult
}

export function CompetitorRadar({ yourSite, bestCompetitor }: Props) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  if (!mounted) return <div className="h-72 animate-pulse rounded-xl bg-surface-100" />

  const data = RADAR_DIMENSIONS.map(dim => ({
    subject: DIMENSION_SHORT[dim],
    [yourSite.name]:       yourSite.scores[dim],
    [bestCompetitor.name]: bestCompetitor.scores[dim],
  }))

  return (
    <ResponsiveContainer width="100%" height={300}>
      <RadarChart data={data} margin={{ top: 8, right: 24, left: 24, bottom: 8 }}>
        <PolarGrid stroke="#1e293b" />
        <PolarAngleAxis
          dataKey="subject"
          tick={{ fill: '#94a3b8', fontSize: 10 }}
        />
        <PolarRadiusAxis
          angle={90}
          domain={[0, 100]}
          tick={{ fill: '#475569', fontSize: 9 }}
          axisLine={false}
        />
        <Radar
          name={`${yourSite.name} (You)`}
          dataKey={yourSite.name}
          stroke="#4f46e5"
          fill="#4f46e5"
          fillOpacity={0.25}
        />
        <Radar
          name={bestCompetitor.name}
          dataKey={bestCompetitor.name}
          stroke="#10b981"
          fill="#10b981"
          fillOpacity={0.15}
        />
        <Tooltip
          contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
          itemStyle={{ color: '#94a3b8' }}
        />
        <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8', paddingTop: 4 }} />
      </RadarChart>
    </ResponsiveContainer>
  )
}
