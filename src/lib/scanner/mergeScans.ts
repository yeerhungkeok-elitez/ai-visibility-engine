import type { ScanSignals, PageScanResult } from './types'
import type { ExtractedWebsiteData } from '@/lib/auditEngine/websiteData'

const QUESTION_RE =
  /^(who|what|how|why|when|where|is|are|does|do|can|should|which|what's|how's|am\s|will\s)/i

/**
 * Merges scan results from 1–8 pages into a single ExtractedWebsiteData
 * suitable for the existing 9-category audit engine.
 *
 * Uses union for booleans (true if ANY page has it), averages for word counts,
 * and deduplication for links/schema/trust signals.
 */
export function mergeScans(
  pages: PageScanResult[],
  companyName: string,
): ExtractedWebsiteData {
  const ok = pages.filter(
    (p): p is PageScanResult & { signals: ScanSignals } =>
      p.status === 'success' && p.signals !== undefined,
  )
  if (ok.length === 0) throw new Error('No pages scanned successfully')

  const all = ok.map(p => p.signals)
  const homepage = all[0]

  let origin = homepage.url
  let domain = homepage.url
  try { origin = new URL(homepage.url).origin } catch {}
  try { domain = new URL(homepage.url).hostname.replace(/^www\./, '') } catch {}

  // ── Aggregated collections ─────────────────────────────────────────────────
  const allInternalLinks = Array.from(new Set(all.flatMap(s => s.internalLinks)))
  const allExternalLinks = Array.from(new Set(all.flatMap(s => s.externalLinks)))
  const allSchemaTypes  = Array.from(new Set(all.flatMap(s => s.schemaTypes)))
  const allTrustSignals = Array.from(new Set(all.flatMap(s => s.trustSignals)))
  const allH2Tags = Array.from(new Set(all.flatMap(s => s.h2Tags)))
  const allH3Tags = Array.from(new Set(all.flatMap(s => s.h3Tags)))
  const allBodyText = all.map(s => s.bodyText).join(' ')

  const wordCounts   = all.map(s => s.wordCount)
  const avgWordCount = Math.round(wordCounts.reduce((a, b) => a + b, 0) / wordCounts.length)
  const maxWordCount = Math.max(...wordCounts)
  const pagesAbove1000 = wordCounts.filter(w => w > 1000).length
  const totalImages = all.reduce((s, p) => s + p.imageCount, 0)

  // ── Boolean unions ─────────────────────────────────────────────────────────
  const hasAnyFAQ       = all.some(s => s.hasFAQSection)
  const hasAnyFAQSchema = all.some(s => s.hasFAQSchema)
  const hasAnyOrg       = all.some(s => s.hasOrganizationSchema)
  const hasAnyService   = all.some(s => s.hasServiceSchema)
  const hasAnyCTA       = all.some(s => s.hasCTA)
  const hasAnyContact   = all.some(s => s.hasContactInfo)
  const hasAnyVideo     = all.some(s => s.hasVideo)

  const questionHeadings =
    [...allH2Tags, ...allH3Tags].filter(h => QUESTION_RE.test(h.trim())).length

  // ── Path / host lookup helpers ─────────────────────────────────────────────
  const paths = new Set<string>()
  for (const p of pages) { try { paths.add(new URL(p.url).pathname.toLowerCase()) } catch {} }
  for (const l of allInternalLinks) {
    try { paths.add(new URL(l, origin).pathname.toLowerCase()) } catch {}
  }
  function hasPath(kws: string[]) {
    return Array.from(paths).some(p => kws.some(k => p.includes(k)))
  }

  const extHosts = new Set<string>()
  for (const l of allExternalLinks) { try { extHosts.add(new URL(l).hostname.toLowerCase()) } catch {} }
  function hasExtHost(kws: string[]) {
    return Array.from(extHosts).some(h => kws.some(k => h.includes(k)))
  }
  function hasSchema(re: RegExp) { return allSchemaTypes.some(t => re.test(t)) }

  // ── Entity ─────────────────────────────────────────────────────────────────
  const hasAboutPage = hasPath(['/about', '/about-us', '/company', '/who-we-are', '/our-story'])
  const hasTeamPage  = hasPath(['/team', '/people', '/leadership', '/our-team', '/staff'])
  const linkedInUrl  = allExternalLinks.find(l => l.includes('linkedin.com/company')) ?? null
  const crunchbaseUrl = allExternalLinks.find(l => l.includes('crunchbase.com')) ?? null

  const socialProfiles: string[] = []
  if (linkedInUrl) socialProfiles.push('linkedin')
  if (hasExtHost(['twitter.com', 'x.com']))  socialProfiles.push('twitter')
  if (hasExtHost(['facebook.com']))           socialProfiles.push('facebook')
  if (hasExtHost(['instagram.com']))          socialProfiles.push('instagram')
  if (hasExtHost(['youtube.com']))            socialProfiles.push('youtube')

  // ── AEO ────────────────────────────────────────────────────────────────────
  const hasFaqPage = hasPath(['/faq', '/faqs', '/frequently-asked', '/questions', '/help/faq'])
    || hasAnyFAQ
  const hasGlossaryPage = hasPath(['/glossary', '/dictionary', '/terms'])
  const conversationalScore = (hasAnyFAQSchema || hasAnyFAQ)
    ? Math.min(85, 35 + questionHeadings * 6)
    : Math.min(55, questionHeadings * 6)

  // ── GEO ────────────────────────────────────────────────────────────────────
  const pressHosts = [
    'forbes.com', 'techcrunch.com', 'bloomberg.com', 'reuters.com',
    'businesstimes.com', 'straitstimes.com', 'cnbc.com', 'inc.com',
    'entrepreneur.com', 'businessinsider.com', 'ft.com', 'wsj.com',
  ]
  const pressMentions = hasExtHost(pressHosts) ? 2 : 0

  // ── Technical ──────────────────────────────────────────────────────────────
  const hasMetaTags = !!homepage.title && !!homepage.metaDescription
  const isBlocked   = homepage.robotsMeta ? /noindex|none/i.test(homepage.robotsMeta) : false

  // ── Trust ──────────────────────────────────────────────────────────────────
  const hasTestimonials = allTrustSignals.includes('Social proof present')
  const hasCaseStudies  = allTrustSignals.includes('Case studies present')
  const hasClientLogos  = allTrustSignals.includes('Trust/partners mentioned')
  const hasAwards       = allTrustSignals.includes('Awards mentioned')
  const hasMediaCoverage = allTrustSignals.includes('Press mentions')
  const hasPrivacyPolicy = hasPath(['/privacy', '/privacy-policy', '/legal/privacy'])
  const hasCookiePolicy  = /cookie/i.test(allBodyText)
  const hasSecurityPage  = hasPath(['/security', '/trust', '/compliance'])

  // ── Off-site ───────────────────────────────────────────────────────────────
  const reviewPlatforms: string[] = []
  if (hasExtHost(['g2.com']))           reviewPlatforms.push('G2')
  if (hasExtHost(['capterra.com']))     reviewPlatforms.push('Capterra')
  if (hasExtHost(['trustpilot.com']))   reviewPlatforms.push('Trustpilot')
  if (hasExtHost(['clutch.co']))        reviewPlatforms.push('Clutch')
  if (hasExtHost(['producthunt.com'])) reviewPlatforms.push('Product Hunt')

  // ── Conversion ─────────────────────────────────────────────────────────────
  const hasContactPage = hasPath(['/contact', '/contact-us', '/get-in-touch', '/reach-us'])
  const hasPricingPage = hasPath(['/pricing', '/plans', '/packages', '/cost'])
  const lowerBody = allBodyText.toLowerCase()
  const hasFreeTrial   = /free trial|try free|start free|free plan/i.test(allBodyText)
  const hasDemoRequest = /book a demo|request a demo|schedule a demo|demo/i.test(allBodyText)
  const hasNewsletter  = /subscribe|newsletter|email updates/i.test(allBodyText)
  const hasLiveChat    = /intercom|drift|livechat|tawk\.to|crisp\.chat|freshchat|zendesk chat/i.test(allBodyText)
  const hasExpertContent   = hasSchema(/Person/i) || allTrustSignals.includes('Certification mentioned')
  const hasOriginalResearch = /\b(study|research|survey|data shows|our report|whitepaper|findings)\b/.test(lowerBody)
  const internalLinkScore  = Math.min(100, allInternalLinks.length * 2 + 10)

  return {
    url: homepage.url,
    domain,
    crawledAt: homepage.scannedAt,

    brandName: companyName,
    hasAboutPage,
    hasTeamPage,
    hasGoogleKnowledgePanel: false,
    hasWikipediaPage: hasExtHost(['wikipedia.org']),
    hasWikidataEntry: false,
    linkedInUrl,
    crunchbaseUrl,
    socialProfiles,
    napConsistencyPct: hasAnyContact ? 70 : 30,

    totalPages: ok.length,
    questionHeadings,
    totalH2Headings: allH2Tags.length,
    hasFaqPage,
    faqItemCount: hasAnyFAQSchema ? 6 : hasAnyFAQ ? 3 : 0,
    hasGlossaryPage,
    conversationalScore,
    featuredSnippetTargets: questionHeadings,

    domainAuthority: 30,
    referringDomains: 40,
    backlinks: 100,
    pressmentions: pressMentions,
    expertBylines: hasExpertContent,
    industryAwards: hasAwards ? 1 : 0,
    academicCitations: 0,

    hasHttps: homepage.hasSSL,
    hasSitemap: false,
    hasRobotsTxt: !isBlocked,
    lcp: 3.0,
    fid: 45,
    cls: 0.12,
    mobileFriendly: true,
    pageSpeedScore: 68,
    brokenLinks: 0,
    hasCanonicalTags: homepage.canonicalUrl !== null,
    hasMetaTags,

    hasOrganizationSchema: hasAnyOrg,
    hasWebSiteSchema:      hasSchema(/WebSite/i),
    hasBreadcrumbSchema:   hasSchema(/BreadcrumbList/i),
    hasFaqSchema:          hasAnyFAQSchema,
    hasHowToSchema:        hasSchema(/HowTo/i),
    hasArticleSchema:      hasSchema(/Article|BlogPosting|NewsArticle/i),
    hasPersonSchema:       hasSchema(/Person/i),
    hasReviewSchema:       hasSchema(/Review|AggregateRating/i),
    hasProductSchema:      hasSchema(/Product/i) || hasAnyService,
    hasSiteLinksSearchBox: hasSchema(/SearchAction/i),

    averageWordCount: avgWordCount,
    longestPageWords: maxWordCount,
    pagesAbove1000Words: pagesAbove1000,
    hasOriginalResearch,
    hasExpertContent,
    hasVideoContent: hasAnyVideo,
    hasInfographics: totalImages >= 4,
    internalLinkingScore: internalLinkScore,
    contentUpdateFrequency: 'monthly',

    hasTestimonials,
    testimonialCount: hasTestimonials ? 5 : 0,
    hasCaseStudies,
    caseStudyCount: hasCaseStudies ? 1 : 0,
    hasClientLogos,
    hasAwards,
    hasMediaCoverage,
    hasPrivacyPolicy,
    hasCookiePolicy,
    hasSecurityPage,
    trustBadges: allTrustSignals.length,

    hasGoogleBusinessProfile: false,
    directoryListings: 6,
    citationCount: 25,
    reviewPlatforms,
    averageRating: 0,
    totalReviews: 0,

    hasPrimaryCTA: hasAnyCTA,
    ctaAboveFold: homepage.hasCTA,
    hasContactPage,
    hasContactForm: hasAnyContact,
    hasPricingPage,
    hasFreeTrial,
    hasDemoRequest,
    hasLiveChat,
    hasExitIntent: false,
    hasNewsletterSignup: hasNewsletter,
    loadTimeSeconds: 2.8,
  }
}
