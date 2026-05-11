import type { CompanyProfile, ScoringIssue } from '@/types'
import type { PageScanResult, ScanSignals } from '@/lib/scanner/types'
import type { ExtractedWebsiteData } from '@/lib/auditEngine/websiteData'
import { getAffectedUrl } from '@/lib/auditEngine/issueContext'

// ─── Public types ─────────────────────────────────────────────────────────────

export type FixContentType = 'text' | 'html' | 'json' | 'markdown'

export interface FixOutput {
  id: string
  label: string
  description: string
  content: string
  type: FixContentType
  implementationNotes: string
}

export interface FixGroup {
  id: string
  label: string
  icon: string
  fixes: FixOutput[]
}

export interface GeneratedFixes {
  issueTitle?: string
  companyName: string
  affectedUrl: string
  groups: FixGroup[]
}

export interface ScanContext {
  pages: PageScanResult[]
  siteData: ExtractedWebsiteData | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function findPageForUrl(url: string, pages: PageScanResult[]): ScanSignals | undefined {
  const clean = (u: string) => u.replace(/\/$/, '').toLowerCase()
  const target = clean(url)
  const exact = pages.find(p => p.status === 'success' && p.signals && clean(p.url) === target)
  if (exact) return exact.signals
  try {
    const tp = new URL(url).pathname.replace(/\/$/, '') || '/'
    const byPath = pages.find(p => {
      if (!p.signals) return false
      try { return (new URL(p.url).pathname.replace(/\/$/, '') || '/') === tp } catch { return false }
    })
    return byPath?.signals
  } catch {}
}

function detectLocation(page?: ScanSignals): string {
  if (!page) return ''
  const text = [page.bodyText, ...page.h1Tags, ...page.h2Tags].join(' ').toLowerCase()
  const map: [string, string][] = [
    ['singapore', 'Singapore'], ['malaysia', 'Malaysia'], ['indonesia', 'Indonesia'],
    ['australia', 'Australia'], ['new zealand', 'New Zealand'], ['hong kong', 'Hong Kong'],
    ['united kingdom', 'the UK'], [' uk ', 'the UK'], ['united states', 'the US'],
    [' usa ', 'the US'], ['india', 'India'], ['philippines', 'the Philippines'],
    ['thailand', 'Thailand'], ['vietnam', 'Vietnam'],
  ]
  for (const [key, val] of map) if (text.includes(key)) return val
  return ''
}

function cap(s: string): string { return s.replace(/\b\w/g, c => c.toUpperCase()) }
function cleanUrl(website: string): string {
  return (website.startsWith('http') ? website : `https://${website}`).replace(/\/$/, '')
}
function fillPlaceholders(text: string, name: string): string {
  return text.replace(/\[COMPANY\]/g, name)
}
function charBar(n: number, max: number, target: number): string {
  const over = n > max ? ` ⚠ ${n - max} chars over limit` : n > target ? ' ✓ good length' : ' (short — can be longer)'
  return `${n} chars${over}`
}

function getCtx(industry: string): IndustryMeta {
  return INDUSTRY[industry] ?? INDUSTRY.other
}

// ─── Industry context (unchanged from original) ───────────────────────────────

interface IndustryMeta {
  category: string
  primaryKeyword: string
  serviceType: string
  audienceLong: string
  audienceShort: string
  verb: string
  outcome: string
  painPoint: string
  features: [string, string, string]
  integrations: string
  hashtags: string[]
  schemaType: string
  faqPairs: [string, string][]
}

const INDUSTRY: Record<string, IndustryMeta> = {
  technology: {
    category: 'SaaS & Technology',
    primaryKeyword: 'SaaS platform',
    serviceType: 'SoftwareApplication',
    audienceLong: 'modern teams and growing businesses',
    audienceShort: 'growing teams',
    verb: 'automate workflows and scale operations',
    outcome: 'reduce manual work by 40%',
    painPoint: 'scattered tools slowing your team down',
    features: ['workflow automation', 'team collaboration hub', 'real-time analytics'],
    integrations: 'Slack, Google Workspace, Zapier, and 100+ tools',
    hashtags: ['SaaS', 'Productivity', 'WorkflowAutomation', 'TechStartup', 'BusinessSoftware'],
    schemaType: 'SoftwareApplication',
    faqPairs: [
      ['What is [COMPANY]?', '[COMPANY] is a SaaS platform that helps modern teams and growing businesses automate workflows and scale operations. [ADD: 1-2 sentences describing your unique approach or core differentiator].'],
      ['How does [COMPANY] work?', '[COMPANY] connects your team\'s tools and processes in one centralised platform. [ADD: Describe your core workflow or product experience in 2 sentences]. Most teams are fully set up within 30 minutes.'],
      ['Who is [COMPANY] designed for?', '[COMPANY] is built for [ADD: target team size] in [ADD: target industry or use case]. It\'s particularly popular with [ADD: specific role or persona] who need to [ADD: core outcome].'],
      ['How much does [COMPANY] cost?', '[COMPANY] offers a free 14-day trial, with paid plans starting at [ADD: $X/month]. All plans include [ADD: 2-3 key features]. View full pricing at [URL]/pricing.'],
      ['Is [COMPANY] secure and GDPR compliant?', 'Yes. [COMPANY] uses 256-bit SSL encryption, is hosted on [ADD: AWS/GCP/Azure] with SOC2-compliant infrastructure, and is fully GDPR compliant. Full details at [URL]/security.'],
      ['What integrations does [COMPANY] support?', '[COMPANY] integrates with Slack, Google Workspace, Zapier, and 100+ tools. View all at [URL]/integrations.'],
    ],
  },
  ecommerce: {
    category: 'E-Commerce & Retail', primaryKeyword: 'e-commerce platform', serviceType: 'Service',
    audienceLong: 'online retailers and DTC brands', audienceShort: 'online stores',
    verb: 'increase conversions and grow revenue', outcome: 'increase revenue by 25% in 90 days',
    painPoint: 'poor conversion rates and lost sales',
    features: ['conversion optimisation', 'inventory management', 'customer retention'],
    integrations: 'Shopify, WooCommerce, Stripe, and 50+ payment providers',
    hashtags: ['eCommerce', 'OnlineRetail', 'DTC', 'Shopify', 'RetailTech'],
    schemaType: 'Service',
    faqPairs: [
      ['What is [COMPANY]?', '[COMPANY] is an e-commerce platform that helps online retailers and DTC brands increase conversions and grow revenue.'],
      ['How does [COMPANY] help increase sales?', '[COMPANY] uses [ADD: your approach] to help stores convert more visitors. Results typically appear within [ADD: timeframe].'],
      ['Which platforms does [COMPANY] work with?', '[COMPANY] integrates with Shopify, WooCommerce, BigCommerce, and [ADD: other platforms].'],
      ['How much does [COMPANY] cost?', 'Pricing starts at [ADD: $X/month]. Free trial available at [URL]/pricing.'],
      ['Is [COMPANY] suitable for small shops or enterprise?', '[COMPANY] works for businesses at all stages. View plans at [URL]/pricing.'],
      ['Does [COMPANY] handle payment processing?', '[ADD: Describe your payment approach]. [COMPANY] integrates with Stripe, PayPal, [ADD: other processors].'],
    ],
  },
  healthcare: {
    category: 'Healthcare Technology', primaryKeyword: 'healthcare platform', serviceType: 'Service',
    audienceLong: 'healthcare providers and medical practices', audienceShort: 'healthcare professionals',
    verb: 'improve patient outcomes and reduce administrative burden', outcome: 'reduce admin time by 30%',
    painPoint: 'time-consuming admin reducing quality patient care',
    features: ['patient management', 'appointment scheduling', 'clinical documentation'],
    integrations: 'major EHR systems, billing platforms, and telehealth providers',
    hashtags: ['HealthTech', 'DigitalHealth', 'PatientCare', 'HealthcareIT', 'MedTech'],
    schemaType: 'MedicalBusiness',
    faqPairs: [
      ['What is [COMPANY]?', '[COMPANY] is a healthcare platform that helps medical practices improve patient outcomes and reduce admin overhead.'],
      ['Is [COMPANY] HIPAA compliant?', 'Yes. [COMPANY] is fully HIPAA compliant. All data is stored [ADD: location and security details]. Our compliance documentation is at [URL]/compliance.'],
      ['What EHR systems does [COMPANY] integrate with?', '[COMPANY] integrates with [ADD: EHR systems, e.g., Epic, Cerner]. Setup takes [ADD: time].'],
      ['How does [COMPANY] improve patient satisfaction?', 'Clinical teams using [COMPANY] report [ADD: specific outcome]. [ADD: Case study or testimonial].'],
      ['How long does implementation take?', '[COMPANY] implementation typically takes [ADD: timeframe]. Most practices are operational within [ADD: time].'],
      ['Does [COMPANY] support telehealth?', '[ADD: Yes/No and describe your telehealth capabilities].'],
    ],
  },
  finance: {
    category: 'Financial Technology', primaryKeyword: 'financial management platform', serviceType: 'FinancialService',
    audienceLong: 'finance teams and growing businesses', audienceShort: 'finance professionals',
    verb: 'automate financial reporting and reduce compliance risk', outcome: 'save 10+ hours per week',
    painPoint: 'manual financial processes and compliance complexity',
    features: ['automated reporting', 'compliance management', 'financial forecasting'],
    integrations: 'QuickBooks, Xero, Stripe, major banks, and accounting platforms',
    hashtags: ['FinTech', 'Finance', 'Accounting', 'Compliance', 'FinancialAutomation'],
    schemaType: 'FinancialService',
    faqPairs: [
      ['What is [COMPANY]?', '[COMPANY] is a financial management platform that helps finance teams automate reporting and reduce compliance risk.'],
      ['Is [COMPANY] secure?', 'Yes. [COMPANY] uses bank-grade 256-bit encryption and is SOC2 Type II certified.'],
      ['Which accounting software does [COMPANY] integrate with?', '[COMPANY] integrates with QuickBooks, Xero, [ADD: other platforms].'],
      ['How does [COMPANY] handle compliance?', '[COMPANY] maintains compliance frameworks for [ADD: relevant regulations].'],
      ['Is [COMPANY] suitable for my company size?', '[COMPANY] serves businesses from [ADD: smallest] to enterprise.'],
      ['How long until I see ROI?', 'Most clients see ROI within [ADD: timeframe]. Average savings: [ADD: hours/cost].'],
    ],
  },
  education: {
    category: 'Education Technology', primaryKeyword: 'learning management platform', serviceType: 'Service',
    audienceLong: 'educators, trainers, and learning organisations', audienceShort: 'educators and learners',
    verb: 'improve learning outcomes and boost student engagement', outcome: 'increase completion rates by 45%',
    painPoint: 'low engagement and poor learning retention',
    features: ['interactive course builder', 'progress tracking', 'automated assessments'],
    integrations: 'Zoom, Google Classroom, Slack, and major LMS platforms',
    hashtags: ['EdTech', 'eLearning', 'OnlineEducation', 'LMS', 'EducationTech'],
    schemaType: 'EducationalOrganization',
    faqPairs: [
      ['What is [COMPANY]?', '[COMPANY] is a learning management platform that helps educators improve learning outcomes and increase course completion rates.'],
      ['What content can I create?', '[COMPANY] supports [ADD: content types, e.g., video lessons, quizzes, interactive assessments, live sessions].'],
      ['Does [COMPANY] integrate with Zoom?', 'Yes. [COMPANY] integrates with Zoom, Google Meet, [ADD: other platforms].'],
      ['How does [COMPANY] track learner progress?', '[COMPANY] provides [ADD: analytics dashboard]. Instructors can see [ADD: specific metrics].'],
      ['Is [COMPANY] for corporate training or academic use?', 'Yes, both. [COMPANY] is used by [ADD: types of organizations].'],
      ['How much does [COMPANY] cost?', 'Plans start at [ADD: price]. View pricing at [URL]/pricing.'],
    ],
  },
  marketing: {
    category: 'Marketing Technology', primaryKeyword: 'marketing automation platform', serviceType: 'Service',
    audienceLong: 'marketers, agencies, and growth teams', audienceShort: 'marketing teams',
    verb: 'generate more leads and scale campaign performance', outcome: 'double lead generation',
    painPoint: 'inefficient campaigns wasting budget',
    features: ['campaign automation', 'multi-channel analytics', 'lead scoring'],
    integrations: 'HubSpot, Salesforce, Meta Ads, Google Ads, and 200+ integrations',
    hashtags: ['MarTech', 'MarketingAutomation', 'DigitalMarketing', 'GrowthMarketing', 'LeadGen'],
    schemaType: 'Service',
    faqPairs: [
      ['What is [COMPANY]?', '[COMPANY] is a marketing automation platform that helps growth teams generate more leads and scale campaign performance.'],
      ['How does [COMPANY] generate leads?', '[ADD: Describe your lead generation mechanism]. Customers see an average [ADD: lift] within [ADD: timeframe].'],
      ['What channels does [COMPANY] support?', '[COMPANY] supports [ADD: channels, e.g., email, SMS, social, paid ads].'],
      ['Does [COMPANY] integrate with my CRM?', 'Yes. [COMPANY] integrates with HubSpot, Salesforce, [ADD: other CRMs].'],
      ['How does [COMPANY] measure ROI?', '[COMPANY] provides [ADD: attribution and reporting]. Track [ADD: key metrics] in real time.'],
      ['How long until I see results?', 'Most customers see [ADD: result] within [ADD: timeframe].'],
    ],
  },
  legal: {
    category: 'Legal Technology', primaryKeyword: 'legal management platform', serviceType: 'LegalService',
    audienceLong: 'law firms, legal departments, and legal professionals', audienceShort: 'legal professionals',
    verb: 'streamline case management and reduce non-billable hours', outcome: 'reduce non-billable hours by 35%',
    painPoint: 'time-consuming document management and administrative overhead',
    features: ['matter management', 'document automation', 'time tracking & billing'],
    integrations: 'Microsoft 365, DocuSign, court filing systems, and legal research tools',
    hashtags: ['LegalTech', 'LawFirm', 'LegalInnovation', 'PracticeManagement', 'CLM'],
    schemaType: 'LegalService',
    faqPairs: [
      ['What is [COMPANY]?', '[COMPANY] is a legal technology platform that helps law firms streamline case management and reduce non-billable hours.'],
      ['Is [COMPANY] secure for client data?', 'Yes. [COMPANY] uses AES-256 encryption and is ISO 27001 certified.'],
      ['Does [COMPANY] help with billing?', 'Yes. [COMPANY] includes [ADD: billing and time tracking features].'],
      ['Which document types does [COMPANY] support?', '[COMPANY] supports [ADD: document types and formats].'],
      ['Does [COMPANY] integrate with existing systems?', '[COMPANY] integrates with Microsoft 365, DocuSign, [ADD: other systems].'],
      ['Is [COMPANY] for solo practitioners or large firms?', '[COMPANY] serves practices from solo practitioners to Am Law 100 firms.'],
    ],
  },
  'real-estate': {
    category: 'Real Estate Technology', primaryKeyword: 'real estate management platform', serviceType: 'RealEstateAgent',
    audienceLong: 'real estate agents, brokers, and property managers', audienceShort: 'real estate professionals',
    verb: 'close more deals and manage portfolios efficiently', outcome: 'close 20% more deals',
    painPoint: 'manual follow-ups and fragmented property data',
    features: ['property CRM', 'listing management', 'transaction tracking'],
    integrations: 'MLS databases, DocuSign, Zillow, Realtor.com, and CRM platforms',
    hashtags: ['PropTech', 'RealEstate', 'PropertyManagement', 'RealEstateTech', 'RealtorLife'],
    schemaType: 'RealEstateAgent',
    faqPairs: [
      ['What is [COMPANY]?', '[COMPANY] is a real estate technology platform that helps agents close more deals and manage portfolios efficiently.'],
      ['Does [COMPANY] integrate with MLS?', 'Yes. [COMPANY] integrates with [ADD: MLS systems and regional boards].'],
      ['How does [COMPANY] help close more deals?', '[ADD: Describe your mechanism]. [COMPANY] users close an average of [ADD: lift] more transactions per year.'],
      ['Is [COMPANY] for individual agents or brokerages?', 'Yes, both. Agent plans start at [ADD: price], brokerage plans for teams of any size.'],
      ['Does [COMPANY] help with property management?', '[ADD: Describe property management features if available].'],
      ['How long does setup take?', 'Most agents are up and running in [ADD: timeframe].'],
    ],
  },
  other: {
    category: 'Business Services', primaryKeyword: 'business management platform', serviceType: 'Service',
    audienceLong: 'businesses and professional teams', audienceShort: 'growing businesses',
    verb: 'streamline operations and drive growth', outcome: 'save 10+ hours per week',
    painPoint: 'operational inefficiencies slowing your growth',
    features: ['process automation', 'team management', 'performance analytics'],
    integrations: 'popular business tools, CRMs, and productivity platforms',
    hashtags: ['BusinessSoftware', 'Productivity', 'SmallBusiness', 'BusinessGrowth', 'Operations'],
    schemaType: 'Service',
    faqPairs: [
      ['What is [COMPANY]?', '[COMPANY] is a business management platform that helps businesses streamline operations and drive growth.'],
      ['How does [COMPANY] work?', '[COMPANY] [ADD: describe your core mechanism]. Most teams are fully onboarded within [ADD: timeframe].'],
      ['Who is [COMPANY] for?', '[COMPANY] is designed for [ADD: target customer description].'],
      ['How much does [COMPANY] cost?', 'Plans start at [ADD: price]. Free trial available at [URL]/pricing.'],
      ['Is [COMPANY] secure?', 'Yes. [COMPANY] uses industry-standard encryption and [ADD: certifications].'],
      ['What integrations does [COMPANY] support?', '[COMPANY] integrates with [ADD: your key integrations]. View the full list at [URL]/integrations.'],
    ],
  },
}

// ─── Scan-aware generators ────────────────────────────────────────────────────

function genSEOTitle(profile: CompanyProfile, ctx: IndustryMeta, page?: ScanSignals): FixOutput {
  const { companyName } = profile
  const h1 = page?.h1Tags[0]
  const kws = page?.serviceKeywords?.slice(0, 3) ?? []
  const loc = detectLocation(page)

  const topic = h1 ? cap(h1) : `${cap(ctx.primaryKeyword)} for ${cap(ctx.audienceShort)}`
  const kwPhrase = kws.length >= 2 ? cap(kws.slice(0, 2).join(' & ')) : cap(ctx.primaryKeyword)

  const v = [
    `${companyName} | ${topic}`,
    `${kwPhrase} ${loc ? `in ${loc}` : 'Solutions'} | ${companyName}`,
    `${companyName}: ${kwPhrase}${loc ? ` in ${loc}` : ''}`,
  ]

  let body = ''
  if (page) {
    body += `CURRENT STATE\n─────────────────────────────────────────\n`
    body += page.title ? `Title: "${page.title}" (${charBar(page.titleLength, 65, 50)})\n` : `Title: ⚠ MISSING\n`
    body += h1 ? `H1:    "${h1}"\n` : `H1:    ⚠ Missing\n`
    body += kws.length ? `Keywords detected: ${kws.join(', ')}\n` : ''
    body += '\n'
  }

  body += `GENERATED TITLE OPTIONS\n─────────────────────────────────────────\n`
  v.forEach((t, i) => { body += `Option ${['A', 'B', 'C'][i]} (${t.length} chars): ${t}\n` })

  const impl = `WHERE TO ADD:\n• WordPress + Yoast SEO: SEO → Edit snippet → SEO Title field\n• WordPress + RankMath: RankMath meta box → Title\n• Pure HTML: <title>${v[0]}</title> in your <head>\n• Elementor: Settings → Page Settings → SEO Title\n• Webflow: Page settings → SEO → Title tag\n\nKEEP IN MIND:\n• Under 60 characters to avoid truncation in search results\n• Include your primary keyword in the first 30 characters\n• Each page needs a unique title\n• Validate at: https://search.google.com/rich-results`

  body += `\n──────────────────────────────────────────────\n${impl}`

  return { id: 'seo-title', label: 'SEO Page Title', description: page?.title ? `Current title (${page.titleLength} chars) — optimised alternatives generated` : 'No title tag found — 3 AI-optimised options generated', content: body, type: 'text', implementationNotes: impl }
}

function genH1(profile: CompanyProfile, ctx: IndustryMeta, page?: ScanSignals): FixOutput {
  const { companyName } = profile
  const current = page?.h1Tags[0]
  const kws = page?.serviceKeywords?.slice(0, 3) ?? []
  const loc = detectLocation(page)
  const topic = kws.length ? cap(kws.slice(0, 2).join(' & ')) : cap(ctx.primaryKeyword)
  const audience = cap(ctx.audienceShort)

  const v = [
    `${topic} Solutions${loc ? ` in ${loc}` : ''} | ${companyName}`,
    `${topic}${loc ? ` in ${loc}` : ''} for ${audience}`,
    `Expert ${topic} — ${companyName}`,
  ]

  let body = ''
  if (page) {
    body += `CURRENT STATE\n─────────────────────────────────────────\n`
    body += current ? `H1: "${current}" (${current.length} chars)\n` : `H1: ⚠ MISSING — no H1 tag found on this page\n`
    body += page.h2Tags.length ? `H2s found: ${page.h2Tags.slice(0, 3).map(h => `"${h}"`).join(', ')}\n` : ''
    body += kws.length ? `Keywords detected: ${kws.join(', ')}\n` : ''
    body += '\n'
  }

  body += `GENERATED H1 OPTIONS\n─────────────────────────────────────────\n`
  v.forEach((h, i) => { body += `Option ${['A', 'B', 'C'][i]} (${h.length} chars): ${h}\n` })
  body += `\nGUIDELINES:\n• One H1 per page — describes exactly who you help and how\n• Include your primary service and audience in the H1\n• Do not use the H1 as a decorative welcome message\n• Wrap in <h1>...</h1> — the first heading on the page\n`

  const impl = `WHERE TO ADD:\n• WordPress (Block Editor): edit the page → select the H1 block → change text\n• WordPress + Elementor: edit with Elementor → click the heading → change to H1\n• HTML: <h1>${v[0]}</h1> — must be the first heading tag on the page\n• Webflow: double-click the hero heading → set typography to H1\n• Check only ONE H1 exists per page`

  body += `\n──────────────────────────────────────────────\n${impl}`

  return { id: 'h1-tag', label: 'Page H1 Tag', description: current ? `Current H1 detected — stronger alternatives generated` : 'No H1 found — critical AEO/SEO issue. 3 options generated', content: body, type: 'text', implementationNotes: impl }
}

function genMetaDescription(profile: CompanyProfile, ctx: IndustryMeta, url: string, page?: ScanSignals): FixOutput {
  const { companyName } = profile
  const h1 = page?.h1Tags[0]
  const kws = page?.serviceKeywords?.slice(0, 4) ?? []
  const loc = detectLocation(page)
  const locStr = loc ? ` in ${loc}` : ''
  const kwStr = kws.length >= 2 ? kws.slice(0, 3).join(', ') : ctx.primaryKeyword

  const v = [
    `${companyName} provides ${kwStr} solutions${locStr}. ${ctx.features[0].replace(/\b\w/g, c => c.toUpperCase())} and more. Get a free consultation today.`,
    `${h1 ? cap(h1) : cap(ctx.primaryKeyword)} by ${companyName}. Helping ${ctx.audienceLong} ${ctx.verb}. [ADD: #1 client outcome]. Learn more.`,
    `Looking for ${kwStr}${locStr}? ${companyName} delivers proven results for ${ctx.audienceShort}. [ADD: key differentiator]. Contact us now.`,
  ]

  let body = ''
  if (page) {
    body += `CURRENT STATE\n─────────────────────────────────────────\n`
    body += page.metaDescription ? `Meta: "${page.metaDescription}"\n       (${charBar(page.metaDescriptionLength, 160, 130)})\n` : `Meta: ⚠ MISSING — this page has no meta description\n`
    body += h1 ? `H1: "${h1}"\n` : ''
    body += kws.length ? `Keywords detected: ${kws.join(', ')}\n` : ''
    body += '\n'
  }

  body += `GENERATED META DESCRIPTIONS\n─────────────────────────────────────────\n`
  v.forEach((d, i) => {
    body += `Option ${['A', 'B', 'C'][i]} (${d.length} chars): ${d}\n\n`
  })
  body += `GUIDELINES:\n• 140-160 characters is the optimal range\n• Include your primary service and location (if local)\n• End with a call-to-action verb ("Learn more", "Contact us today")\n• AI Overviews frequently pull directly from meta descriptions\n`

  const impl = `WHERE TO ADD:\n• WordPress + Yoast: SEO → Edit snippet → Meta description field\n• WordPress + RankMath: RankMath meta box → Description\n• Pure HTML: <meta name="description" content="..."> in <head>\n• Elementor: Settings → Page Settings → Meta Description\n• Webflow: Page settings → SEO → Meta description`

  body += `\n──────────────────────────────────────────────\n${impl}`

  return { id: 'meta-description', label: 'Meta Description', description: page?.metaDescription ? `Current meta (${page.metaDescriptionLength} chars) — stronger variants generated` : 'No meta description found — 3 AI-optimised options generated', content: body, type: 'text', implementationNotes: impl }
}

function genFAQSection(profile: CompanyProfile, ctx: IndustryMeta, url: string, page?: ScanSignals): FixOutput {
  const { companyName } = profile
  const h1 = page?.h1Tags[0]
  const kws = page?.serviceKeywords?.slice(0, 4) ?? []
  const loc = detectLocation(page)
  const topic = h1 ? h1 : (kws.length ? kws.slice(0, 2).join(' & ') : ctx.primaryKeyword)
  const topicCap = cap(topic)
  const locStr = loc ? ` in ${loc}` : ''

  // Generate contextual FAQ pairs based on page topic
  const pageFaqs: [string, string][] = kws.length ? [
    [`What is ${topicCap}?`, `${companyName} provides professional ${topic} services${locStr}. [ADD: your unique value in 1-2 sentences — what makes you different from competitors?]`],
    [`How does ${companyName}'s ${kws[0] ?? 'service'} work?`, `Our ${kws[0] ?? 'service'} process starts with [ADD: your first step, e.g., "a free consultation"]. We then [ADD: step 2]. Most clients are [ADD: outcome] within [ADD: timeframe].`],
    [`Who needs ${topicCap}?`, `${topicCap} is ideal for [ADD: describe your target client — industry, company size, specific situation]. You may need ${kws[0] ?? 'our services'} if [ADD: describe a pain point or trigger event].`],
    [`How much does ${topicCap} cost?`, `${companyName}'s ${topic} pricing depends on [ADD: your pricing variables, e.g., team size, scope, duration]. Contact us for a free quote at ${url}/contact, or view our packages at ${url}/pricing.`],
    [`How long does ${topicCap} take?`, `Timelines vary depending on [ADD: your key variables]. Most projects take [ADD: typical range]. We provide a detailed timeline in our initial [ADD: consultation/proposal].`],
    [`Why choose ${companyName} for ${kws[0] ?? 'this service'}?`, `${companyName} has [ADD: years of experience or credentials]. We have helped [ADD: number and type of clients] achieve [ADD: specific result]. [ADD: any certifications, awards, or proof points].`],
    [`Does ${companyName} serve clients ${loc ? `in ${loc}` : 'internationally'}?`, `Yes. ${companyName} works with clients${locStr} and [ADD: additional regions if applicable]. [ADD: Any remote/on-site service delivery details].`],
  ] : ctx.faqPairs.map(([q, a]) => [fillPlaceholders(q, companyName), fillPlaceholders(a, companyName).replace(/\[URL\]/g, url)] as [string, string])

  const html = `<!-- FAQ SECTION — Paste into your page HTML -->
<!-- Also add the FAQ Schema JSON-LD from the Schema Markup tab -->
<section id="faq" class="faq-section" aria-labelledby="faq-heading">
  <h2 id="faq-heading">Frequently Asked Questions about ${topicCap}</h2>
  <p class="faq-intro">
    Everything you need to know. Can't find your answer?
    <a href="${url}/contact">Contact ${companyName}</a>.
  </p>

${pageFaqs.map(([q, a]) => `  <div class="faq-item" itemscope itemtype="https://schema.org/Question">
    <h3 itemprop="name">${q}</h3>
    <div itemprop="acceptedAnswer" itemscope itemtype="https://schema.org/Answer">
      <p itemprop="text">${a}</p>
    </div>
  </div>`).join('\n\n')}

</section>

<!-- Suggested CSS:
.faq-section { max-width: 800px; margin: 4rem auto; }
.faq-item { border-bottom: 1px solid #e5e7eb; padding: 1.5rem 0; }
.faq-item h3 { font-size: 1.05rem; font-weight: 600; margin-bottom: 0.75rem; }
.faq-item p { color: #6b7280; line-height: 1.75; }
-->`

  const impl = `WHERE TO ADD:\n• Add to: your ${h1 ? h1 : 'service page'}, homepage (if not there), and any /faq page\n• WordPress: paste HTML into a Custom HTML block\n• Elementor: add an HTML widget and paste the code\n• CRITICAL: also add the FAQ Schema JSON-LD from the Schema Markup tab\n• Validate at: https://search.google.com/test/rich-results\n• Replace ALL [ADD: ...] placeholders before publishing`

  return { id: 'faq-section', label: 'FAQ Section (HTML)', description: `7 contextual Q&As for "${topic}" — ready to paste and customise`, content: html, type: 'html', implementationNotes: impl }
}

function genFAQSchema(profile: CompanyProfile, ctx: IndustryMeta, url: string, page?: ScanSignals): FixOutput {
  const { companyName } = profile
  const h1 = page?.h1Tags[0]
  const kws = page?.serviceKeywords?.slice(0, 4) ?? []
  const topic = h1 ? h1 : (kws.length ? kws.slice(0, 2).join(' & ') : ctx.primaryKeyword)

  const pairs: [string, string][] = kws.length ? [
    [`What is ${cap(topic)}?`, `${companyName} provides professional ${topic} services. [ADD: your unique value and differentiators in 2-3 sentences.]`],
    [`How does ${companyName} deliver ${kws[0] ?? 'this service'}?`, `[ADD: Describe your process or methodology — 2-3 sentences. Be specific about steps and outcomes.]`],
    [`Who is ${companyName}'s ${kws[0] ?? 'service'} designed for?`, `[ADD: Describe your ideal client — industry, size, situation, or trigger event that makes them seek this service.]`],
    [`How much does ${cap(topic)} cost?`, `Pricing depends on [ADD: scope, team size, duration]. Contact ${companyName} at ${url}/contact for a personalised quote.`],
    [`How long does ${cap(topic)} take?`, `[ADD: Describe typical timelines. Give a range and what affects the timeline.]`],
    [`Why choose ${companyName}?`, `[ADD: Years of experience, client count, certifications, or proof points that differentiate you.]`],
  ] : ctx.faqPairs.map(([q, a]) => [fillPlaceholders(q, companyName), fillPlaceholders(a, companyName).replace(/\[URL\]/g, url)] as [string, string])

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: pairs.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }

