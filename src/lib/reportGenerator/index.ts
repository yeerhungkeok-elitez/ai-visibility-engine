import type { CompanyProfile, ScoringIssue } from '@/types'
import type { DetailedAuditResult } from '@/types'
import type { FixGroup } from '@/lib/fixGenerator'
import type { CompetitorGapReport } from '@/types/competitorGap'
import { generateAllFixes } from '@/lib/fixGenerator'
import { runFullAudit } from '@/lib/auditEngine/engine'
import { getMockDataForDomain } from '@/lib/auditEngine/websiteData'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ExecutiveSummary {
  headline: string
  overview: string
  strengths: string[]
  gaps: string[]
  recommendation: string
}

export interface ActionItem {
  week: 1 | 2 | 3 | 4
  title: string
  description: string
  category: 'schema' | 'content' | 'authority' | 'ai' | 'technical'
  effort: 'quick-win' | 'medium' | 'complex'
}

export interface RoadmapPhase {
  phase: 1 | 2 | 3
  label: string
  timeframe: string
  goal: string
  focus: string
  actions: string[]
  kpis: string[]
}

export interface ReportData {
  generatedAt: string
  profile: CompanyProfile
  auditResult: DetailedAuditResult
  executiveSummary: ExecutiveSummary
  topIssues: ScoringIssue[]
  fixGroups: FixGroup[]
  competitorGap?: CompetitorGapReport
  thirtyDayPlan: ActionItem[]
  ninetyDayRoadmap: RoadmapPhase[]
}

// ─── Executive summary ────────────────────────────────────────────────────────

function buildExecutiveSummary(
  profile: CompanyProfile,
  audit: DetailedAuditResult,
  competitorGap?: CompetitorGapReport,
): ExecutiveSummary {
  const sorted = [...audit.categories].sort((a, b) => b.score - a.score)
  const topCats = sorted.slice(0, 2)
  const bottomCats = sorted.slice(-2)

  const scoreDesc =
    audit.overallScore >= 80 ? 'exceptional' :
    audit.overallScore >= 65 ? 'solid' :
    audit.overallScore >= 50 ? 'developing' : 'early-stage'

  const headline = `${profile.companyName}'s AI Recommendation Readiness: ${audit.grade} (${audit.overallScore}/100)`

  const overview =
    `${profile.companyName} has a ${scoreDesc} AI visibility foundation with an overall readiness score of ${audit.overallScore}/100. ` +
    `Across ${audit.categories.length} evaluated dimensions, the analysis identified ${audit.totalIssues} improvement opportunities, ` +
    `including ${audit.criticalIssues} critical issues requiring immediate attention. ` +
    `With the recommended fixes applied, a score improvement of up to ${audit.potentialLift} points is achievable within 90 days.`

  const strengths = topCats.map(c =>
    `${c.name} (${c.score}/100) — ${c.passedChecks[0] ?? 'Solid foundation established'}`
  )

  const gaps = bottomCats.map(c =>
    `${c.name} (${c.score}/100) — ${c.issues[0]?.title ?? 'Requires immediate attention'}`
  )

  const compNote = competitorGap
    ? ` Competitors ${competitorGap.competitors.map(c => c.name).join(' and ')} currently outperform ` +
      `${profile.companyName} in ${competitorGap.opportunities.slice(0, 2).map(o => o.dimension.replace(/-/g, ' ')).join(' and ')}.`
    : ''

  const recommendation =
    `Prioritize schema implementation and FAQ content creation as immediate quick wins, ` +
    `then shift to third-party authority building in month two.${compNote} ` +
    `The 30-day action plan and 90-day roadmap below provide a structured path to closing the gaps.`

  return { headline, overview, strengths, gaps, recommendation }
}

// ─── 30-day plan ──────────────────────────────────────────────────────────────

