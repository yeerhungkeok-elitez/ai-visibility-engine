export interface ExtractedWebsiteData {
  url: string
  domain: string
  crawledAt: string

  // Entity
  brandName: string
  hasAboutPage: boolean
  hasTeamPage: boolean
  hasGoogleKnowledgePanel: boolean
  hasWikipediaPage: boolean
  hasWikidataEntry: boolean
  linkedInUrl: string | null
  crunchbaseUrl: string | null
  socialProfiles: string[]
  napConsistencyPct: number

  // AEO content structure
  totalPages: number
  questionHeadings: number
  totalH2Headings: number
  hasFaqPage: boolean
  faqItemCount: number
  hasGlossaryPage: boolean
  conversationalScore: number
  featuredSnippetTargets: number

  // GEO authority
  domainAuthority: number
  referringDomains: number
  backlinks: number
  pressmentions: number
  expertBylines: boolean
  industryAwards: number
  academicCitations: number

  // Technical
  hasHttps: boolean
  hasSitemap: boolean
  hasRobotsTxt: boolean
  lcp: number
  fid: number
  cls: number
  mobileFriendly: boolean
  pageSpeedScore: number
  brokenLinks: number
  hasCanonicalTags: boolean
  hasMetaTags: boolean

  // Schema
  hasOrganizationSchema: boolean
  hasWebSiteSchema: boolean
  hasBreadcrumbSchema: boolean
  hasFaqSchema: boolean
  hasHowToSchema: boolean
  hasArticleSchema: boolean
  hasPersonSchema: boolean
  hasReviewSchema: boolean
  hasProductSchema: boolean
  hasSiteLinksSearchBox: boolean

  // Content depth
  averageWordCount: number
  longestPageWords: number
  pagesAbove1000Words: number
  hasOriginalResearch: boolean
  hasExpertContent: boolean
  hasVideoContent: boolean
  hasInfographics: boolean
  internalLinkingScore: number
  contentUpdateFrequency: 'daily' | 'weekly' | 'monthly' | 'rarely'

  // Trust & proof
  hasTestimonials: boolean
  testimonialCount: number
  hasCaseStudies: boolean
  caseStudyCount: number
  hasClientLogos: boolean
  hasAwards: boolean
  hasMediaCoverage: boolean
  hasPrivacyPolicy: boolean
  hasCookiePolicy: boolean
  hasSecurityPage: boolean
  trustBadges: number

  // Off-site
  hasGoogleBusinessProfile: boolean
  directoryListings: number
  citationCount: number
  reviewPlatforms: string[]
  averageRating: number
  totalReviews: number

  // Conversion
  hasPrimaryCTA: boolean
  ctaAboveFold: boolean
  hasContactPage: boolean
  hasContactForm: boolean
  hasPricingPage: boolean
  hasFreeTrial: boolean
  hasDemoRequest: boolean
  hasLiveChat: boolean
  hasExitIntent: boolean
  hasNewsletterSignup: boolean
  loadTimeSeconds: number
}

// Mock data representing a typical mid-stage SaaS company website
export const mockWebsiteData: ExtractedWebsiteData = {
  url: 'https://acme-saas.com',
  domain: 'acme-saas.com',
  crawledAt: new Date().toISOString(),

  // Entity — some signals exist, many AI-trust markers missing
  brandName: 'Acme SaaS',
  hasAboutPage: true,
  hasTeamPage: false,
  hasGoogleKnowledgePanel: false,
  hasWikipediaPage: false,
  hasWikidataEntry: false,
  linkedInUrl: 'https://linkedin.com/company/acme-saas',
  crunchbaseUrl: null,
  socialProfiles: ['twitter', 'linkedin'],
  napConsistencyPct: 62,

  // AEO — mostly declarative content, not conversational
  totalPages: 52,
  questionHeadings: 5,
  totalH2Headings: 148,
  hasFaqPage: false,
  faqItemCount: 0,
  hasGlossaryPage: false,
  conversationalScore: 30,
  featuredSnippetTargets: 3,

  // GEO — decent domain authority, thin off-site presence
  domainAuthority: 36,
  referringDomains: 74,
  backlinks: 438,
  pressmentions: 4,
  expertBylines: false,
  industryAwards: 0,
  academicCitations: 0,

  // Technical — HTTPS/sitemap good, CWV issues
  hasHttps: true,
  hasSitemap: true,
  hasRobotsTxt: true,
  lcp: 3.9,
  fid: 42,
  cls: 0.19,
  mobileFriendly: true,
  pageSpeedScore: 59,
  brokenLinks: 5,
  hasCanonicalTags: true,
  hasMetaTags: true,

  // Schema — bare minimum only
  hasOrganizationSchema: true,
  hasWebSiteSchema: true,
  hasBreadcrumbSchema: true,
  hasFaqSchema: false,
  hasHowToSchema: false,
  hasArticleSchema: false,
  hasPersonSchema: false,
  hasReviewSchema: false,
  hasProductSchema: false,
  hasSiteLinksSearchBox: false,

  // Content — thin pages, no research or expert depth
  averageWordCount: 660,
  longestPageWords: 2200,
  pagesAbove1000Words: 7,
  hasOriginalResearch: false,
  hasExpertContent: false,
  hasVideoContent: true,
  hasInfographics: false,
  internalLinkingScore: 52,
  contentUpdateFrequency: 'monthly',

  // Trust — testimonials but no case studies or credibility proof
  hasTestimonials: true,
  testimonialCount: 14,
  hasCaseStudies: false,
  caseStudyCount: 0,
  hasClientLogos: true,
  hasAwards: false,
  hasMediaCoverage: false,
  hasPrivacyPolicy: true,
  hasCookiePolicy: true,
  hasSecurityPage: false,
  trustBadges: 2,

  // Off-site — few directories, inconsistent NAP
  hasGoogleBusinessProfile: false,
  directoryListings: 9,
  citationCount: 26,
  reviewPlatforms: ['g2'],
  averageRating: 4.3,
  totalReviews: 38,

  // Conversion — solid CTAs, missing live engagement features
  hasPrimaryCTA: true,
  ctaAboveFold: true,
  hasContactPage: true,
  hasContactForm: true,
  hasPricingPage: true,
  hasFreeTrial: true,
  hasDemoRequest: false,
  hasLiveChat: false,
  hasExitIntent: false,
  hasNewsletterSignup: true,
  loadTimeSeconds: 3.3,
}

// Returns mock data with minor deterministic variation per domain
export function getMockDataForDomain(domain: string): ExtractedWebsiteData {
  return { ...mockWebsiteData, url: `https://${domain}`, domain, crawledAt: new Date().toISOString() }
}