  const content = `<!-- Add inside <script> in <head> or before </body> -->
<script type="application/ld+json">
${JSON.stringify(schema, null, 2)}
</script>

──────────────────────────────────────────────
NOTES:
• Topic: "${topic}" — FAQs tailored to this page's subject
• Replace ALL [ADD: ...] placeholders with real content
• Each "name" must match an H3 heading visible on the page
• Keep answers between 30-300 words for best rich results
• Validate at: https://search.google.com/test/rich-results`

  const impl = `WHERE TO ADD:\n• Add this script to every page that has a visible FAQ section\n• WordPress + Yoast: SEO → Schema tab → paste in custom schema\n• WordPress: add to functions.php with wp_head action\n• Any CMS: add as a Custom HTML block or header script\n• Re-validate after any content changes`

  return { id: 'faq-schema', label: 'FAQ Schema JSON-LD', description: `FAQPage structured data for "${topic}" — #1 AEO schema for AI citation`, content, type: 'html', implementationNotes: impl }
}

function genOrganizationSchema(profile: CompanyProfile, ctx: IndustryMeta, url: string, siteData?: ExtractedWebsiteData | null): FixOutput {
  const { companyName } = profile
  const domain = url.replace(/^https?:\/\//, '')
  const linkedin = siteData?.linkedInUrl ?? '[ADD: https://linkedin.com/company/YOUR-SLUG]'
  const twitter = siteData?.socialProfiles.includes('twitter') ? `[ADD: https://twitter.com/YOUR-HANDLE]` : '[ADD: https://twitter.com/YOUR-HANDLE — if active]'
  const sameAs = [linkedin, twitter, '[ADD: https://crunchbase.com/organization/YOUR-SLUG]', '[ADD: https://g2.com/products/YOUR-PRODUCT — if listed]']

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: companyName,
    url,
    logo: { '@type': 'ImageObject', url: `${url}/logo.png`, width: 400, height: 100 },
    description: `[ADD: 1-2 sentence description of ${companyName} — what you do, who you serve, and your key differentiator]`,
    foundingDate: '[ADD: founding year, e.g., 2018]',
    address: { '@type': 'PostalAddress', addressCountry: '[ADD: ISO 2-letter country code, e.g., SG]', addressLocality: '[ADD: city]' },
    contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer support', url: `${url}/contact`, availableLanguage: 'English' }],
    sameAs,
  }

  const note = siteData?.linkedInUrl ? `✓ LinkedIn URL detected from scan: ${siteData.linkedInUrl}` : '⚠ LinkedIn not detected — add your LinkedIn Company Page URL to sameAs'

  const content = `<!-- Add to <head> on EVERY page, especially homepage and /about -->
<script type="application/ld+json">
${JSON.stringify(schema, null, 2)}
</script>

──────────────────────────────────────────────
SCAN INSIGHT: ${note}
${siteData?.socialProfiles?.length ? `Social profiles detected: ${siteData.socialProfiles.join(', ')} — add their URLs to sameAs` : ''}

NOTES:
• sameAs links are CRITICAL — each one reinforces your entity in the Knowledge Graph
• The logo URL must return an actual image (200×200px minimum)
• Replace ALL [ADD: ...] placeholders with real values
• Validate at: https://search.google.com/test/rich-results`

  const impl = `WHERE TO ADD:\n• Add to every page via your theme's <head> section\n• WordPress: Functions.php → wp_head hook, OR use a plugin like WPCode\n• WordPress + Yoast: SEO → Settings → Site representation\n• Any CMS: site-wide header script injection\n• Add the exact same Organization schema to every page (copy-paste)`

  return { id: 'organization-schema', label: 'Organization Schema JSON-LD', description: 'Complete Organization structured data — critical for AI Knowledge Graph entity recognition', content, type: 'html', implementationNotes: impl }
}

