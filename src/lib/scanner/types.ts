export interface ScanSignals {
  url: string
  scannedAt: string

  // Basic SEO
  title: string | null
  titleLength: number
  metaDescription: string | null
  metaDescriptionLength: number
  canonicalUrl: string | null
  robotsMeta: string | null

  // Headings
  h1Tags: string[]
  h2Tags: string[]
  h3Tags: string[]

  // Content
  bodyText: string          // stripped, capped at 8 000 chars
  wordCount: number

  // Links
  internalLinks: string[]
  externalLinks: string[]
  internalLinkCount: number
  externalLinkCount: number

  // Images
  imageCount: number
  imagesWithoutAlt: number

  // Open Graph
  ogTitle: string | null
  ogDescription: string | null

  // Schema
  schemaBlocks: string[]    // raw JSON-LD strings
  schemaTypes: string[]     // @type values extracted
  hasFAQSchema: boolean
  hasOrganizationSchema: boolean
  hasServiceSchema: boolean

  // Content analysis (from body text)
  hasFAQSection: boolean
  hasContactInfo: boolean
  hasCTA: boolean
  hasVideo: boolean
  trustSignals: string[]
  serviceKeywords: string[]

  // Meta
  isHomepage: boolean
  hasSSL: boolean
}

export interface ScanSuccess {
  success: true
  signals: ScanSignals
}

export interface ScanFailure {
  success: false
  error: 'invalid_url' | 'fetch_failed' | 'not_html' | 'timeout' | 'network_error' | 'blocked'
  userMessage: string
}

export type ScanResponse = ScanSuccess | ScanFailure

export interface PageScanResult {
  url: string
  status: 'success' | 'error'
  signals?: ScanSignals
  errorMessage?: string
}
