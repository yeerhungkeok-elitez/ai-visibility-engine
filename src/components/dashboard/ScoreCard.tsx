'use client'

import { ScoreRing } from '@/components/ui/ScoreRing'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Card } from '@/components/ui/Card'
import { getGradeLetter, getScoreLabel, getScoreColor } from '@/lib/scoring'
import type { AuditResult } from '@/types'
import { TrendingUp } from 'lucide-react'

interface ScoreCardProps {
  result: AuditResult
}

const subScoreLabels = [
  { key: 'aeo',       label: 'AEO Score',       desc: 'Answer Engine Opt.' },
  { key: 'geo',       label: 'GEO Score',        desc: 'Generative Engine Opt.' },
  { key: 'schema',    label: 'Schema Markup',    desc: 'Structured Data' },
  { key: 'content',   label: 'Content Quality',  desc: 'Depth & Relevance' },
  { key: 'technical', label: 'Technical Health', desc: 'Speed & Crawlability' },
] as const

export function ScoreCard({ result }: ScoreCardProps) {
  const { overallScore, breakdown } = result
  const grade = getGradeLetter(overallScore)
  const label = getScoreLabel(overallScore)
  const color = getScoreColor(overallScore)

  return (
    <Card glow className="animate-fade-up">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white">AI Readiness Score</h2>
          <p className="text-xs text-slate-500">Overall recommendation visibility</p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-brand-500/20 bg-brand-600/10 px-3 py-1 text-xs font-medium text-brand-400">
          <TrendingUp size={11} />
          Live Score
        </div>
      </div>

      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        {/* Ring */}
        <div className="relative flex shrink-0 items-center justify-center">
          <ScoreRing score={overallScore} size={140} strokeWidth={11} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-white leading-none">{overallScore}</span>
            <span className="text-xs text-slate-400 mt-0.5">/100</span>
            <span
              className="mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide"
              style={{ backgroundColor: `${color}20`, color }}
            >
              {label}
            </span>
          </div>
        </div>

        {/* Sub scores */}
        <div className="flex-1 w-full space-y-3">
          {subScoreLabels.map(({ key, label }) => (
            <ProgressBar
              key={key}
              value={breakdown[key]}
              label={label}
              showValue
            />
          ))}
        </div>

        {/* Grade badge */}
        <div className="flex shrink-0 flex-col items-center gap-1 sm:self-center">
          <div
            className="flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-black"
            style={{ backgroundColor: `${color}15`, color }}
          >
            {grade}
          </div>
          <span className="text-[10px] text-slate-500">Grade</span>
        </div>
      </div>
    </Card>
  )
}