function genServiceSchema(profile: CompanyProfile, ctx: IndustryMeta, url: string, page?: ScanSignals): FixOutput {
  const { companyName } = profile
  const kws = page?.serviceKeywords?.slice(0, 4) ?? []
  const loc = detectLocation(page)
  const isSoftware = ctx.schemaType === 'SoftwareApplication' || profile.industry === 'technology'

  const serviceItems = (kws.length ? kws : ctx.features).map(s => ({
    '@type': 'Offer',
    itemOffered: { '@type': 'Service', name: cap(s), description: `[ADD: 1-sentence description of ${s}]` },
  }))

  const schema = isSoftware ? {
    '@context': 'https://schema.org', '@type': 'SoftwareApplication',
    name: companyName, applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, iOS, Android', url,
    description: `[ADD: describe ${companyName} in 1-2 sentences]`,
    featureList: (kws.length ? kws : ctx.features).map(cap),
    offers: { '@type': 'Offer', priceCurrency: '[ADD: USD/SGD/GBP/AUD]', price: '[ADD: starting price]', url: `${url}/pricing` },
    provider: { '@type': 'Organization', name: companyName, url },
  } : {
    '@context': 'https://schema.org', '@type': 'ProfessionalService',
    name: companyName, url,
    description: `[ADD: describe ${companyName} in 1-2 sentences]`,
    ...(loc ? { areaServed: { '@type': 'City', name: loc } } : { areaServed: '[ADD: city, country, or "Worldwide"]' }),
    provider: { '@type': 'Organization', name: companyName, url },
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Services', itemListElement: serviceItems },
  }

  const note = kws.length ? `✓ Services detected from scan: ${kws.join(', ')}` : '⚠ No service keywords detected — add your service descriptions to the schema'

  const content = `<!-- Add to your service page, homepage, and pricing page -->
<script type="application/ld+json">
${JSON.stringify(schema, null, 2)}
</script>

──────────────────────────────────────────────
SCAN INSIGHT: ${note}

NOTES:
• Replace ALL [ADD: ...] placeholders with real values
• Add aggregateRating if you have reviews on G2 or Trustpilot
• Validate at: https://search.google.com/test/rich-results`

  const impl = `WHERE TO ADD:\n• Add to your main services page, homepage, and pricing page\n• WordPress: Custom HTML block or header script\n• Elementor: HTML widget\n• Re-validate after any service or pricing changes`

  return { id: 'service-schema', label: 'Service Schema JSON-LD', description: `${isSoftware ? 'SoftwareApplication' : 'ProfessionalService'} schema${kws.length ? ` for: ${kws.slice(0, 2).join(', ')}` : ''}`, content, type: 'html', implementationNotes: impl }
}

