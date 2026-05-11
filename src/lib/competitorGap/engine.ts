import type { CompanyProfile, Industry } from '@/types'
import {
  DIMENSIONS,
  type GapDimension,
  type DimensionScore,
  type CompetitorAnalysis,
  type GapOpportunity,
  type ContentTopic,
  type AuthorityAction,
  type CompetitorGapReport,
} from '@/types/competitorGap'

// ─── Hashing ──────────────────────────────────────────────────────────────────

function hashStr(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h
}

function seeded(seed: number, min: number, max: number): number {
  const r = ((seed * 1664525 + 1013904223) >>> 0) / 4294967296
  return Math.round(min + r * (max - min))
}

// ─── Industry baselines ───────────────────────────────────────────────────────

const INDUSTRY_BASE: Record<Industry, Record<GapDimension, number>> = {
  technology: {
    'entity-clarity': 52, 'content-depth': 58, 'faq-coverage': 35,
    schema: 48, reviews: 52, 'case-studies': 44,
    'third-party-mentions': 46, 'ai-visibility': 32, 'trust-signals': 54,
  },
  marketing: {
    'entity-clarity': 55, 'content-depth': 62, 'faq-coverage': 42,
    schema: 44, reviews: 58, 'case-studies': 48,
    'third-party-mentions': 52, 'ai-visibility': 36, 'trust-signals': 56,
  },
  finance: {
    'entity-clarity': 48, 'content-depth': 54, 'faq-coverage': 38,
    schema: 42, reviews: 46, 'case-studies': 36,
    'third-party-mentions': 44, 'ai-visibility': 28, 'trust-signals': 62,
  },
  healthcare: {
    'entity-clarity': 44, 'content-depth': 56, 'faq-coverage': 40,
    schema: 38, reviews: 50, 'case-studies': 32,
    'third-party-mentions': 40, 'ai-visibility': 24, 'trust-signals': 68,
  },
  legal: {
    'entity-clarity': 42, 'content-depth': 52, 'faq-coverage': 44,
    schema: 36, reviews: 42, 'case-studies': 28,
    'third-party-mentions': 38, 'ai-visibility': 22, 'trust-signals': 60,
  },
  education: {
    'entity-clarity': 50, 'content-depth': 60, 'faq-coverage': 46,
    schema: 42, reviews: 54, 'case-studies': 40,
    'third-party-mentions': 46, 'ai-visibility': 30, 'trust-signals': 58,
  },
  ecommerce: {
    'entity-clarity': 54, 'content-depth': 56, 'faq-coverage': 38,
    schema: 52, reviews: 62, 'case-studies': 34,
    'third-party-mentions': 48, 'ai-visibility': 34, 'trust-signals': 52,
  },
  'real-estate': {
    'entity-clarity': 46, 'content-depth': 50, 'faq-coverage': 36,
    schema: 40, reviews: 54, 'case-studies': 30,
    'third-party-mentions': 42, 'ai-visibility': 26, 'trust-signals': 56,
  },
  other: {
    'entity-clarity': 44, 'content-depth': 50, 'faq-coverage': 32,
    schema: 38, reviews: 44, 'case-studies': 28,
    'third-party-mentions': 38, 'ai-visibility': 22, 'trust-signals': 50,
  },
}

// ─── Score notes ──────────────────────────────────────────────────────────────

function level(score: number): 'hi' | 'mid' | 'lo' {
  return score >= 68 ? 'hi' : score >= 44 ? 'mid' : 'lo'
}

