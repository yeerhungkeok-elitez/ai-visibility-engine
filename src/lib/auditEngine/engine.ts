import type { DetailedAuditResult, CategoryResult } from '@/types'
import type { ExtractedWebsiteData } from './websiteData'
import {
  scoreEntityClarity,
  scoreAeoContentStructure,
  scoreGeoAuthoritySignals,
  scoreTechnicalSeo,
  scoreSchemaReadiness,
  scoreContentDepth,
  scoreTrustAndProof,
  scoreOffSiteVisibility,
  scoreConversionReadiness,
} from './scorers'

function gradeLetter(score: number): string {
  if (score >= 90) return 'A+'
  if (score >= 80) return 'A'
  if (score >= 70) return 'B+'
  if (score >= 60) return 'B'
  if (score >= 50) return 'C'
  if (score >= 40) return 'D'
  return 'F'
}

export function runFullAudit(data: ExtractedWebsiteData): DetailedAuditResult {
  const categories: CategoryResult[] = [
    scoreEntityClarity(data),
    scoreAeoContentStructure(data),
    scoreGeoAuthoritySignals(data),
    scoreTechnicalSeo(data),
    scoreSchemaReadiness(data),
    scoreContentDepth(data),
    scoreTrustAndProof(data),
    scoreOffSiteVisibility(data),
    scoreConversionReadiness(data),
  ]

  const overallScore = Math.round(
    categories.reduce((sum, c) => sum + c.score * c.weight, 0)
  )

  const totalIssues = categories.reduce((n, c) => n + c.issues.length, 0)
  const criticalIssues = categories.reduce(
    (n, c) => n + c.issues.filter((i) => i.impact === 'critical').length,
    0
  )
  const potentialLift = Math.min(
    100 - overallScore,
    categories.reduce((n, c) => n + c.issues.reduce((s, i) => s + (i.impact === 'critical' ? 8 : i.impact === 'high' ? 5 : i.impact === 'medium' ? 3 : 1), 0), 0)
  )

  return {
    domain: data.domain,
    auditedAt: data.crawledAt,
    overallScore,
    grade: gradeLetter(overallScore),
    categories,
    totalIssues,
    criticalIssues,
    potentialLift,
  }
}