function genAltText(profile: CompanyProfile, ctx: IndustryMeta, page?: ScanSignals): FixOutput {
  const { companyName } = profile
  const missing = page?.imagesWithoutAlt ?? 0
  const total = page?.imageCount ?? 0
  const h1 = page?.h1Tags[0] ?? ''
  const kws = page?.serviceKeywords?.slice(0, 3) ?? []
  const loc = detectLocation(page)
  const topicStr = h1 || kws.join(' ') || ctx.primaryKeyword

  let body = ''
  if (page) {
    body += `CURRENT STATE\n─────────────────────────────────────────\n`
    body += `Total images: ${total}\n`
    body += `Missing alt text: ${missing} image${missing !== 1 ? 's' : ''} (${total > 0 ? Math.round((missing / total) * 100) : 0}%)\n\n`
  }

  body += `SUGGESTED ALT TEXT PATTERNS\n─────────────────────────────────────────\n`
  body += `Use these patterns for images on this page:\n\n`

  const patterns = [
    [`Hero / banner image`, `"${companyName} — ${topicStr}${loc ? ` in ${loc}` : ''}"`, 'Describes the company and main service'],
    [`Team photo`, `"${companyName} team${loc ? ` in ${loc}` : ''}"`, 'Names + location if space allows'],
    [`Service illustration`, `"${kws[0] ? cap(kws[0]) : 'Professional services'} by ${companyName}"`, 'Service type + company brand'],
    [`Client logos`, `"[CLIENT NAME] — ${companyName} client"`, 'Client name + relationship'],
    [`Process diagram`, `"${companyName} ${kws[0] ?? 'service'} process overview"`, 'Topic + content type'],
    [`Product screenshot`, `"${companyName} platform — ${kws[0] ? cap(kws[0]) : 'dashboard'} view"`, 'Product + feature shown'],
    [`Office / location`, `"${companyName} office${loc ? ` in ${loc}` : ''}"`, 'Company + location'],
    [`Award / badge`, `"${companyName} — [AWARD NAME] [YEAR]"`, 'Company + specific award'],
  ]

  patterns.forEach(([type, alt, note]) => {
    body += `• ${type}:\n  Alt: ${alt}\n  Why: ${note}\n\n`
  })

  body += `RULES:\n• Be descriptive but concise (10-125 chars ideal)\n• Describe what IS in the image, not what it represents\n• Don't start with "image of" or "picture of"\n• Include relevant keywords naturally — don't keyword-stuff\n• Decorative images: use alt=""\n`

  const impl = `WHERE TO ADD:\n• WordPress block editor: click image → alt text field in right sidebar\n• WordPress classic editor: click image → edit → alt text field\n• Elementor: click image widget → Content tab → Alt Text\n• HTML: <img src="..." alt="your alt text here">\n• Batch-check with a plugin like "SEO Image Optimizer"\n• Audit existing images at: https://wave.webaim.org/`

  body += `\n──────────────────────────────────────────────\n${impl}`

  return { id: 'alt-text', label: 'Image Alt Text Guide', description: missing > 0 ? `${missing} images need alt text on this page — patterns generated` : 'Alt text patterns for future images on this page', content: body, type: 'text', implementationNotes: impl }
}

