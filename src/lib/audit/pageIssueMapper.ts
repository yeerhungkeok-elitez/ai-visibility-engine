import { detectPageType } from './pageType'
import type { PageType } from './pageType'
import type { CategoryResult, ScoringIssue, ImpactLevel, EffortLevel } from '@/types'
import type { PageScanResult } from '@/lib/scanner/types'

export interface PagePriority {
  url: string
  pageTitle: string
  pageType: PageType
  criticalCount: number
  highCount: number
  issueCount: number
  issues: Array<{ id: string; title: string; impact: ImpactLevel; effort: EffortLevel }>
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function getPageTitle(page: PageScanResult): string {
  return page.signals?.title ?? page.signals?.ogTitle ?? new URL(page.url).pathname ?? page.url
}

function normaliseDomain(website: string): string {
  return website
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .toLowerCase()
}

// Given a list of successfully scanned pages, find the best URL for an issue.
// Falls back to homepage URL, then first page URL, then the raw domain string.
function findBestUrl(
  issueId: string,
  successPages: PageScanResult[],
  fallbackUrl: string,
): string {
  const sig = (p: PageScanResult) => p.signals!

  const homepage = successPages.find(p => sig(p).isHomepage)?.url
    ?? successPages.find(p => detectPageType(p.url) === 'homepage')?.url
    ?? successPages[0]?.url
    ?? fallbackUrl

  const aboutPages    = successPages.filter(p => detectPageType(p.url, sig(p)) === 'about')
  const servicePages  = successPages.filter(p => detectPageType(p.url, sig(p)) === 'service')
  const blogPages     = successPages.filter(
    p => ['blog', 'insight'].includes(detectPageType(p.url, sig(p))),
  )

  switch (issueId) {
    // ── About / entity pages ─────────────────────────────────────────────────
    case 'ec-1': case 'ec-2':
    case 'geo-1': case 'geo-2':
    case 'tp-3': case 'tp-4':
    case 'schema-3':
      return aboutPages[0]?.url ?? homepage

    // ── Homepage-level issues ─────────────────────────────────────────────────
    case 'ec-3': case 'ec-4': case 'ec-5':
    case 'aeo-2': case 'aeo-3':
    case 'geo-3':
    case 'schema-5':
    case 'off-1': case 'off-2': case 'off-3': case 'off-4': case 'off-5':
    case 'cr-2': case 'cr-4':
      return homepage

    // ── Service pages ─────────────────────────────────────────────────────────
    case 'aeo-1': case 'aeo-4':
    case 'cd-1': case 'cd-3':
    case 'cr-1': case 'cr-3':
    case 'schema-2': case 'schema-4': {
      const candidate =
        servicePages.find(p => !sig(p).hasFAQSection)
        ?? servicePages.find(p => sig(p).wordCount < 400)
        ?? servicePages[0]
      return candidate?.url ?? homepage
    }

    // ── Blog / insight pages ──────────────────────────────────────────────────
    case 'aeo-5':
    case 'cd-2':
    case 'tp-1': case 'tp-2':
      return blogPages[0]?.url ?? servicePages[0]?.url ?? homepage

    // ── Technical: pages actually missing the signal ──────────────────────────
    case 'tech-1':
      return successPages.find(p => !sig(p).title || sig(p).titleLength === 0)?.url ?? homepage
    case 'tech-2':
      return successPages.find(
        p => !sig(p).metaDescription || sig(p).metaDescriptionLength === 0,
      )?.url ?? homepage
    case 'tech-3':
      return successPages.find(p => sig(p).imagesWithoutAlt > 0)?.url ?? homepage

    // ── Schema: pages actually missing the schema ─────────────────────────────
    case 'schema-1':
      return successPages.find(p => !sig(p).hasOrganizationSchema)?.url ?? homepage

    default:
      return homepage
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Adds `affectedUrl` and `pageType` to every ScoringIssue using real scanned
 * page data. Issues whose specific page could not be determined fall back to
 * the homepage or first scanned URL.
 *
 * Safe to call with an empty pages array — issues are returned unchanged.
 */
export function enrichIssuesWithRealUrls(
  categories: CategoryResult[],
  pages: PageScanResult[],
  domain: string,
): CategoryResult[] {
  const successPages = pages.filter(
    p => p.status === 'success' && p.signals,
  )
  if (!successPages.length) return categories

  const fallbackUrl = `https://${normaliseDomain(domain)}`

  return categories.map(cat => ({
    ...cat,
    issues: cat.issues.map(issue => {
      const url  = findBestUrl(issue.id, successPages, fallbackUrl)
      const page = successPages.find(p => p.url === url)
      const type = page ? detectPageType(page.url, page.signals) : 'unknown'
      return { ...issue, affectedUrl: url, pageType: type } as ScoringIssue
    }),
  }))
}

/**
 * Produces a ranked list of scanned pages by issue severity using already-
 * enriched categories (issues with affectedUrl set).  Pages are sorted by
 * critical count desc → high count desc → total issue count desc.
 */
export function computePagePriorities(
  enrichedCategories: CategoryResult[],
  pages: PageScanResult[],
): PagePriority[] {
  // Group issues by affectedUrl
  const byUrl = new Map<string, Array<{ id: string; title: string; impact: ImpactLevel; effort: EffortLevel }>>()

  for (const cat of enrichedCategories) {
    for (const issue of cat.issues) {
      if (!issue.affectedUrl) continue
      const key = issue.affectedUrl
      if (!byUrl.has(key)) byUrl.set(key, [])
      byUrl.get(key)!.push({
        id: issue.id, title: issue.title, impact: issue.impact, effort: issue.effort,
      })
    }
  }

  if (!byUrl.size) return []

  const result: PagePriority[] = []

  for (const [url, issues] of Array.from(byUrl.entries())) {
    const matchedPage = pages.find(p => p.url === url)
    const pageType = matchedPage
      ? detectPageType(matchedPage.url, matchedPage.signals)
      : 'unknown'
    const pageTitle = matchedPage ? getPageTitle(matchedPage) : url

    result.push({
      url,
      pageTitle,
      pageType,
      criticalCount: issues.filter((i: { impact: ImpactLevel }) => i.impact === 'critical').length,
      highCount:     issues.filter((i: { impact: ImpactLevel }) => i.impact === 'high').length,
      issueCount:    issues.length,
      issues,
    })
  }

  return result.sort((a, b) => {
    if (b.criticalCount !== a.criticalCount) return b.criticalCount - a.criticalCount
    if (b.highCount     !== a.highCount)     return b.highCount     - a.highCount
    return b.issueCount - a.issueCount
  })
}