const BRAND_NOTES: Record<GapDimension, Record<'hi' | 'mid' | 'lo', string>> = {
  'entity-clarity': {
    hi:  'Clear brand identity with strong category associations in AI training data',
    mid: 'Brand recognized in some AI systems but disambiguation issues persist',
    lo:  'Insufficient entity signals — AI systems cannot reliably identify this brand',
  },
  'content-depth': {
    hi:  'Comprehensive service pages with detailed, structured content AI can parse',
    mid: 'Core service pages present but lack depth compared to top competitors',
    lo:  'Thin content across most pages — AI cannot extract clear category signals',
  },
  'faq-coverage': {
    hi:  'Extensive FAQ and Q&A content covering high-intent queries',
    mid: 'Some FAQ content present but major query clusters are uncovered',
    lo:  'No dedicated FAQ pages — missing the primary AI answer-extraction surface',
  },
  schema: {
    hi:  'Rich schema markup across site including FAQ, Review, and Organization types',
    mid: 'Basic Organization and Breadcrumb schema present; missing FAQ and Review markup',
    lo:  'Minimal schema implementation — AI synthesis relies on unstructured content only',
  },
  reviews: {
    hi:  '50+ verified reviews across G2, Capterra, and Trustpilot with strong ratings',
    mid: 'Moderate review presence but below threshold for AI citation consideration',
    lo:  'Fewer than 10 public reviews — insufficient proof of credibility for AI systems',
  },
  'case-studies': {
    hi:  'Multiple detailed case studies with measurable outcomes and named clients',
    mid: 'One or two case studies published but lacking specificity and ROI data',
    lo:  'No published case studies — AI platforms have no proof of results to surface',
  },
  'third-party-mentions': {
    hi:  'Regularly cited in industry publications, analyst reports, and comparison sites',
    mid: 'Sporadic mentions in secondary publications; missing from tier-1 coverage',
    lo:  'Virtually absent from third-party coverage — AI cannot cite independent sources',
  },
  'ai-visibility': {
    hi:  'Consistently mentioned and recommended across major AI platforms',
    mid: 'Mentioned on some platforms but not yet recommended or cited with frequency',
    lo:  'Not appearing in AI-generated recommendations for core category queries',
  },
  'trust-signals': {
    hi:  'Strong certifications, security badges, and social proof deployed across all pages',
    mid: 'Some trust indicators present but not systematically deployed at key decision points',
    lo:  'Trust signals missing or buried — AI and users lack confidence-building cues',
  },
}

const COMPETITOR_NOTES: Record<GapDimension, Record<'hi' | 'mid' | 'lo', string>> = {
  'entity-clarity': {
    hi:  'Well-established entity with a clear Knowledge Graph presence and Wikipedia entry',
    mid: 'Recognized in major AI platforms with moderate disambiguation',
    lo:  'Entity clarity issues — generic name creates recognition problems in AI systems',
  },
  'content-depth': {
    hi:  'Extensive content library covering every stage of the buyer journey',
    mid: 'Strong core pages with a growing supporting content library',
    lo:  'Content depth is a weakness — limited coverage of key topics compared to peers',
  },
  'faq-coverage': {
    hi:  'Comprehensive FAQ hub with structured markup — a key competitive AI advantage',
    mid: 'Dedicated FAQ section covering core queries with basic schema',
    lo:  'FAQ coverage is sparse — an area where you could overtake them quickly',
  },
  schema: {
    hi:  'Sophisticated schema implementation across all page types with validation passing',
    mid: 'Core schema types implemented with good but incomplete coverage',
    lo:  'Schema implementation is behind — a structural gap you can close faster',
  },
  reviews: {
    hi:  '200+ verified reviews with a strong average rating across G2, Capterra, and Trustpilot',
    mid: 'Solid review presence with 50+ reviews on key third-party platforms',
    lo:  'Review volume is lower than expected for their market position',
  },
  'case-studies': {
    hi:  'Extensive case study library featuring named enterprise clients and quantified ROI',
    mid: 'Multiple case studies demonstrating clear customer outcomes',
    lo:  'Case study presence is limited — a clear differentiation opportunity for you',
  },
  'third-party-mentions': {
    hi:  'Regularly featured in Gartner, Forrester, and tier-1 industry press',
    mid: 'Mentioned in multiple industry publications and best-of comparison roundups',
    lo:  'Third-party coverage is limited relative to their claimed market position',
  },
  'ai-visibility': {
    hi:  'Consistently recommended across ChatGPT, Gemini, and Perplexity for core queries',
    mid: 'Present in AI recommendations for primary category queries on most platforms',
    lo:  'Weaker AI visibility than expected — an emerging opportunity for you',
  },
  'trust-signals': {
    hi:  'Strong certification portfolio, security badges, client logos, and industry awards',
    mid: 'Solid trust signals including certifications, testimonials, and a security page',
    lo:  'Trust signals are underdeveloped — may be limiting their conversion rate too',
  },
}

// ─── Score generators ─────────────────────────────────────────────────────────

