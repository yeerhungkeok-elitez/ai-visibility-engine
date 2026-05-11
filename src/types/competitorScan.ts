import type { PageScanResult } from '@/lib/scanner/types'

// ─── Dimensions ───────────────────────────────────────────────────────────────

export type ScanDimension =
  | 'overall'
  | 'aeo-readiness'
  | 'geo-readiness'
  | 'entity-clarity'
  | 'technical-seo'
  | 'schema-readiness'
  | 'trust-authority'
  | 'content-depth'
  | 'conversion-readiness'
  | 'faq-coverage'
  | 'case-study-coverage'
  | 'blog-insights'
  | 'service-depth'
  | 'internal-linking'
  | 'cta-strength'

export const SCAN_DIMENSIONS: ScanDimension[] = [
  'overall',
  'aeo-readiness',
  'geo-readiness',
  'entity-clarity',
  'technical-seo',
  'schema-readiness',
  'trust-authority',
  'content-depth',
  'conversion-readiness',
  'faq-coverage',
  'case-study-coverage',
  'blog-insights',
  'service-depth',
  'internal-linking',
  'cta-strength',
]

export const DIMENSION_LABELS: Record<ScanDimension, string> = {
  'overall':              'Overall AI Score',
  'aeo-readiness':        'AEO Readiness',
  'geo-readiness':        'GEO Readiness',
  'entity-clarity':       'Entity Clarity',
  'technical-seo':        'Technical SEO',
  'schema-readiness':     'Schema Readiness',
  'trust-authority':      'Trust & Authority',
  'content-depth':        'Content Depth',
  'conversion-readiness': 'Conversion Readiness',
  'faq-coverage':         'FAQ Coverage',
  'case-study-coverage':  'Case Study Coverage',
  'blog-insights':        'Blog / Insights',
  'service-depth':        'Service Page Depth',
  'internal-linking':     'Internal Linking',
  'cta-strength':         'CTA Strength',
}

export const DIMENSION_SHORT: Record<ScanDimension, string> = {
  'overall':              'Overall',
  'aeo-readiness':        'AEO',
  'geo-readiness':        'GEO',
  'entity-clarity':       'Entity',
  'technical-seo':        'Technical',
  'schema-readiness':     'Schema',
  'trust-authority':      'Trust',
  'content-depth':        'Content',
  'conversion-readiness': 'Conversion',
  'faq-coverage':         'FAQ',
  'case-study-coverage':  'Case Studies',
  'blog-insights':        'Blog',
  'service-depth':        'Services',
  'internal-linking':     'Linking',
  'cta-strength':         'CTA',
}

// Dimensions shown in the radar chart (8 for readability)
export const RADAR_DIMENSIONS: ScanDimension[] = [
  'entity-clarity',
  'aeo-readiness',
  'geo-readiness',
  'technical-seo',
  'schema-readiness',
  'trust-authority',
  'content-depth',
  'conversion-readiness',
]

// Dimensions for the main bar chart comparison
export const BAR_DIMENSIONS: ScanDimension[] = [
  'overall',
  'aeo-readiness',
  'geo-readiness',
  'trust-authority',
  'schema-readiness',
  'content-depth',
]

// ─── Input / Entry ────────────────────────────────────────────────────────────

export interface CompetitorEntry {
  name: string
  url: string
  notes?: string
}

// ─── Page stats derived from scan ─────────────────────────────────────────────

export interface CompetitorPageStats {
  pagesScanned: number
  pagesSucceeded: number
  avgWordCount: number
  pagesWithFAQ: number
  pagesWithSchema: number
  pagesWithCTA: number
  pagesWithTrustSignals: number
  avgInternalLinks: number
  totalSchemaTypes: string[]
}

// ─── Per-brand scan result ────────────────────────────────────────────────────

export interface BrandScanResult {
  name: string
  url: string
  notes?: string
  isYourSite: boolean
  pages: PageScanResult[]
  scores: Record<ScanDimension, number>
  stats: CompetitorPageStats
  scanError?: string
  scannedAt: string
}

// ─── Gap analysis row ─────────────────────────────────────────────────────────

export interface DimensionGap {
  dimension: ScanDimension
  yourScore: number
  bestCompetitorScore: number
  avgCompetitorScore: number
  gap: number           // positive = you win, negative = competitor wins
  winner: 'you' | 'competitor'
  action: string
}

// ─── Full report ──────────────────────────────────────────────────────────────

export interface CompetitorScanReport {
  yourSite: BrandScanResult
  competitors: BrandScanResult[]
  gaps: DimensionGap[]
  generatedAt: string
}

// ─── Storage ──────────────────────────────────────────────────────────────────

export interface StoredCompetitorData {
  entries: CompetitorEntry[]
  report: CompetitorScanReport
  savedAt: string
}