const THIRTY_DAY_PLAN: ActionItem[] = [
  // Week 1
  {
    week: 1, category: 'schema', effort: 'quick-win',
    title: 'Add FAQPage schema to top 3 service pages',
    description: 'Implement FAQPage JSON-LD on your 3 highest-traffic service pages. This is directly cited by Perplexity and Gemini when users ask for recommendations.',
  },
  {
    week: 1, category: 'content', effort: 'quick-win',
    title: 'Rewrite meta titles and descriptions',
    description: 'Update meta titles to include your primary category keyword and brand name. Write descriptions that answer the most common customer question in the first sentence.',
  },
  {
    week: 1, category: 'authority', effort: 'quick-win',
    title: 'Claim and verify Google Business Profile',
    description: 'Verify your Google Business Profile and complete all fields — category, description, services, photos. This is mandatory for Google AI Mode and Gemini inclusion.',
  },
  {
    week: 1, category: 'authority', effort: 'quick-win',
    title: 'Submit to G2 and Capterra',
    description: 'Create or claim your profile on G2 and Capterra. Email your 10 best customers with a direct review link. 15+ reviews is the threshold for AI citation eligibility.',
  },
  // Week 2
  {
    week: 2, category: 'content', effort: 'medium',
    title: 'Launch a comprehensive FAQ hub',
    description: 'Publish a FAQ page with 20+ questions covering your top customer queries. Add FAQPage schema to every Q&A block — this is the single highest-leverage AI visibility action.',
  },
  {
    week: 2, category: 'content', effort: 'quick-win',
    title: 'Rewrite homepage positioning for AI clarity',
    description: 'Ensure the first 100 words of your homepage clearly state what you do, who you help, and what outcome you deliver. AI systems use this for brand categorization.',
  },
  {
    week: 2, category: 'schema', effort: 'quick-win',
    title: 'Add Organization schema with identity links',
    description: 'Implement Organization schema with sameAs links to LinkedIn, Crunchbase, and your Google Business Profile URL. This anchors your entity across the web.',
  },
  // Week 3
  {
    week: 3, category: 'authority', effort: 'medium',
    title: 'Run customer review outreach campaign',
    description: 'Email your full customer list requesting reviews on G2, Capterra, and Trustpilot. Target 20 new reviews this week — these are cited directly in AI recommendation responses.',
  },
  {
    week: 3, category: 'authority', effort: 'quick-win',
    title: 'Submit to 5 industry directories',
    description: 'List on Clutch, GetApp, Software Advice, Trustpilot, and one niche industry directory. Each listing creates a citation that AI training data incorporates over time.',
  },
  {
    week: 3, category: 'content', effort: 'medium',
    title: 'Publish a competitor comparison page',
    description: 'Create a detailed "[Your Brand] vs [Top Competitor]" page. These pages capture competitor switching intent and are frequently surfaced by AI when users ask "which is better".',
  },
  // Week 4
  {
    week: 4, category: 'ai', effort: 'medium',
    title: 'Reformat top 5 pages for AI extraction',
    description: 'Restructure your key pages with direct Q&A headings, data-backed bullet points, and a short TL;DR summary at the top. AI systems extract and cite content in this format reliably.',
  },
  {
    week: 4, category: 'ai', effort: 'quick-win',
    title: 'Run AI Visibility Test baseline',
    description: 'Test your brand across ChatGPT, Gemini, Perplexity, and Copilot for core queries. Document baseline scores so you can measure improvement at the 90-day mark.',
  },
  {
    week: 4, category: 'content', effort: 'complex',
    title: 'Publish first customer case study',
    description: 'Partner with a willing customer to publish a case study with specific outcome metrics — named client, measurable results, and a clear before/after narrative. These are the most-cited content type in AI responses.',
  },
]

// ─── 90-day roadmap ───────────────────────────────────────────────────────────

