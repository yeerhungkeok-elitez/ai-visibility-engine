import { SCAN_DIMENSIONS, DIMENSION_LABELS } from '@/types/competitorScan'
import type { BrandScanResult, DimensionGap, ScanDimension } from '@/types/competitorScan'

const GAP_ACTIONS: Record<ScanDimension, string> = {
  'overall':              'Focus on schema, FAQ content, and entity clarity for the fastest overall gains.',
  'aeo-readiness':        'Add FAQ sections to every service page with FAQPage schema markup.',
  'geo-readiness':        'Add Organization schema, collect trust signals, and expand external citations.',
  'entity-clarity':       'Add Organization schema with sameAs links; create/strengthen your About page.',
  'technical-seo':        'Fix missing titles, meta descriptions, and H1 tags — quick wins with high impact.',
  'schema-readiness':     'Implement FAQPage, Service, and Organization schema across all key pages.',
  'trust-authority':      'Add certifications, client logos, and case study result metrics to key pages.',
  'content-depth':        'Expand service pages to 700+ words; add supporting articles and pillar content.',
  'conversion-readiness': 'Add clear CTAs above the fold on every service page and the homepage.',
  'faq-coverage':         'Create a dedicated FAQ page with 20+ questions and FAQPage schema.',
  'case-study-coverage':  'Publish 3 detailed case studies with named clients and specific outcome metrics.',
  'blog-insights':        'Publish weekly insights targeting buyer questions in your category.',
  'service-depth':        'Rewrite service pages to 700+ words with use cases, FAQs, and Service schema.',
  'internal-linking':     'Add 8–12 contextual internal links per page to signal content clusters.',
  'cta-strength':         'Rewrite CTAs to action-specific language: "Get Free Audit", "Book a Demo".',
}

export function computeGaps(
  yourSite: BrandScanResult,
  competitors: BrandScanResult[],
): DimensionGap[] {
  if (!competitors.length) return []

  return SCAN_DIMENSIONS.map(dim => {
    const yourScore  = yourSite.scores[dim]
    const compScores = competitors.map(c => c.scores[dim])
    const bestScore  = Math.max(...compScores)
    const avgScore   = Math.round(compScores.reduce((a, b) => a + b, 0) / compScores.length)
    const gap        = yourScore - bestScore

    return {
      dimension:           dim,
      yourScore,
      bestCompetitorScore: bestScore,
      avgCompetitorScore:  avgScore,
      gap,
      winner:              gap >= 0 ? 'you' : 'competitor',
      action:              GAP_ACTIONS[dim],
    } satisfies DimensionGap
  }).sort((a, b) => a.gap - b.gap) // worst gaps first
}

export function getStrengthLevel(score: number): 'strong' | 'moderate' | 'weak' {
  if (score >= 68) return 'strong'
  if (score >= 40) return 'moderate'
  return 'weak'
}

export function getAIRiskLevel(score: number): 'high' | 'medium' | 'low' {
  if (score >= 65) return 'high'
  if (score >= 42) return 'medium'
  return 'low'
}

export const AI_RISK_LABELS = {
  high:   'High AI recommendation likelihood',
  medium: 'Medium AI recommendation likelihood',
  low:    'Low AI recommendation likelihood',
}

// 7-day / 30-day / 90-day action plans from gap data
export interface ActionPlanItem {
  title: string
  dimension: ScanDimension
  effort: 'quick-win' | 'medium' | 'complex'
  gapPoints: number
}

export function buildActionPlan(gaps: DimensionGap[]): {
  week1: ActionPlanItem[]
  month1: ActionPlanItem[]
  month3: ActionPlanItem[]
} {
  const losingGaps = gaps.filter(g => g.winner === 'competitor').sort((a, b) => a.gap - b.gap)

  const EFFORT_MAP: Record<ScanDimension, 'quick-win' | 'medium' | 'complex'> = {
    'overall':              'medium',
    'aeo-readiness':        'quick-win',
    'geo-readiness':        'medium',
    'entity-clarity':       'medium',
    'technical-seo':        'quick-win',
    'schema-readiness':     'quick-win',
    'trust-authority':      'medium',
    'content-depth':        'complex',
    'conversion-readiness': 'quick-win',
    'faq-coverage':         'quick-win',
    'case-study-coverage':  'medium',
    'blog-insights':        'complex',
    'service-depth':        'medium',
    'internal-linking':     'quick-win',
    'cta-strength':         'quick-win',
  }

  const asItem = (g: DimensionGap): ActionPlanItem => ({
    title:      GAP_ACTIONS[g.dimension],
    dimension:  g.dimension,
    effort:     EFFORT_MAP[g.dimension],
    gapPoints:  Math.abs(g.gap),
  })

  const quickWins = losingGaps.filter(g => EFFORT_MAP[g.dimension] === 'quick-win')
  const medium    = losingGaps.filter(g => EFFORT_MAP[g.dimension] === 'medium')
  const complex   = losingGaps.filter(g => EFFORT_MAP[g.dimension] === 'complex')

  return {
    week1:  quickWins.slice(0, 5).map(asItem),
    month1: [...quickWins.slice(5), ...medium.slice(0, 5)].slice(0, 6).map(asItem),
    month3: [...medium.slice(5), ...complex].slice(0, 6).map(asItem),
  }
}
