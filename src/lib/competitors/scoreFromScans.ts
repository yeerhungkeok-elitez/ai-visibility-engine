import { detectPageType } from '@/lib/audit/pageType'
import type { PageScanResult } from '@/lib/scanner/types'
import type { ScanDimension, CompetitorPageStats } from '@/types/competitorScan'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function cap(val: number, max = 95): number {
  return Math.min(max, Math.max(0, Math.round(val)))
}

function ratio(pages: PageScanResult[], test: (p: PageScanResult) => boolean): number {
  if (!pages.length) return 0
  return pages.filter(test).length / pages.length
}

function okPages(pages: PageScanResult[]): PageScanResult[] {
  return pages.filter(p => p.status === 'success' && p.signals)
}

function avg(nums: number[]): number {
  if (!nums.length) return 0
  return nums.reduce((a, b) => a + b, 0) / nums.length
}

// ─── Per-dimension scorers ────────────────────────────────────────────────────

function scoreAEO(pages: PageScanResult[]): number {
  const ok = okPages(pages)
  if (!ok.length) return 10
  let score = 0
  const faqPages    = ok.filter(p => p.signals!.hasFAQSection).length
  const faqSchema   = ok.filter(p => p.signals!.hasFAQSchema).length
  const richH2      = ok.filter(p => p.signals!.h2Tags.length >= 3).length
  const wordyPages  = ok.filter(p => p.signals!.wordCount >= 500).length

  score += Math.min(60, faqPages * 25)
  score += Math.min(20, faqSchema * 15)
  score += Math.min(15, richH2 * 5)
  score += Math.min(20, wordyPages * 8)
  return cap(score)
}

function scoreGEO(pages: PageScanResult[]): number {
  const ok = okPages(pages)
  if (!ok.length) return 10
  let score = 0
  const hasOrgSchema = ok.some(p => p.signals!.hasOrganizationSchema)
  const avgTrust     = avg(ok.map(p => p.signals!.trustSignals.length))
  const schemaRich   = ok.filter(p => p.signals!.schemaTypes.length > 1).length
  const extLinks     = ok.filter(p => p.signals!.externalLinkCount > 0).length

  if (hasOrgSchema) score += 25
  score += Math.min(40, avgTrust * 10)
  score += Math.min(20, schemaRich * 5)
  score += Math.min(15, extLinks * 5)
  return cap(score)
}

function scoreEntityClarity(pages: PageScanResult[]): number {
  const ok = okPages(pages)
  if (!ok.length) return 10
  let score = 0
  const hasOrgSchema  = ok.some(p => p.signals!.hasOrganizationSchema)
  const hasAboutPage  = pages.some(p => detectPageType(p.url, p.signals) === 'about')
  const hasOgTitle    = ok.some(p => !!p.signals!.ogTitle)
  const hasH1OnHp     = ok.some(p => p.signals!.isHomepage && p.signals!.h1Tags.length > 0)
  const consistentTitles = ok.filter(p => !!p.signals!.title).length

  if (hasOrgSchema)  score += 35
  if (hasAboutPage)  score += 20
  if (hasOgTitle)    score += 15
  if (hasH1OnHp)     score += 10
  score += Math.min(20, consistentTitles * 5)
  return cap(score)
}

function scoreTechnicalSEO(pages: PageScanResult[]): number {
  const ok = okPages(pages)
  if (!ok.length) return 10
  const titleRatio    = ratio(ok, p => !!(p.signals!.title && p.signals!.titleLength >= 20))
  const metaRatio     = ratio(ok, p => !!(p.signals!.metaDescription && p.signals!.metaDescriptionLength >= 50))
  const h1Ratio       = ratio(ok, p => p.signals!.h1Tags.length === 1)
  const schemaRatio   = ratio(ok, p => p.signals!.schemaTypes.length > 0)
  const noAltRatio    = ratio(ok, p => p.signals!.imagesWithoutAlt === 0)

  let score = 0
  score += titleRatio  * 25
  score += metaRatio   * 25
  score += h1Ratio     * 20
  score += schemaRatio * 20
  score += noAltRatio  * 10
  return cap(score)
}

