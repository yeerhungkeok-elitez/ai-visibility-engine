import type { AuditResult, ScoreBreakdown, Severity } from '@/types'

export function computeOverallScore(breakdown: ScoreBreakdown): number {
  const weights = { aeo: 0.3, geo: 0.3, schema: 0.15, content: 0.15, technical: 0.1 }
  return Math.round(
    breakdown.aeo * weights.aeo +
    breakdown.geo * weights.geo +
    breakdown.schema * weights.schema +
    breakdown.content * weights.content +
    breakdown.technical * weights.technical
  )
}

export function getGradeLetter(score: number): string {
  if (score >= 90) return 'A+'
  if (score >= 80) return 'A'
  if (score >= 70) return 'B+'
  if (score >= 60) return 'B'
  if (score >= 50) return 'C'
  if (score >= 40) return 'D'
  return 'F'
}

export function getScoreColor(score: number): string {
  if (score >= 70) return '#10b981'
  if (score >= 45) return '#f59e0b'
  return '#ef4444'
}

export function getScoreLabel(score: number): string {
  if (score >= 70) return 'Good'
  if (score >= 45) return 'Needs Work'
  return 'Critical'
}

export function getSeverityColor(severity: Severity): string {
  switch (severity) {
    case 'critical': return 'text-red-400 bg-red-400/10 border-red-400/20'
    case 'high':     return 'text-orange-400 bg-orange-400/10 border-orange-400/20'
    case 'medium':   return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20'
    case 'low':      return 'text-blue-400 bg-blue-400/10 border-blue-400/20'
  }
}

export function getEffortColor(effort: string): string {
  switch (effort) {
    case 'quick-win': return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20'
    case 'medium':    return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20'
    case 'complex':   return 'text-purple-400 bg-purple-400/10 border-purple-400/20'
    default:          return 'text-slate-400 bg-slate-400/10 border-slate-400/20'
  }
}

export function getImpactColor(impact: string): string {
  switch (impact) {
    case 'high':   return 'text-brand-400 bg-brand-400/10 border-brand-400/20'
    case 'medium': return 'text-sky-400 bg-sky-400/10 border-sky-400/20'
    case 'low':    return 'text-slate-400 bg-slate-400/10 border-slate-400/20'
    default:       return 'text-slate-400 bg-slate-400/10 border-slate-400/20'
  }
}