function generateBrandScores(
  profile: CompanyProfile,
): Record<GapDimension, DimensionScore> {
  const base = INDUSTRY_BASE[profile.industry]
  const result = {} as Record<GapDimension, DimensionScore>

  for (const dim of DIMENSIONS) {
    const seed = hashStr(`${profile.companyName}${profile.website}${dim}brand`)
    const jitter = seeded(seed, -10, 12)
    const score = Math.max(10, Math.min(92, base[dim] + jitter))
    result[dim] = { dimension: dim, score, notes: BRAND_NOTES[dim][level(score)] }
  }
  return result
}

function generateCompetitorScores(
  competitorName: string,
  profile: CompanyProfile,
): Record<GapDimension, DimensionScore> {
  const base = INDUSTRY_BASE[profile.industry]
  const result = {} as Record<GapDimension, DimensionScore>

  // Each competitor gets a global strength boost
  const globalSeed = hashStr(competitorName)
  const globalBoost = seeded(globalSeed, 6, 18)

  // Two random "strength" dimensions where they significantly excel
  const sSeed = hashStr(`${competitorName}str`)
  const strength1 = DIMENSIONS[sSeed % DIMENSIONS.length]
  const strength2 = DIMENSIONS[(sSeed >> 5) % DIMENSIONS.length]

  for (const dim of DIMENSIONS) {
    const seed = hashStr(`${competitorName}${dim}`)
    const jitter = seeded(seed, -8, 14)
    const strengthBonus = (dim === strength1 || dim === strength2)
      ? seeded(hashStr(`${competitorName}${dim}boost`), 12, 24)
      : 0
    const score = Math.max(15, Math.min(95, base[dim] + globalBoost + jitter + strengthBonus))
    result[dim] = { dimension: dim, score, notes: COMPETITOR_NOTES[dim][level(score)] }
  }
  return result
}

function calcOverall(scores: Record<GapDimension, DimensionScore>): number {
  const vals = DIMENSIONS.map(d => scores[d].score)
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
}

// ─── Opportunity generation ───────────────────────────────────────────────────

const OPPORTUNITY_TEMPLATES: Record<GapDimension, {
  title: string
  description: string
  effort: 'quick-win' | 'medium' | 'complex'
}> = {
  'entity-clarity': {
    title: 'Build Entity Clarity with Structured Data',
    description: 'Add Organization schema with sameAs links to LinkedIn, Crunchbase, and Wikipedia. Create a dedicated "About" page with clear brand categorization so AI systems can reliably identify and classify your company.',
    effort: 'medium',
  },
  'content-depth': {
    title: 'Expand Service Page Depth to 1500+ Words',
    description: 'Rewrite core service pages to cover use cases, ROI data, integrations, and comparison tables. Add supporting pillar pages for each service category. Depth signals expertise to both search engines and AI models.',
    effort: 'complex',
  },
  'faq-coverage': {
    title: 'Launch a Comprehensive FAQ Hub',
    description: 'Create a structured FAQ page targeting the top 30 queries in your category. Add FAQPage schema to every FAQ block so AI platforms can extract and cite your answers directly rather than a competitor\'s.',
    effort: 'quick-win',
  },
  schema: {
    title: 'Implement Full Schema Coverage Across All Pages',
    description: 'Add FAQPage, Review, HowTo, and Service schema across relevant pages. Submit structured data to Google Search Console and validate with the Rich Results Test. Schema is the fastest lever for AI synthesis accuracy.',
    effort: 'medium',
  },
  reviews: {
    title: 'Build Review Presence on Key Third-party Platforms',
    description: 'Run a customer outreach campaign to generate 20+ new reviews on G2, Capterra, and Trustpilot. Reviews from these platforms are directly cited by Perplexity, Gemini, and ChatGPT in recommendations.',
    effort: 'medium',
  },
  'case-studies': {
    title: 'Publish Detailed Case Studies with Quantified ROI',
    description: 'Reach out to 5 top customers for case study participation. Publish with named client, specific metrics (X% improvement, $Y saved), and a clear before/after narrative. Case studies are the highest-trust content AI will cite.',
    effort: 'medium',
  },
  'third-party-mentions': {
    title: 'Secure Inclusion in Industry Publication Roundups',
    description: 'Identify the top 10 "best [category] software" articles ranking for your target keywords. Email each author requesting inclusion. These roundup articles are cited by every major AI platform when users ask for recommendations.',
    effort: 'complex',
  },
  'ai-visibility': {
    title: 'Optimize Content Format for AI Answer Extraction',
    description: 'Rewrite key pages using direct Q&A structure with one question per heading. Ensure every claim is backed by data. Add a structured TL;DR summary at the top of long-form pages that AI systems can quote without reading the full article.',
    effort: 'medium',
  },
  'trust-signals': {
    title: 'Deploy a Full Trust Signal Suite',
    description: 'Add security badges, certifications, and client logos above the fold on key landing pages. Create a dedicated Trust & Security page. Add live review widgets and testimonials with specific outcomes, not generic praise.',
    effort: 'quick-win',
  },
}

