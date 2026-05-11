export type Industry =
  | 'technology'
  | 'ecommerce'
  | 'healthcare'
  | 'finance'
  | 'education'
  | 'marketing'
  | 'legal'
  | 'real-estate'
  | 'other'

export type CompanySize = 'solo' | 'small' | 'medium' | 'enterprise'

export interface CompanyProfile {
  companyName: string
  website: string
  industry: Industry
  companySize: CompanySize
  auditedAt: string
}

export type Severity = 'critical' | 'high' | 'medium' | 'low'
export type Effort = 'quick-win' | 'medium' | 'complex'

export interface AuditIssue {
  id: string
  title: string
  description: string
  severity: Severity
  area: 'AEO' | 'GEO' | 'Schema' | 'Content' | 'Technical'
  impact: number
}

export interface PriorityFix {
  id: string
  issueId: string
  title: string
  description: string
  effort: Effort
  impact: 'high' | 'medium' | 'low'
  actionHint: string
  estimatedLift: number
}

export interface ScoreBreakdown {
  aeo: number
  geo: number
  schema: number
  content: number
  technical: number
}

export interface AuditResult {
  overallScore: number
  breakdown: ScoreBreakdown
  issues: AuditIssue[]
  priorityFixes: PriorityFix[]
  auditedAt: string
  domain: string
}

// ─── Detailed audit engine types ────────────────────────────────────────────

export type ImpactLevel = 'critical' | 'high' | 'medium' | 'low'
export type EffortLevel = 'quick-win' | 'medium' | 'complex'
export type PriorityLabel = 'P1' | 'P2' | 'P3' | 'P4'

export type PageType =
  | 'homepage' | 'about' | 'service' | 'contact'
  | 'blog' | 'insight' | 'faq' | 'case-study'
  | 'career' | 'unknown'

export interface ScoringIssue {
  id: string
  title: string
  description: string
  whyItMatters: string
  fix: string
  impact: ImpactLevel
  effort: EffortLevel
  priority: PriorityLabel
  /** Set after enrichIssuesWithRealUrls — the exact page URL that needs fixing */
  affectedUrl?: string
  /** Page classification derived from affectedUrl */
  pageType?: PageType
}

export interface CategoryResult {
  id: string
  name: string
  score: number
  weight: number
  description: string
  issues: ScoringIssue[]
  passedChecks: string[]
}

export interface FixPackEntry {
  id: string
  issueId: string
  issueTitle: string
  affectedUrl: string
  tabLabel: string
  fixId: string
  fixLabel: string
  fixContent: string
  fixType: string
  implementationNotes: string
  wordpressGuide?: string
  markedAt: string
}

export interface DetailedAuditResult {
  domain: string
  auditedAt: string
  overallScore: number
  grade: string
  categories: CategoryResult[]
  totalIssues: number
  criticalIssues: number
  potentialLift: number
}
