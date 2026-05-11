import type { ScanSignals } from './types'
import type { ExtractedWebsiteData } from '@/lib/auditEngine/websiteData'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pathSet(links: string[], origin: string): Set<string> {
  const paths = new Set<string>()
  for (const l of links) {
    try { paths.add(new URL(l, origin).pathname.toLowerCase()) } catch {}
  }
  return paths
}

function hasPath(paths: Set<string>, keywords: string[]): boolean {
  return Array.from(paths).some(p => keywords.some(k => p.includes(k)))
}

function externalHostSet(links: string[]): Set<string> {
  const hosts = new Set<string>()
  for (const l of links) {
    try { hosts.add(new URL(l).hostname.toLowerCase()) } catch {}
  }
  return hosts
}

function hasExternalHost(hosts: Set<string>, keywords: string[]): boolean {
  return Array.from(hosts).some(h => keywords.some(k => h.includes(k)))
}

const QUESTION_RE = /^(who|what|how|why|when|where|is|are|does|do|can|should|which|what's|how's|am\s|will\s)/i

// ─── Main mapper ──────────────────────────────────────────────────────────────

export function scanToWebsiteData(
  signals: ScanSignals,
  companyName: string,
): ExtractedWebsiteData {
  const origin = (() => { try { return new URL(signals.url).origin } catch { return signals.url } })()
  const domain = (() => { try { return new URL(signals.url).hostname.replace(/^www\./, '') } catch { return signals.url } })()

  const paths = pathSet(signals.internalLinks, origin)
  const extHosts = externalHostSet(signals.externalLinks)

  // ─── Entity clarity signals ─────────────────────────────────────────────────
  const hasAboutPage = hasPath(paths, ['/about', '/about-us', '/company', '/who-we-are', '/our-story'])
  const hasTeamPage  = hasPath(paths, ['/team', '/people', '/leadership', '/our-team', '/staff'])

  const linkedInUrl = signals.externalLinks.find(l => l.includes('linkedin.com/company')) ?? null
  const crunchbaseUrl = signals.externalLinks.find(l => l.includes('crunchbase.com')) ?? null

  const socialProfiles: string[] = []
  if (linkedInUrl) socialProfiles.push('linkedin')
  if (hasExternalHost(extHosts, ['twitter.com', 'x.com'])) socialProfiles.push('twitter')
  if (hasExternalHost(extHosts, ['facebook.com'])) socialProfiles.push('facebook')
  if (hasExternalHost(extHosts, ['instagram.com'])) socialProfiles.push('instagram')
  if (hasExternalHost(extHosts, ['youtube.com'])) socialProfiles.push('youtube')

  // ─── AEO content structure ─────────────────────────────────────────────────
  const allHeadings = [...signals.h2Tags, ...signals.h3Tags]
  const questionHeadings = allHeadings.filter(h => QUESTION_RE.test(h.trim())).length
  const hasFaqPage = hasPath(paths, ['/faq', '/faqs', '/frequently-asked', '/questions', '/help/faq'])
  const hasGlossaryPage = hasPath(paths, ['/glossary', '/dictionary', '/terms'])

  const conversationalScore = signals.hasFAQSection
    ? Math.min(80, 30 + questionHeadings * 8)
    : Math.min(50, questionHeadings * 8)

  // ─── GEO authority ─────────────────────────────────────────────────────────
  const pressHosts = ['forbes.com', 'techcrunch.com', 'bloomberg.com', 'reuters.com',
    'businesstimes.com', 'straitstimes.com', 'cnbc.com', 'inc.com', 'entrepreneur.com',
    'thestreet.com', 'businessinsider.com', 'ft.com', 'wsj.com']
  const pressMentions = hasExternalHost(extHosts, pressHosts) ? 2 : 0

  // ─── Technical SEO ─────────────────────────────────────────────────────────
  const isBlocked = signals.robotsMeta
    ? /noindex|none/i.test(signals.robotsMeta)
    : false

  // hasMetaTags: true only when BOTH title AND meta description exist
  const hasMetaTags = !!signals.title && !!signals.metaDescription

  // ─── Schema readiness ─────────────────────────────────────────────────────
  const { schemaTypes } = signals
  const hasWebSite      = schemaTypes.some(t => /WebSite/i.test(t))
  const hasBreadcrumb   = schemaTypes.some(t => /BreadcrumbList/i.test(t))
  const hasHowTo        = schemaTypes.some(t => /HowTo/i.test(t))
  const hasArticle      = schemaTypes.some(t => /Article|BlogPosting|NewsArticle/i.test(t))
  const hasPerson       = schemaTypes.some(t => /Person/i.test(t))
  const hasReview       = schemaTypes.some(t => /Review|AggregateRating/i.test(t))
  const hasProduct      = schemaTypes.some(t => /Product/i.test(t))
  const hasSearchAction = schemaTypes.some(t => /SearchAction/i.test(t))

  // ─── Content depth ─────────────────────────────────────────────────────────
  const lowerBody = signals.bodyText.toLowerCase()
  const hasOriginalResearch = /\b(study|research|survey|data shows|our report|whitepaper|findings)\b/.test(lowerBody)
  const hasExpertContent    = hasPerson || signals.trustSignals.includes('Certification mentioned')
  const hasInfographics     = signals.imageCount >= 4

  const internalLinkScore = Math.min(100, signals.internalLinkCount * 6 + 10)

  // ─── Trust & proof ─────────────────────────────────────────────────────────
  const hasTestimonials   = signals.trustSignals.includes('Social proof present')
  const hasCaseStudies    = signals.trustSignals.includes('Case studies present')
  const hasClientLogos    = signals.trustSignals.includes('Trust/partners mentioned')
  const hasAwards         = signals.trustSignals.includes('Awards mentioned')
  const hasMediaCoverage  = signals.trustSignals.includes('Press mentions')
  const hasPrivacyPolicy  = hasPath(paths, ['/privacy', '/privacy-policy', '/legal/privacy'])
  const hasCookiePolicy   = /cookie/i.test(signals.bodyText)
  const hasSecurityPage   = hasPath(paths, ['/security', '/trust', '/compliance'])

  // ─── Off-site ──────────────────────────────────────────────────────────────
  const reviewPlatforms: string[] = []
  if (hasExternalHost(extHosts, ['g2.com']))           reviewPlatforms.push('G2')
  if (hasExternalHost(extHosts, ['capterra.com']))     reviewPlatforms.push('Capterra')
  if (hasExternalHost(extHosts, ['trustpilot.com']))   reviewPlatforms.push('Trustpilot')
  if (hasExternalHost(extHosts, ['clutch.co']))        reviewPlatforms.push('Clutch')
  if (hasExternalHost(extHosts, ['producthunt.com'])) reviewPlatforms.push('Product Hunt')

  // ─── Conversion ────────────────────────────────────────────────────────────
  const hasContactPage  = hasPath(paths, ['/contact', '/contact-us', '/get-in-touch', '/reach-us'])
  const hasPricingPage  = hasPath(paths, ['/pricing', '/plans', '/packages', '/cost'])
  const hasFreeTrial    = /free trial|try free|start free|free plan/i.test(signals.bodyText)
  const hasDemoRequest  = /book a demo|request a demo|schedule a demo|demo/i.test(signals.bodyText)
  const hasNewsletter   = /subscribe|newsletter|email updates/i.test(signals.bodyText)
  const hasLiveChat     = /intercom|drift|livechat|tawk\.to|crisp\.chat|freshchat|zendesk chat/i.test(signals.bodyText)

  // ─── Assemble ExtractedWebsiteData ─────────────────────────────────────────
  return {
    url: signals.url,
    domain,
    crawledAt: signals.scannedAt,

    // Entity
    brandName:                companyName,
    hasAboutPage,
    hasTeamPage,
    hasGoogleKnowledgePanel:  false,   // unknowable from HTML
    hasWikipediaPage:         hasExternalHost(extHosts, ['wikipedia.org']),
    hasWikidataEntry:         false,   // unknowable
    linkedInUrl,
    crunchbaseUrl,
    socialProfiles,
    napConsistencyPct:        signals.hasContactInfo ? 60 : 30,

    // AEO
    totalPages:             1,           // homepage-only scan
    questionHeadings,
    totalH2Headings:        signals.h2Tags.length,
    hasFaqPage,
    faqItemCount:           signals.hasFAQSection ? 5 : 0,
    hasGlossaryPage,
    conversationalScore,
    featuredSnippetTargets: questionHeadings,

    // GEO authority — unknowable fields get realistic conservative defaults
    domainAuthority:    25,
    referringDomains:   30,
    backlinks:          80,
    pressmentions:      pressMentions,
    expertBylines:      hasExpertContent,
    industryAwards:     hasAwards ? 1 : 0,
    academicCitations:  0,

    // Technical SEO
    hasHttps:        signals.hasSSL,
    hasSitemap:      false,           // can't verify from homepage alone
    hasRobotsTxt:    !isBlocked,
    lcp:             3.5,             // neutral default — scanner can't measure CWV
    fid:             50,
    cls:             0.15,
    mobileFriendly:  true,
    pageSpeedScore:  65,
    brokenLinks:     0,
    hasCanonicalTags: signals.canonicalUrl !== null,
    hasMetaTags,

    // Schema
    hasOrganizationSchema: signals.hasOrganizationSchema,
    hasWebSiteSchema:      hasWebSite,
    hasBreadcrumbSchema:   hasBreadcrumb,
    hasFaqSchema:          signals.hasFAQSchema,
    hasHowToSchema:        hasHowTo,
    hasArticleSchema:      hasArticle,
    hasPersonSchema:       hasPerson,
    hasReviewSchema:       hasReview,
    hasProductSchema:      hasProduct || signals.hasServiceSchema,
    hasSiteLinksSearchBox: hasSearchAction,

    // Content depth
    averageWordCount:       signals.wordCount,
    longestPageWords:       signals.wordCount,
    pagesAbove1000Words:    signals.wordCount > 1000 ? 1 : 0,
    hasOriginalResearch,
    hasExpertContent,
    hasVideoContent:        signals.hasVideo,
    hasInfographics,
    internalLinkingScore:   internalLinkScore,
    contentUpdateFrequency: 'monthly',

    // Trust & proof
    hasTestimonials,
    testimonialCount:  hasTestimonials ? 5 : 0,
    hasCaseStudies,
    caseStudyCount:    hasCaseStudies ? 1 : 0,
    hasClientLogos,
    hasAwards,
    hasMediaCoverage,
    hasPrivacyPolicy,
    hasCookiePolicy,
    hasSecurityPage,
    trustBadges:       signals.trustSignals.length,

    // Off-site
    hasGoogleBusinessProfile: false,   // unknowable from HTML
    directoryListings:        5,       // neutral default
    citationCount:            20,      // neutral default
    reviewPlatforms,
    averageRating:            0,
    totalReviews:             0,

    // Conversion
    hasPrimaryCTA:     signals.hasCTA,
    ctaAboveFold:      signals.hasCTA,
    hasContactPage,
    hasContactForm:    signals.hasContactInfo,
    hasPricingPage,
    hasFreeTrial,
    hasDemoRequest,
    hasLiveChat,
    hasExitIntent:     false,
    hasNewsletterSignup: hasNewsletter,
    loadTimeSeconds:   3.0,
  }
}