const NINETY_DAY_ROADMAP: RoadmapPhase[] = [
  {
    phase: 1,
    label: 'Foundation',
    timeframe: 'Days 1–30',
    goal: 'Establish entity clarity, structured data, and content foundation',
    focus: 'Get the technical infrastructure right so AI systems can reliably identify, categorize, and cite your brand.',
    actions: [
      'Implement Organization, FAQPage, and Service schema across the site',
      'Launch a 20+ question FAQ hub with structured markup on every Q&A block',
      'Rewrite core service pages with AI-extractable content format and clear Q&A headings',
      'Claim Google Business Profile and submit to all major directories',
      'Begin review generation campaign — target G2, Capterra, and Trustpilot',
    ],
    kpis: [
      'FAQPage schema live on 80%+ of key pages',
      'Organization schema with sameAs identity links deployed',
      'Google Business Profile verified and complete',
      '15+ new reviews published across platforms',
    ],
  },
  {
    phase: 2,
    label: 'Authority',
    timeframe: 'Days 31–60',
    goal: 'Build third-party proof, citations, and recommendation presence',
    focus: 'AI platforms cite independent sources. This phase builds the external evidence that gets you included in AI-generated recommendations.',
    actions: [
      'Publish 2 detailed case studies with named clients and quantified ROI data',
      'Pitch 5 industry publications for "best of" roundup article inclusion',
      'Issue 2 press releases via PR Newswire or BusinessWire',
      'Create comparison pages vs top 2 competitors',
      'Continue review generation — target 30+ cumulative reviews',
    ],
    kpis: [
      '2 case studies published with measurable outcome data',
      'Featured in 3+ "best of" roundup articles',
      '2 press releases distributed and syndicated',
      '30+ reviews across G2, Capterra, and Trustpilot',
    ],
  },
  {
    phase: 3,
    label: 'AI Amplification',
    timeframe: 'Days 61–90',
    goal: 'Achieve consistent AI recommendation presence and ongoing monitoring',
    focus: 'Optimize specifically for how AI systems select and recommend brands, and build the measurement infrastructure to sustain your position.',
    actions: [
      'Run AI Visibility Test across all 6 platforms and compare to Day 1 baseline',
      'Create entity clarity pages (About, What We Do, Company Overview) with entity schema',
      'Pursue Gartner or Forrester analyst relations outreach in your category',
      'Establish monthly AI visibility monitoring workflow',
      'Begin co-marketing content with 2 integration partners for third-party mentions',
    ],
    kpis: [
      'Brand mentioned on 4/6 AI platforms for core category queries',
      'AI Visibility Index score ≥ 60 points',
      'Monthly monitoring workflow documented and assigned',
      'Score improvement ≥ 15 points vs Day 1 baseline',
    ],
  },
]

// ─── Main generator ───────────────────────────────────────────────────────────

export function generateReport(
  profile: CompanyProfile,
  competitorGap?: CompetitorGapReport,
): ReportData {
  const domain = profile.website
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]

  const websiteData = getMockDataForDomain(domain)
  const auditResult = runFullAudit(websiteData)

  const allIssues = auditResult.categories.flatMap(c => c.issues)
  const topIssue  =
    allIssues.find(i => i.impact === 'critical') ??
    allIssues.find(i => i.impact === 'high') ??
    allIssues[0]

  const { groups: fixGroups } = generateAllFixes(profile, topIssue)

  const topIssues = allIssues
    .filter(i => i.impact === 'critical' || i.impact === 'high')
    .sort((a, b) => {
      const order = { critical: 0, high: 1, medium: 2, low: 3 }
      return order[a.impact] - order[b.impact]
    })
    .slice(0, 8)

  return {
    generatedAt: new Date().toISOString(),
    profile,
    auditResult,
    executiveSummary: buildExecutiveSummary(profile, auditResult, competitorGap),
    topIssues,
    fixGroups,
    competitorGap,
    thirtyDayPlan: THIRTY_DAY_PLAN,
    ninetyDayRoadmap: NINETY_DAY_ROADMAP,
  }
}