function scoreSchemaReadiness(pages: PageScanResult[]): number {
  const ok = okPages(pages)
  if (!ok.length) return 10
  let score = 0
  const hasOrg     = ok.some(p => p.signals!.hasOrganizationSchema)
  const hasService = ok.some(p => p.signals!.hasServiceSchema)
  const hasFAQ     = ok.some(p => p.signals!.hasFAQSchema)
  const types      = new Set(ok.flatMap(p => p.signals!.schemaTypes))

  if (hasOrg)     score += 30
  if (hasService) score += 25
  if (hasFAQ)     score += 25
  score += Math.min(15, (types.size - (hasOrg ? 1 : 0) - (hasService ? 1 : 0) - (hasFAQ ? 1 : 0)) * 5)
  return cap(score)
}

function scoreTrustAuthority(pages: PageScanResult[]): number {
  const ok = okPages(pages)
  if (!ok.length) return 10
  let score = 0
  const avgTrust     = avg(ok.map(p => p.signals!.trustSignals.length))
  const contactPages = ok.filter(p => p.signals!.hasContactInfo).length
  const extLinkPages = ok.filter(p => p.signals!.externalLinkCount > 3).length
  const hasSSL       = ok.every(p => p.signals!.hasSSL)

  score += Math.min(60, avgTrust * 15)
  score += Math.min(20, contactPages * 8)
  score += Math.min(15, extLinkPages * 5)
  if (hasSSL) score += 10
  return cap(score)
}

function scoreContentDepth(pages: PageScanResult[]): number {
  const ok = okPages(pages)
  if (!ok.length) return 10
  const avgWC = avg(ok.map(p => p.signals!.wordCount))
  const pageBonus = Math.min(20, ok.length * 4)

  let base = 0
  if (avgWC >= 1000)     base = 85
  else if (avgWC >= 700) base = 70
  else if (avgWC >= 500) base = 55
  else if (avgWC >= 300) base = 40
  else if (avgWC >= 200) base = 28
  else                   base = 15

  return cap(base + pageBonus)
}

function scoreConversionReadiness(pages: PageScanResult[]): number {
  const ok = okPages(pages)
  if (!ok.length) return 10
  let score = 0
  const ctaRatio      = ratio(ok, p => p.signals!.hasCTA)
  const contactPages  = ok.filter(p => p.signals!.hasContactInfo).length
  const serviceKWs    = ok.filter(p => p.signals!.serviceKeywords.length > 0).length

  score += ctaRatio * 50
  score += Math.min(25, contactPages * 12)
  score += Math.min(20, serviceKWs * 6)
  return cap(score)
}

function scoreFAQCoverage(pages: PageScanResult[]): number {
  const ok = okPages(pages)
  if (!ok.length) return 10
  let score = 0
  const faqSections = ok.filter(p => p.signals!.hasFAQSection).length
  const faqSchema   = ok.filter(p => p.signals!.hasFAQSchema).length
  const faqPage     = pages.some(p => detectPageType(p.url) === 'faq')

  score += Math.min(60, faqSections * 20)
  score += Math.min(40, faqSchema * 20)
  if (faqPage) score += 15
  if (faqSections > 0 && faqSchema > 0) score += 10
  return cap(score)
}

function scoreCaseStudyCoverage(pages: PageScanResult[]): number {
  const csPages = pages.filter(p => detectPageType(p.url, p.signals) === 'case-study')
  if (!csPages.length) return 15
  const succeeded = csPages.filter(p => p.status === 'success' && p.signals).length
  return cap(15 + succeeded * 30 + (csPages.length > 1 ? 10 : 0))
}

function scoreBlogInsights(pages: PageScanResult[]): number {
  const contentPages = pages.filter(p => {
    const t = detectPageType(p.url, p.signals)
    return t === 'blog' || t === 'insight'
  })
  if (!contentPages.length) return 10
  const ok      = contentPages.filter(p => p.status === 'success' && p.signals)
  const avgWC   = ok.length ? avg(ok.map(p => p.signals!.wordCount)) : 0
  const wcBonus = avgWC >= 800 ? 15 : avgWC >= 500 ? 8 : 0
  return cap(10 + ok.length * 18 + wcBonus)
}