function genContentExpansion(profile: CompanyProfile, ctx: IndustryMeta, url: string, page?: ScanSignals): FixOutput {
  const { companyName } = profile
  const wc = page?.wordCount ?? 0
  const h1 = page?.h1Tags[0] ?? ''
  const existingH2s = page?.h2Tags ?? []
  const kws = page?.serviceKeywords?.slice(0, 4) ?? []
  const loc = detectLocation(page)
  const topic = h1 || (kws.length ? kws.slice(0, 2).join(' & ') : ctx.primaryKeyword)

  let body = ''
  if (page) {
    body += `CURRENT STATE\n─────────────────────────────────────────\n`
    body += `Word count: ${wc} words${wc < 300 ? ' ⚠ Very thin' : wc < 600 ? ' ⚠ Thin' : ' ✓ OK'}\n`
    body += wc < 600 ? `Target: 600-1,000+ words for ${topic} pages (AI engines prioritise in-depth content)\n` : ''
    body += existingH2s.length ? `Existing H2s: ${existingH2s.slice(0, 4).map(h => `"${h}"`).join(', ')}\n` : `Existing H2s: None found\n`
    body += '\n'
  }

  body += `RECOMMENDED PAGE EXPANSION OUTLINE\n─────────────────────────────────────────\n`
  body += `H1: "${topic}${loc ? ` in ${loc}` : ''}"\n\n`
  body += `INTRO PARAGRAPH (50-80 words):\n`
  body += `• Direct answer: what is ${topic} and who needs it?\n`
  body += `• Include primary keyword in the first sentence\n`
  body += `• State the outcome clients achieve\n\n`

  const h2s = [
    [`What Is ${cap(topic)}?`, `Define the term clearly. AI engines look for this to verify entity understanding. Include synonyms and related terms.`],
    [`Who Needs ${cap(topic)}?`, `Describe your ideal client. Include industry, company size, and the trigger that makes them seek this service.`],
    [`Common Challenges We Solve`, `List 3-5 specific pain points. Use the language your clients use, not industry jargon.`],
    [`Our ${cap(topic)} Process`, `Step-by-step: what happens from first contact to delivery? Specific steps build trust and help AI understand your service.`],
    [`Why Choose ${companyName}?`, `Add social proof: years of experience, client count, certifications, case study results, or awards.`],
    [`Frequently Asked Questions`, `Add 5-7 Q&As with interrogative headings (H3). This is the highest-leverage AEO addition.`],
    [`Get Started with ${cap(kws[0] ?? topic)}`, `Clear CTA section. What should the reader do next? Be specific ("Book a free 30-min call", not "Contact us").`],
  ]

  // Mark existing H2s as already present
  h2s.forEach(([heading, notes], i) => {
    const exists = existingH2s.some(h => h.toLowerCase().includes(heading.toLowerCase().split(' ').slice(0, 2).join(' ').toLowerCase()))
    body += `${exists ? '✓' : `H2 ${i + 1}`}: "${heading}"\n   ${exists ? '(already present)' : notes}\n\n`
  })

  body += `CONTENT RULES:\n• Each H2 section: minimum 80-150 words\n• Use real numbers and specifics (not "many clients" — say "50+ clients")\n• Add at least one internal link per page section\n• Add the FAQ section + FAQ Schema JSON-LD for maximum AEO impact\n• Aim for 800-1,200 words total on service pages\n`

  const impl = `WHERE TO ADD:\n• WordPress: edit page → add new blocks between existing sections\n• Elementor: edit with Elementor → add text/heading widgets for each section\n• Use short paragraphs (2-3 sentences max per paragraph)\n• Add a Table of Contents plugin for pages over 1,000 words\n• Submit to Google Search Console after publishing: URL Inspection → Request Indexing`

  body += `\n──────────────────────────────────────────────\n${impl}`

  return { id: 'content-expansion', label: 'Content Expansion Outline', description: wc > 0 ? `Page has ${wc} words — structured expansion outline with ${existingH2s.length} existing sections mapped` : 'Content expansion outline for this page topic', content: body, type: 'text', implementationNotes: impl }
}