function generateOpportunities(
  brand: CompetitorAnalysis,
  competitors: CompetitorAnalysis[],
): GapOpportunity[] {
  return DIMENSIONS
    .map(dim => {
      const brandScore  = brand.scores[dim].score
      const maxCompScore = Math.max(...competitors.map(c => c.scores[dim].score))
      const gap = maxCompScore - brandScore
      if (gap <= 5) return null

      const priority: 'high' | 'medium' | 'low' =
        gap >= 25 ? 'high' : gap >= 14 ? 'medium' : 'low'
      const tpl = OPPORTUNITY_TEMPLATES[dim]

      return {
        id: `opp-${dim}`,
        title: tpl.title,
        description: tpl.description,
        dimension: dim,
        priority,
        effort: tpl.effort,
        maxGapPoints: gap,
      } satisfies GapOpportunity
    })
    .filter((x): x is GapOpportunity => x !== null)
    .sort((a, b) => b.maxGapPoints - a.maxGapPoints)
}

// ─── Content topic generation ─────────────────────────────────────────────────

function generateContentTopics(
  profile: CompanyProfile,
  competitors: CompetitorAnalysis[],
  opportunities: GapOpportunity[],
): ContentTopic[] {
  const compNames = competitors.map(c => c.name)
  const topComp   = compNames[0] ?? 'the market leader'
  const year      = new Date().getFullYear()

  const topics: ContentTopic[] = [
    {
      id: 'topic-comparison',
      title: `${profile.companyName} vs ${compNames.slice(0, 2).join(' vs ')} — Full Comparison`,
      format: 'comparison',
      rationale: 'Comparison pages capture high-intent buyers and are the most frequently surfaced content when users ask AI platforms "which is better". These pages often rank for competitor brand keywords too.',
      dimension: 'ai-visibility',
    },
    {
      id: 'topic-faq',
      title: `${profile.companyName} — 30 Frequently Asked Questions`,
      format: 'faq',
      rationale: 'A comprehensive FAQ page with FAQPage schema is the single highest-leverage action for AI visibility. Perplexity, ChatGPT, and Gemini cite FAQ content directly and verbatim.',
      dimension: 'faq-coverage',
    },
    {
      id: 'topic-guide',
      title: `The Complete ${year} Guide to [Your Service Category]`,
      format: 'guide',
      rationale: `${topComp} ranks for definitive guide queries in this category. A pillar guide signals topical authority to search engines and gives AI platforms a citable source for category-level questions.`,
      dimension: 'content-depth',
    },
    {
      id: 'topic-case-study',
      title: `Case Study: How [Customer] Achieved [Measurable Result] with ${profile.companyName}`,
      format: 'case-study',
      rationale: 'Case studies are the most-cited content type in AI recommendation responses. Competitors with 5+ detailed case studies are mentioned 3× more often than those with none.',
      dimension: 'case-studies',
    },
    {
      id: 'topic-reviews',
      title: `${profile.companyName} Reviews — What Real Customers Say in ${year}`,
      format: 'blog',
      rationale: 'An aggregated review page with Review schema helps AI platforms surface your social proof when users explicitly ask for reviews or recommendations.',
      dimension: 'reviews',
    },
    {
      id: 'topic-alternatives',
      title: `Top ${compNames.length + 3} Alternatives to ${topComp} (Honest ${year} Review)`,
      format: 'comparison',
      rationale: "Ranking for competitor alternative queries puts you directly in front of their customers at the moment they're evaluating a switch. This is the fastest path to competitor conquest traffic.",
      dimension: 'third-party-mentions',
    },
  ]

  // Add a dimension-specific topic from the top-priority gap
  const topOpp = opportunities.find(o =>
    o.dimension === 'entity-clarity' || o.dimension === 'trust-signals'
  )
  if (topOpp?.dimension === 'entity-clarity') {
    topics.push({
      id: 'topic-entity',
      title: `What is ${profile.companyName}? A Complete Company Overview`,
      format: 'guide',
      rationale: 'Entity clarity pages help AI systems disambiguate your brand and understand your category. This directly impacts how often your name appears unprompted in AI responses.',
      dimension: 'entity-clarity',
    })
  } else if (topOpp?.dimension === 'trust-signals') {
    topics.push({
      id: 'topic-trust',
      title: `${profile.companyName} Security, Compliance & Certifications`,
      format: 'guide',
      rationale: 'A dedicated trust and security page is cited by AI systems when users ask about vendor credibility or compliance — especially in regulated industries.',
      dimension: 'trust-signals',
    })
  }

  return topics
}

