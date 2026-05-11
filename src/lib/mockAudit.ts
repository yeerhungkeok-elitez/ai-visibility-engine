import type { CompanyProfile, AuditResult, AuditIssue, PriorityFix, ScoreBreakdown } from '@/types'
import { computeOverallScore } from './scoring'

const industryBaseScores: Record<string, ScoreBreakdown> = {
  technology:   { aeo: 58, geo: 52, schema: 45, content: 61, technical: 70 },
  ecommerce:    { aeo: 42, geo: 38, schema: 35, content: 48, technical: 55 },
  healthcare:   { aeo: 31, geo: 27, schema: 22, content: 39, technical: 44 },
  finance:      { aeo: 37, geo: 33, schema: 29, content: 43, technical: 58 },
  education:    { aeo: 53, geo: 49, schema: 41, content: 65, technical: 60 },
  marketing:    { aeo: 62, geo: 57, schema: 48, content: 70, technical: 64 },
  legal:        { aeo: 28, geo: 24, schema: 18, content: 34, technical: 40 },
  'real-estate':{ aeo: 35, geo: 31, schema: 26, content: 42, technical: 48 },
  other:        { aeo: 45, geo: 40, schema: 36, content: 50, technical: 52 },
}

const sizeMultiplier: Record<string, number> = {
  solo:       0.85,
  small:      0.92,
  medium:     1.0,
  enterprise: 1.08,
}

const issueBank: AuditIssue[] = [
  {
    id: 'i1',
    title: 'Missing FAQ schema markup',
    description: 'No FAQ structured data found. AI assistants rely on FAQ schema to surface direct answers in featured snippets and AI overviews.',
    severity: 'critical',
    area: 'Schema',
    impact: 18,
  },
  {
    id: 'i2',
    title: 'No entity disambiguation page',
    description: 'Your brand lacks a dedicated entity page (About/Brand page) with consistent NAP data and linked Knowledge Graph identifiers.',
    severity: 'critical',
    area: 'GEO',
    impact: 16,
  },
  {
    id: 'i3',
    title: 'Thin content on key service pages',
    description: 'Core service pages average under 400 words. Large Language Models prefer authoritative, comprehensive content for citation.',
    severity: 'high',
    area: 'AEO',
    impact: 14,
  },
  {
    id: 'i4',
    title: 'No conversational Q&A content',
    description: 'Pages lack natural-language Q&A patterns. AI engines extract answers from conversational structures — interrogative headings and direct answers.',
    severity: 'high',
    area: 'AEO',
    impact: 13,
  },
  {
    id: 'i5',
    title: 'Missing HowTo schema on process pages',
    description: 'Step-by-step process content exists but HowTo JSON-LD is absent, reducing eligibility for rich results in AI-powered search.',
    severity: 'high',
    area: 'Schema',
    impact: 11,
  },
  {
    id: 'i6',
    title: 'Inconsistent brand mentions across the web',
    description: 'Citation analysis found 3 different brand name variants and 2 address formats. Inconsistency reduces AI confidence in entity authority.',
    severity: 'medium',
    area: 'GEO',
    impact: 9,
  },
  {
    id: 'i7',
    title: 'No Wikipedia / Wikidata presence',
    description: 'Your company has no Wikipedia article or Wikidata entry. These are high-trust knowledge sources LLMs heavily weight for entity recognition.',
    severity: 'medium',
    area: 'GEO',
    impact: 8,
  },
  {
    id: 'i8',
    title: 'Core Web Vitals failing LCP',
    description: 'Largest Contentful Paint > 4s on mobile. Page speed signals affect crawl prioritization by AI content indexers.',
    severity: 'medium',
    area: 'Technical',
    impact: 7,
  },
  {
    id: 'i9',
    title: 'No breadcrumb structured data',
    description: 'Breadcrumb schema helps AI crawlers understand site hierarchy and improves content context attribution.',
    severity: 'low',
    area: 'Schema',
    impact: 5,
  },
  {
    id: 'i10',
    title: 'Missing author bio pages',
    description: 'Content lacks linked author profiles with credentials. E-E-A-T signals are important for LLM citation trustworthiness.',
    severity: 'low',
    area: 'Content',
    impact: 4,
  },
]