function scoreServiceDepth(pages: PageScanResult[]): number {
  const sp    = pages.filter(p => detectPageType(p.url, p.signals) === 'service')
  const ok    = sp.filter(p => p.status === 'success' && p.signals)
  const hasServiceSchema = ok.some(p => p.signals!.hasServiceSchema)
  const richPages        = ok.filter(p => p.signals!.wordCount >= 500).length
  if (!ok.length) return 15
  return cap(15 + ok.length * 15 + richPages * 10 + (hasServiceSchema ? 25 : 0))
}

function scoreInternalLinking(pages: PageScanResult[]): number {
  const ok     = okPages(pages)
  if (!ok.length) return 10
  const avgLinks = avg(ok.map(p => p.signals!.internalLinkCount))
  if (avgLinks >= 25) return 95
  if (avgLinks >= 15) return 80
  if (avgLinks >= 8)  return 65
  if (avgLinks >= 4)  return 45
  if (avgLinks >= 1)  return 25
  return 10
}

function scoreCTAStrength(pages: PageScanResult[]): number {
  const ok = okPages(pages)
  if (!ok.length) return 10
  const ctaRatio   = ratio(ok, p => p.signals!.hasCTA)
  const kwsOnCTA   = ok.filter(p => p.signals!.hasCTA && p.signals!.serviceKeywords.length > 0).length
  let score = ctaRatio * 75
  score += Math.min(20, kwsOnCTA * 7)
  return cap(score)
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export function computePageStats(pages: PageScanResult[]): CompetitorPageStats {
  const ok = okPages(pages)
  const allTypes = new Set(ok.flatMap(p => p.signals!.schemaTypes))
  return {
    pagesScanned:          pages.length,
    pagesSucceeded:        ok.length,
    avgWordCount:          Math.round(avg(ok.map(p => p.signals!.wordCount))),
    pagesWithFAQ:          ok.filter(p => p.signals!.hasFAQSection || p.signals!.hasFAQSchema).length,
    pagesWithSchema:       ok.filter(p => p.signals!.schemaTypes.length > 0).length,
    pagesWithCTA:          ok.filter(p => p.signals!.hasCTA).length,
    pagesWithTrustSignals: ok.filter(p => p.signals!.trustSignals.length > 0).length,
    avgInternalLinks:      Math.round(avg(ok.map(p => p.signals!.internalLinkCount))),
    totalSchemaTypes:      Array.from(allTypes),
  }
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function scoreDimensionsFromPages(
  pages: PageScanResult[],
): Record<ScanDimension, number> {
  const dims: Record<ScanDimension, number> = {
    'overall':              0,
    'aeo-readiness':        scoreAEO(pages),
    'geo-readiness':        scoreGEO(pages),
    'entity-clarity':       scoreEntityClarity(pages),
    'technical-seo':        scoreTechnicalSEO(pages),
    'schema-readiness':     scoreSchemaReadiness(pages),
    'trust-authority':      scoreTrustAuthority(pages),
    'content-depth':        scoreContentDepth(pages),
    'conversion-readiness': scoreConversionReadiness(pages),
    'faq-coverage':         scoreFAQCoverage(pages),
    'case-study-coverage':  scoreCaseStudyCoverage(pages),
    'blog-insights':        scoreBlogInsights(pages),
    'service-depth':        scoreServiceDepth(pages),
    'internal-linking':     scoreInternalLinking(pages),
    'cta-strength':         scoreCTAStrength(pages),
  }

  const weightedDims: ScanDimension[] = [
    'aeo-readiness', 'geo-readiness', 'entity-clarity',
    'technical-seo', 'schema-readiness', 'trust-authority',
    'content-depth', 'conversion-readiness',
  ]
  dims['overall'] = cap(
    Math.round(weightedDims.reduce((s, d) => s + dims[d], 0) / weightedDims.length),
  )

  return dims
}