function genCaseStudies(profile: CompanyProfile, ctx: IndustryMeta, url: string, page?: ScanSignals): FixOutput {
  const { companyName } = profile
  const kws = page?.serviceKeywords?.slice(0, 3) ?? ctx.features.slice(0, 3)
  const loc = detectLocation(page)

  let body = `══════════════════════════════════════════════════════\nCASE STUDY SECTION TEMPLATE + 3 STORY IDEAS\n(based on detected services: ${kws.join(', ')})\n══════════════════════════════════════════════════════\n\n`

  body += `CASE STUDY PAGE STRUCTURE\n─────────────────────────────────────────\n`
  body += `URL: ${url}/case-studies\n`
  body += `H1: "Client Success Stories — ${companyName}"\n`
  body += `Intro: "See how ${cap(ctx.audienceShort)} use ${companyName} to ${ctx.verb}."\n\n`

  body += `EACH CASE STUDY FOLLOWS THIS FORMAT:\n─────────────────────────────────────────\n`
  body += `• CLIENT: [Company name, industry, size — e.g., "Acme Corp, 200-person retail chain"]\n`
  body += `• CHALLENGE: [1-2 sentences — the problem before ${companyName}]\n`
  body += `• SOLUTION: [What ${companyName} did — specific actions, tools, or process changes]\n`
  body += `• RESULT: [Specific outcome with numbers — e.g., "40% reduction in hiring time"]\n`
  body += `• QUOTE: [Client testimonial in their words]\n`
  body += `• CTA: [Link to contact or start a trial]\n\n`

  body += `3 CASE STUDY IDEAS\n─────────────────────────────────────────\n`
  const ideas = kws.slice(0, 3).map((kw, i) => ({
    title: `${cap(kw)} Success Story`,
    client: `[ADD: a real client name, or use "A leading ${ctx.audienceShort.split(' ')[0]} in ${loc || '[industry]'}"]`,
    challenge: `[ADD: the specific challenge they faced with ${kw} before ${companyName}]`,
    solution: `${companyName} implemented ${kw} [ADD: describe exactly what was done]`,
    result: `[ADD: specific measurable result — e.g., "Reduced ${kw} time by 35% in 90 days"]`,
  }))

  ideas.forEach((idea, i) => {
    body += `STORY ${i + 1}: ${idea.title}\n`
    body += `Client:    ${idea.client}\n`
    body += `Challenge: ${idea.challenge}\n`
    body += `Solution:  ${idea.solution}\n`
    body += `Result:    ${idea.result}\n\n`
  })

  body += `CASE STUDY HTML CARD TEMPLATE:\n─────────────────────────────────────────\n`
  body += `<article class="case-study-card" itemscope itemtype="https://schema.org/Article">\n`
  body += `  <h3 itemprop="headline">[Case Study Title]</h3>\n`
  body += `  <p class="client-info">[Client] · [Industry] · [Company size]</p>\n`
  body += `  <p class="result-highlight">Result: <strong>[Specific measurable outcome]</strong></p>\n`
  body += `  <blockquote itemprop="description">"[Client testimonial quote]" — [Name, Title]</blockquote>\n`
  body += `  <a href="${url}/case-studies/[slug]" itemprop="url">Read full story →</a>\n`
  body += `</article>\n`

  const impl = `WHERE TO ADD:\n• Create: ${url}/case-studies as a dedicated page\n• Link from: homepage, services page, about page, pricing page\n• Add Article schema to each individual case study page\n• Aim for 3+ case studies before launching the page\n• Request client approval before publishing any case study`

  body += `\n──────────────────────────────────────────────\n${impl}`

  return { id: 'case-studies', label: 'Case Study Templates', description: `3 story ideas + HTML template based on detected services: ${kws.slice(0, 2).join(', ')}`, content: body, type: 'html', implementationNotes: impl }
}