const fixBank: PriorityFix[] = [
  {
    id: 'f1',
    issueId: 'i1',
    title: 'Add FAQ JSON-LD to top pages',
    description: 'Implement FAQPage schema on your homepage, product pages, and top blog posts. Target 5–10 Q&A pairs per page matching real user queries.',
    effort: 'quick-win',
    impact: 'high',
    actionHint: '`<script type="application/ld+json">{"@type":"FAQPage","mainEntity":[...]}</script>`',
    estimatedLift: 12,
  },
  {
    id: 'f2',
    issueId: 'i2',
    title: 'Create a dedicated Brand Entity page',
    description: 'Build an /about page with consistent NAP (Name, Address, Phone), sameAs links to your LinkedIn, Crunchbase, and social profiles, and an Organization schema block.',
    effort: 'quick-win',
    impact: 'high',
    actionHint: 'Add `"sameAs": ["https://linkedin.com/company/...", "https://crunchbase.com/..."]` to Organization schema',
    estimatedLift: 11,
  },
  {
    id: 'f3',
    issueId: 'i3',
    title: 'Expand service pages to 800+ words',
    description: 'Rewrite core service pages with comprehensive coverage: definitions, use cases, comparison with alternatives, and a clear CTA. Use subheadings as natural questions.',
    effort: 'medium',
    impact: 'high',
    actionHint: 'Structure: H2 "What is X?", H2 "How does X work?", H2 "Who needs X?", H2 "X vs alternatives"',
    estimatedLift: 10,
  },
  {
    id: 'f4',
    issueId: 'i4',
    title: 'Rewrite headings as questions',
    description: 'Convert section headings to interrogative form. "Our Services" → "What services do we offer?" This directly maps to how users query AI assistants.',
    effort: 'quick-win',
    impact: 'medium',
    actionHint: 'Target "Who", "What", "How", "Why", "When" heading patterns on all key pages',
    estimatedLift: 8,
  },
  {
    id: 'f5',
    issueId: 'i5',
    title: 'Add HowTo schema to process content',
    description: 'Wrap any step-by-step content in HowTo JSON-LD. This unlocks rich results and signals procedural authority to AI extractors.',
    effort: 'quick-win',
    impact: 'medium',
    actionHint: '`{"@type":"HowTo","step":[{"@type":"HowToStep","name":"Step 1","text":"..."}]}`',
    estimatedLift: 7,
  },
]

function jitter(base: number, seed: number, range: number): number {
  const pseudo = ((seed * 9301 + 49297) % 233280) / 233280
  return Math.min(100, Math.max(0, Math.round(base + (pseudo - 0.5) * range)))
}

function hashString(str: string): number {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

export function generateAudit(profile: CompanyProfile): AuditResult {
  const seed = hashString(profile.companyName + profile.website)
  const base = industryBaseScores[profile.industry] ?? industryBaseScores.other
  const mult = sizeMultiplier[profile.companySize] ?? 1

  const breakdown: ScoreBreakdown = {
    aeo:       jitter(base.aeo * mult, seed + 1, 12),
    geo:       jitter(base.geo * mult, seed + 2, 12),
    schema:    jitter(base.schema * mult, seed + 3, 10),
    content:   jitter(base.content * mult, seed + 4, 10),
    technical: jitter(base.technical * mult, seed + 5, 8),
  }

  const overallScore = computeOverallScore(breakdown)

  const sortedIssues = [...issueBank]
    .sort((a, b) => {
      const sevOrder = { critical: 0, high: 1, medium: 2, low: 3 }
      return sevOrder[a.severity] - sevOrder[b.severity] || b.impact - a.impact
    })
    .slice(0, 7)

  const domain = profile.website
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]

  return {
    overallScore,
    breakdown,
    issues: sortedIssues,
    priorityFixes: fixBank,
    auditedAt: new Date().toISOString(),
    domain,
  }
}
