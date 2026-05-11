export type GapDimension =
  | 'entity-clarity'
  | 'content-depth'
  | 'faq-coverage'
  | 'schema'
  | 'reviews'
  | 'case-studies'
  | 'third-party-mentions'
  | 'ai-visibility'
  | 'trust-signals'

export const DIMENSIONS: GapDimension[] = [
  'entity-clarity',
  'content-depth',
  'faq-coverage',
  'schema',
  'reviews',
  'case-studies',
  'third-party-mentions',
  'ai-visibility',
  'trust-signals',
]

export interface DimensionMeta {
  label: string
  description: string
}

export const DIMENSION_META: Record<GapDimension, DimensionMeta> = {
  'entity-clarity':       { label: 'Entity Clarity',       description: 'How well AI systems identify and categorize your brand' },
  'content-depth':        { label: 'Content Depth',        description: 'Depth and coverage of service and product content' },
  'faq-coverage':         { label: 'FAQ Coverage',         description: 'Q&A content available for AI answer extraction' },
  'schema':               { label: 'Schema Markup',        description: 'Structured data signals for AI and search engines' },
  'reviews':              { label: 'Reviews',              description: 'Volume and quality of third-party reviews' },
  'case-studies':         { label: 'Case Studies',         description: 'Published proof of results and customer outcomes' },
  'third-party-mentions': { label: 'Third-party Mentions', description: 'Citations and mentions across the open web' },
  'ai-visibility':        { label: 'AI Visibility',        description: 'Presence and accuracy across major AI platforms' },
  'trust-signals':        { label: 'Trust Signals',        description: 'Credentials, certifications, and social proof' },
}

export interface DimensionScore {
  dimension: GapDimension
  score: number   // 0–100
  notes: string
}

export interface CompetitorAnalysis {
  name: string
  domain?: string
  scores: Record<GapDimension, DimensionScore>
  overallScore: number
}

export interface GapOpportunity {
  id: string
  title: string
  description: string
  dimension: GapDimension
  priority: 'high' | 'medium' | 'low'
  effort: 'quick-win' | 'medium' | 'complex'
  maxGapPoints: number
}

export interface ContentTopic {
  id: string
  title: string
  format: 'blog' | 'faq' | 'case-study' | 'comparison' | 'guide' | 'whitepaper'
  rationale: string
  dimension: GapDimension
}

export interface AuthorityAction {
  id: string
  title: string
  description: string
  category: 'review' | 'directory' | 'pr' | 'partnership' | 'schema'
  effort: 'quick-win' | 'medium' | 'complex'
  impact: 'high' | 'medium' | 'low'
}

export interface CompetitorGapReport {
  brand: CompetitorAnalysis
  competitors: CompetitorAnalysis[]
  opportunities: GapOpportunity[]
  contentTopics: ContentTopic[]
  authorityActions: AuthorityAction[]
  generatedAt: string
}