function genHomepageRewrite(profile: CompanyProfile, ctx: IndustryMeta, url: string, page?: ScanSignals): FixOutput {
  const { companyName } = profile
  const kws = page?.serviceKeywords?.slice(0, 4) ?? []
  const trust = page?.trustSignals ?? []
  const loc = detectLocation(page)
  const kwStr = kws.length ? kws.slice(0, 2).join(' & ') : ctx.primaryKeyword
  const locStr = loc ? ` in ${loc}` : ''

  const content = `══════════════════════════════════════════════════════
HOMEPAGE HERO — AI-OPTIMISED COPY
${kws.length ? `Based on detected services: ${kws.join(', ')}` : 'Based on industry profile'}
${trust.length ? `Trust signals found: ${trust.join(', ')}` : ''}
══════════════════════════════════════════════════════

H1 OPTIONS (test all three):
─────────────────────────────────────────
Option A — Outcome-first (recommended):
"${cap(ctx.verb)} for ${cap(ctx.audienceLong)}"

Option B — Service + location:
"Professional ${cap(kwStr)} ${locStr ? `Services${locStr}` : 'Solutions'}"

Option C — Authority:
"${companyName} — Trusted ${cap(kwStr)}${locStr ? ` Experts in ${loc}` : ''}"

─────────────────────────────────────────
SUBHEADLINE (2 sentences max):
${companyName} helps ${ctx.audienceLong} ${ctx.verb}. [ADD: your #1 client result with a number — "Trusted by 200+ businesses${locStr}."]

─────────────────────────────────────────
PRIMARY CTA:   "Get a Free Consultation" / "Start Today"
SECONDARY CTA: "See Our Services" / "View Case Studies"

TRUST LINE:
${trust.includes('Social proof present') ? '✓ Social proof detected — expand with specific numbers' : '[ADD: "Trusted by X+ clients" or "★★★★★ rated"]'}
${trust.includes('Certification mentioned') ? '✓ Certification detected — add logo/badge' : '[ADD: "Certified | Award | Accredited"]'}

─────────────────────────────────────────
AI VISIBILITY SECTION (add below fold):
H2: "Everything You Need to Know About ${cap(kwStr)}"
Follow with 6 FAQs using interrogative H3 headings.
This is the most important AI visibility addition to your homepage.

══════════════════════════════════════════════════════
AI OPTIMISATION NOTES:
• Lead with outcome, not product category
• Include your primary keyword in the H1
• Add FAQ section for AI Overview extraction
• Avoid marketing jargon — use client language`

  const impl = `WHERE TO ADD:\n• WordPress: Edit homepage → modify the hero section blocks\n• Elementor: Edit with Elementor → update hero heading and subtext widgets\n• The FAQ section goes below the hero fold (before footer)\n• Add FAQ Schema JSON-LD from the Schema Markup tab\n• A/B test headlines using Google Optimize or similar`

  return { id: 'homepage-rewrite', label: 'Homepage Hero Copy', description: `AI-optimised homepage copy${loc ? ` for ${loc} market` : ''}${kws.length ? ` — services: ${kws.slice(0, 2).join(', ')}` : ''}`, content, type: 'text', implementationNotes: impl }
}

function genAboutPageRewrite(profile: CompanyProfile, ctx: IndustryMeta, url: string, page?: ScanSignals): FixOutput {
  const { companyName } = profile
  const trust = page?.trustSignals ?? []
  const loc = detectLocation(page)

  const content = `══════════════════════════════════════════════════════
ABOUT PAGE — AI TRUST & ENTITY REWRITE
${trust.length ? `Trust signals detected: ${trust.join(', ')}` : 'No trust signals detected — add these sections'}
══════════════════════════════════════════════════════

H1: "About ${companyName} — [ADD: your mission in 6 words]"

─────────────────────────────────────────
OPENING (Entity introduction — critical for AI):
${companyName} is a ${ctx.category} company${loc ? ` based in ${loc}` : ''} that helps ${ctx.audienceLong} ${ctx.verb}. [ADD: 1-2 sentences about your founding story or core philosophy].

${!trust.includes('Experience highlighted') ? `\n⚠ NO EXPERIENCE SIGNALS DETECTED — ADD THIS:\nH2: "Our Track Record"\n• [ADD: years in operation]\n• [ADD: number of clients served]\n• [ADD: industries or countries covered]\n\n` : ''}
${!trust.includes('Awards mentioned') ? `⚠ NO AWARDS/RECOGNITION DETECTED — ADD THIS:\nH2: "Recognition & Certifications"\n• [ADD: awards, certifications, or media coverage]\n\n` : ''}
${!trust.includes('Social proof present') ? `⚠ NO TESTIMONIALS DETECTED — ADD THIS:\nH2: "What Our Clients Say"\n• [ADD: 2-3 client quotes with name, title, company]\n\n` : ''}

─────────────────────────────────────────
NUMBERS ROW (social proof — use real numbers):
[X]+ Clients Served  |  [X]% Satisfaction  |  [X] Countries  |  Est. [YEAR]

─────────────────────────────────────────
TEAM SECTION (H2: "The Team"):
Led by [ADD: key team members with LinkedIn URLs].
→ Add Person schema for each named team member

─────────────────────────────────────────
CLOSING CTA:
"Ready to get started? [Contact ${companyName} →](${url}/contact)"

══════════════════════════════════════════════════════
AI NOTES:
• AI systems specifically crawl /about pages for entity verification
• Named individuals with LinkedIn links boost entity trust significantly
• Specific numbers beat vague claims ("500+ clients" > "many clients")`

  const impl = `WHERE TO ADD:\n• WordPress: edit your /about page and add the missing sections\n• Add Person schema for each team member (Yoast: Schema → add Person)\n• Add Organization schema to this page (from Schema Markup tab)\n• Add your LinkedIn Company Page URL to the Organization sameAs field\n• Keep this page updated — stale About pages hurt entity trust`

  return { id: 'about-page-rewrite', label: 'About Page Copy', description: `Entity-optimised About structure${trust.length ? ` — ${trust.length} trust signals detected, missing sections highlighted` : ' — no trust signals detected'}`, content, type: 'text', implementationNotes: impl }
}

function genCTARewrite(profile: CompanyProfile, ctx: IndustryMeta, url: string, page?: ScanSignals): FixOutput {
  const { companyName } = profile
  const h1 = page?.h1Tags[0] ?? ''
  const kws = page?.serviceKeywords?.slice(0, 3) ?? []
  const hasCTA = page?.hasCTA ?? false
  const service = kws[0] ? cap(kws[0]) : cap(ctx.primaryKeyword)

  const content = `══════════════════════════════════════════════════════
CTA COPY VARIANTS
${hasCTA ? '⚠ CTA detected but may be weak — stronger options below' : '⚠ NO CTA DETECTED on this page — add one immediately'}
${h1 ? `Page topic: "${h1}"` : ''}
══════════════════════════════════════════════════════

VARIANT 1 — Free Consultation (high intent):
────────────────────────────────────────
Headline:  "Ready to Get Started with ${service}?"
Button:    "Book a Free Consultation →"
Subtext:   "No commitment. Results-focused. Setup in 24 hours."

VARIANT 2 — Specific outcome (problem-aware):
────────────────────────────────────────
Headline:  "Let's Solve Your ${kws[0] ? cap(kws[0]) : 'Business'} Challenge"
Button:    "Talk to a ${service} Expert →"
Subtext:   "Join [NUMBER]+ clients who've seen results with ${companyName}."

VARIANT 3 — Low-friction entry:
────────────────────────────────────────
Headline:  "Get a Free ${service} Assessment"
Button:    "Request Free Assessment →"
Subtext:   "Takes 5 minutes. No obligation. [ADD: next step description]."

MICRO-COPY LIBRARY:
Button options: "Book a Call" · "Get Started" · "Request a Quote" · "Talk to Us"
Trust lines: "No commitment required" · "Free first consultation" · "Results guaranteed"

══════════════════════════════════════════════════════
CTA PLACEMENT:
• Above the fold: ✓ primary CTA (hero section)
• Mid-page: ✓ after "Who We Help" or "Our Process" section
• Bottom of page: ✓ final CTA before footer
• AI INSIGHT: AI-referred visitors have specific intent — match CTA to the service they searched for`

  const impl = `WHERE TO ADD:\n• Every page should have at least ONE clear CTA\n• WordPress: add a Button block or CTA section\n• Elementor: add a Button widget with the text above\n• Ensure the CTA is visible without scrolling (above the fold)\n• Use a contrasting colour for the button (not the same as your background)\n• Track CTA clicks in Google Analytics as a Goal conversion`

  return { id: 'cta-rewrite', label: 'CTA Copy Variants', description: hasCTA ? 'CTA detected — stronger conversion-focused variants generated' : 'No CTA found — 3 high-converting options generated', content, type: 'text', implementationNotes: impl }
}