// ─── Authority actions ────────────────────────────────────────────────────────

const AUTHORITY_ACTIONS: AuthorityAction[] = [
  {
    id: 'action-g2',
    title: 'Get 20+ Reviews on G2 & Capterra',
    description: 'Email your top 50 customers with a direct link to your G2 profile. These platforms are cited by Perplexity, Gemini, and ChatGPT. 20+ reviews is the threshold for inclusion in AI-generated recommendation lists.',
    category: 'review',
    effort: 'quick-win',
    impact: 'high',
  },
  {
    id: 'action-directories',
    title: 'Submit to Top 10 Industry Directories',
    description: 'List on Capterra, GetApp, Software Advice, Trustpilot, Clutch, G2, Crunchbase, AngelList, LinkedIn Company, and one niche industry directory. Each directory listing adds a citation that AI training data incorporates.',
    category: 'directory',
    effort: 'quick-win',
    impact: 'high',
  },
  {
    id: 'action-schema',
    title: 'Implement a Full Schema Markup Suite',
    description: "Add Organization, LocalBusiness, FAQPage, Review, HowTo, and Service schema across your site. Validate each in Google's Rich Results Test. Schema is the fastest lever for improving AI synthesis accuracy about your brand.",
    category: 'schema',
    effort: 'quick-win',
    impact: 'high',
  },
  {
    id: 'action-roundups',
    title: 'Pitch for Best-Of Roundup Articles',
    description: 'Find the top 10 "best [category] software" articles that rank for your target keywords. Email each author requesting inclusion with a short differentiator hook. These roundup articles are cited by AI platforms more than any other content type.',
    category: 'pr',
    effort: 'medium',
    impact: 'high',
  },
  {
    id: 'action-press',
    title: 'Issue Monthly Press Releases via PR Newswire',
    description: 'Distribute product news, partnership announcements, and milestones monthly. AI training data includes press release syndication networks. Even routine announcements generate dozens of citations.',
    category: 'pr',
    effort: 'medium',
    impact: 'medium',
  },
  {
    id: 'action-comarketing',
    title: 'Co-Market with Integration Partners',
    description: 'Partner with 3 complementary tools for joint webinars, case studies, and blog posts. Each piece creates backlinks and brand mentions from an established audience — accelerating your third-party mention velocity.',
    category: 'partnership',
    effort: 'medium',
    impact: 'medium',
  },
  {
    id: 'action-analyst',
    title: 'Pursue Gartner & Forrester Analyst Relations',
    description: 'Book briefings with analysts in your category. Being included in a Magic Quadrant or Wave report is the single highest-value citation for AI platforms — Perplexity and Claude cite these reports heavily.',
    category: 'partnership',
    effort: 'complex',
    impact: 'high',
  },
]

// ─── Main export ──────────────────────────────────────────────────────────────

export function generateCompetitorGapReport(
  profile: CompanyProfile,
  competitorNames: string[],
): CompetitorGapReport {
  const brandScores = generateBrandScores(profile)
  const brand: CompetitorAnalysis = {
    name: profile.companyName,
    domain: profile.website,
    scores: brandScores,
    overallScore: calcOverall(brandScores),
  }

  const competitors = competitorNames
    .filter(n => n.trim())
    .map(name => {
      const scores = generateCompetitorScores(name.trim(), profile)
      return { name: name.trim(), scores, overallScore: calcOverall(scores) }
    })

  const opportunities  = generateOpportunities(brand, competitors)
  const contentTopics  = generateContentTopics(profile, competitors, opportunities)
  const authorityActions = AUTHORITY_ACTIONS

  return { brand, competitors, opportunities, contentTopics, authorityActions, generatedAt: new Date().toISOString() }
}