function genInternalLinks(profile: CompanyProfile, ctx: IndustryMeta, url: string, pages?: PageScanResult[]): FixOutput {
  const { companyName } = profile
  const scannedPaths = pages
    ?.filter(p => p.status === 'success')
    .map(p => { try { return new URL(p.url).pathname } catch { return p.url } }) ?? []

  let body = `══════════════════════════════════════════════════════\nINTERNAL LINK STRATEGY\n${scannedPaths.length ? `Based on ${scannedPaths.length} scanned pages` : 'Based on typical site structure'}\n══════════════════════════════════════════════════════\n\n`

  if (scannedPaths.length >= 2) {
    body += `SCANNED PAGES — LINK OPPORTUNITIES:\n─────────────────────────────────────────\n`
    scannedPaths.forEach((path, i) => {
      const pageUrl = `${url}${path === '/' ? '' : path}`
      const label = path === '/' ? 'Homepage' : cap(path.replace(/\//g, '').replace(/-/g, ' '))
      if (i < scannedPaths.length - 1) {
        const nextPath = scannedPaths[i + 1]
        const nextLabel = nextPath === '/' ? 'homepage' : nextPath.replace(/\//g, '').replace(/-/g, ' ')
        body += `From: ${pageUrl}\nTo:   ${url}${nextPath}\nAnchor: "learn more about ${nextLabel}" or "our ${nextLabel}"\n\n`
      }
    })
    body += '\n'
  }

  body += `STANDARD LINK MAP (use for any missing connections):\n─────────────────────────────────────────\n`
  body += `Homepage → /services\nAnchor: "explore our ${ctx.features[0]}" or "see our services"\n\n`
  body += `Homepage → /about\nAnchor: "learn about ${companyName}" or "our story"\n\n`
  body += `Services → /case-studies\nAnchor: "see client results" or "view case studies"\n\n`
  body += `Blog posts → /services\nAnchor: "learn how ${companyName} helps with [topic]"\n\n`
  body += `About → /team\nAnchor: "meet the full team"\n\n`
  body += `Pricing → /case-studies\nAnchor: "see what results to expect"\n\n`
  body += `RULES:\n• 3-5 internal links per page minimum\n• Use descriptive anchor text (never "click here")\n• Link from high-traffic pages to new content within 24 hours of publishing\n• Add BreadcrumbList schema to all non-homepage pages\n`

  const impl = `WHERE TO ADD:\n• WordPress: edit page content and add hyperlinks using the block editor\n• Elementor: click text → select words → add link\n• Add a "Related Services" or "You may also like" section at bottom of each page\n• Install an internal linking plugin like "Link Whisper" for WordPress\n• Audit your internal links monthly using Screaming Frog or Ahrefs`

  body += `\n──────────────────────────────────────────────\n${impl}`

  return { id: 'internal-links', label: 'Internal Link Map', description: scannedPaths.length >= 2 ? `Specific link recommendations across ${scannedPaths.length} scanned pages` : 'Topic cluster linking strategy for AI content authority', content: body, type: 'text', implementationNotes: impl }
}

function genLinkedIn(profile: CompanyProfile, ctx: IndustryMeta, url: string): FixOutput {
  const { companyName } = profile
  const tags = ctx.hashtags.map(h => `#${h}`).join(' ')
  const content = `══════════════════════════════════════════════════════
LINKEDIN COMPANY PAGE — ABOUT SECTION
══════════════════════════════════════════════════════

${companyName} | ${ctx.category} for ${cap(ctx.audienceLong)}

We help ${ctx.audienceLong} ${ctx.verb}.
[ADD: Your #1 value proposition — what makes you uniquely better?]

─────────────────────────────────────────
🚀 What we do:
${companyName} is a ${ctx.primaryKeyword} that gives ${ctx.audienceShort} everything they need to ${ctx.verb} — in one place.

💡 Why ${ctx.audienceShort} choose ${companyName}:
▸ [ADD: Benefit 1 — specific and outcome-focused]
▸ [ADD: Benefit 2 — differentiator from competitors]
▸ Integrates with ${ctx.integrations}

🏆 Trusted by the best:
[NUMBER]+ ${ctx.audienceShort} · [X.X]/5 on G2 · [ADD: awards]

📩 ${url}
─────────────────────────────────────────
${tags}

══════════════════════════════════════════════════════
NOTES:
• Use your exact company name for entity matching
• Include your primary keyword in the first 300 characters
• Link to your exact website URL — LinkedIn is a sameAs entity source
• Post 2-3× per week to increase entity authority`

  const impl = `WHERE TO UPDATE:\n• LinkedIn → Company page → Edit page → About section\n• Also update: tagline, website URL, industry, company size\n• Add your company page URL to the Organization schema sameAs field\n• Ensure your website URL matches exactly what's in your schema`

  return { id: 'linkedin-description', label: 'LinkedIn Company Page', description: 'Entity-optimised About section for AI brand recognition', content, type: 'text', implementationNotes: impl }
}

function genDirectoryListing(profile: CompanyProfile, ctx: IndustryMeta, url: string): FixOutput {
  const { companyName } = profile
  const content = `══════════════════════════════════════════════════════
DIRECTORY LISTING DESCRIPTIONS
══════════════════════════════════════════════════════

SHORT (150 chars — for Google Business, Yelp, Apple Maps):
${companyName} is a ${ctx.primaryKeyword} that helps ${ctx.audienceLong} ${ctx.verb}. [ADD: key differentiator]. Free consultation.

STANDARD (300 words — for Crunchbase, G2, Clutch):
${companyName} is a ${ctx.category} company [ADD: based in CITY] that provides ${ctx.primaryKeyword} solutions to ${ctx.audienceLong}.

Founded in [YEAR], ${companyName} helps [NUMBER]+ ${ctx.audienceShort} ${ctx.verb} through our platform.

Our services include:
• ${cap(ctx.features[0])} — [ADD: 1-sentence description]
• ${cap(ctx.features[1])} — [ADD: 1-sentence description]
• ${cap(ctx.features[2])} — [ADD: 1-sentence description]

Integrations: ${ctx.integrations}.

Website: ${url}  |  Contact: [ADD: email or contact URL]

─────────────────────────────────────────
PRIORITY DIRECTORIES (submit in this order):
1. Google Business Profile — business.google.com [CRITICAL]
2. Bing Places — bingplaces.com
3. G2 — g2.com/products
4. Capterra — capterra.com/vendors
5. Trustpilot — business.trustpilot.com
6. Crunchbase — crunchbase.com
7. LinkedIn Company Page — linkedin.com/company
8. Clutch.co — clutch.co/vendors

══════════════════════════════════════════════════════
NAP CONSISTENCY: Always use exactly "${companyName}", "${url}", and the same phone/address format everywhere`

  const impl = `PRIORITY ORDER:\n1. Google Business Profile (most impactful)\n2. LinkedIn Company Page\n3. Crunchbase (important for B2B entity recognition)\n4. G2 or Capterra (for reviews)\n\nKEY RULE: Your company name, URL, and address must be IDENTICAL across all directories. Inconsistency confuses AI entity matching.`

  return { id: 'directory-listing', label: 'Directory Listing Copy', description: 'Consistent business description + NAP guidelines for all directories', content, type: 'text', implementationNotes: impl }
}

// ─── Main export ─────────────────────────────────────────────────────────────

export function generateAllFixes(
  profile: CompanyProfile,
  issue?: ScoringIssue,
  scanCtx?: ScanContext | null,
): GeneratedFixes {
  const ctx = getCtx(profile.industry)
  const url = cleanUrl(profile.website)

  const affectedUrl = issue?.affectedUrl ?? (issue ? getAffectedUrl(issue.id, url) : url)
  const page = scanCtx ? findPageForUrl(affectedUrl, scanCtx.pages) : undefined
  const siteData = scanCtx?.siteData ?? null

  return {
    issueTitle: issue?.title,
    companyName: profile.companyName,
    affectedUrl,
    groups: [
      {
        id: 'on-site-seo',
        label: 'On-Site SEO',
        icon: 'search',
        fixes: [
          genSEOTitle(profile, ctx, page),
          genH1(profile, ctx, page),
          genMetaDescription(profile, ctx, url, page),
          genAltText(profile, ctx, page),
          genInternalLinks(profile, ctx, url, scanCtx?.pages),
        ],
      },
      {
        id: 'schema-markup',
        label: 'Schema Markup',
        icon: 'code',
        fixes: [
          genFAQSchema(profile, ctx, url, page),
          genOrganizationSchema(profile, ctx, url, siteData),
          genServiceSchema(profile, ctx, url, page),
        ],
      },
      {
        id: 'copywriting',
        label: 'Copywriting',
        icon: 'pen',
        fixes: [
          genFAQSection(profile, ctx, url, page),
          genContentExpansion(profile, ctx, url, page),
          genHomepageRewrite(profile, ctx, url, page),
          genAboutPageRewrite(profile, ctx, url, page),
          genCTARewrite(profile, ctx, url, page),
          genCaseStudies(profile, ctx, url, page),
        ],
      },
      {
        id: 'off-site',
        label: 'Off-Site',
        icon: 'globe',
        fixes: [
          genLinkedIn(profile, ctx, url),
          genDirectoryListing(profile, ctx, url),
        ],
      },
    ],
  }
}
