import type { AIplatform, PlatformTestResult } from '@/types/visibility'
import type { CompanyProfile, Industry } from '@/types'
import { PLATFORM_CONFIGS } from './platforms'

// ─── Deterministic hashing ────────────────────────────────────────────────────

function hashStr(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h
}

function seeded(seed: number, min: number, max: number): number {
  const r = ((seed * 1664525 + 1013904223) >>> 0) / 4294967296
  return min + Math.floor(r * (max - min + 1))
}

// ─── Query intent classifier ──────────────────────────────────────────────────

type QueryIntent =
  | 'recruitment' | 'hr-tech' | 'marketing-agency' | 'real-estate'
  | 'legal' | 'accounting' | 'logistics' | 'healthcare' | 'education'
  | 'ecommerce' | 'technology' | 'marketing' | 'finance' | 'other'

function classifyQueryIntent(prompt: string, industry: Industry): QueryIntent {
  const p = prompt.toLowerCase()

  if (/recruit|staffing|staffs|headhunt|manpower|talent search|executive search|hr agency|placement agency|temp staff|contract staff|job placement/.test(p)) {
    return 'recruitment'
  }
  if (/payroll|hris|hrms|hr software|hr system|hr platform|hr outsourc|people ops|workforce management|leave management|attendance/.test(p)) {
    return 'hr-tech'
  }
  if (/marketing agency|digital agency|seo agency|advertising agency|social media agency|ppc agency|content agency|branding agency|performance marketing/.test(p)) {
    return 'marketing-agency'
  }
  if (/property management|real estate|commercial property|office space|coworking|building management|facility management|property agent|real estate agent/.test(p)) {
    return 'real-estate'
  }
  if (/law firm|lawyer|attorney|legal services|solicitor|barrister|legal counsel|corporate law|litigation/.test(p)) {
    return 'legal'
  }
  if (/accounting firm|accountant|bookkeeping|tax advisory|audit firm|cpa|chartered accountant|financial advisory|wealth management|tax filing/.test(p)) {
    return 'accounting'
  }
  if (/logistics|freight|shipping|warehouse|supply chain|courier|last mile|fulfillment|3pl|cargo/.test(p)) {
    return 'logistics'
  }
  if (/clinic|hospital|medical|healthcare|dental|therapy|telehealth|doctor|specialist|health screening/.test(p)) {
    return 'healthcare'
  }
  if (/e-learning|lms|learning management|training provider|education|edtech|online course|corporate training|skills training/.test(p)) {
    return 'education'
  }
  if (/ecommerce|online shop|online store|retail|marketplace|shopify|woocommerce/.test(p)) {
    return 'ecommerce'
  }

  // Fall through to the profile industry
  return industry as QueryIntent
}

function detectRegion(prompt: string): string {
  const p = prompt.toLowerCase()
  if (/singapore|\bsg\b/.test(p)) return 'sg'
  if (/malaysia|\bkl\b|kuala lumpur/.test(p)) return 'my'
  if (/australia|sydney|melbourne|brisbane/.test(p)) return 'au'
  if (/united kingdom|\buk\b|london|manchester/.test(p)) return 'uk'
  if (/united states|\busa\b|new york|san francisco|chicago/.test(p)) return 'us'
  if (/hong kong|\bhk\b/.test(p)) return 'hk'
  if (/indonesia|jakarta/.test(p)) return 'id'
  if (/philippines|manila/.test(p)) return 'ph'
  return 'global'
}

// ─── Competitor database by intent + region ───────────────────────────────────

const REGIONAL_COMPETITORS: Record<string, Record<string, string[]>> = {
  recruitment: {
    sg: ['Randstad Singapore', 'Michael Page Singapore', 'Robert Walters Singapore', 'Hays Singapore', 'Adecco Singapore', 'ManpowerGroup Singapore', 'Recruit Express', 'PeopleSearch', 'JAC Recruitment Singapore', 'PERSOLKELLY Singapore', 'BGC Group', 'ScienTec Consulting'],
    my: ['Randstad Malaysia', 'Michael Page Malaysia', 'Robert Walters Malaysia', 'Hays Malaysia', 'Kelly Services Malaysia', 'ManpowerGroup Malaysia', 'JobStreet', 'Agensi Pekerjaan'],
    au: ['Hays Australia', 'Michael Page Australia', 'Robert Half', 'Adecco Australia', 'Randstad Australia', 'Hudson RPO'],
    uk: ['Hays UK', 'Reed Recruitment', 'Robert Half UK', 'Michael Page UK', 'Adecco UK', 'Manpower UK'],
    us: ['Robert Half', 'Korn Ferry', 'Spencer Stuart', 'Randstad US', 'ManpowerGroup US', 'Adecco US'],
    hk: ['Randstad Hong Kong', 'Michael Page Hong Kong', 'Robert Walters Hong Kong', 'Hays Hong Kong', 'ConnectedGroup'],
    global: ['Randstad', 'Adecco', 'ManpowerGroup', 'Robert Half', 'Korn Ferry', 'Hays', 'Michael Page', 'Robert Walters'],
  },
  'hr-tech': {
    sg: ['BoardRoom', 'RSM Stone Forest', 'Tricor Singapore', 'Links International', 'Sleek', 'Talenox', 'PayrollServe', 'Carbonate HR', 'HReasily Singapore'],
    my: ['Kakitangan', 'Talenox Malaysia', 'HReasily Malaysia', 'Times Software Malaysia', 'SQL Payroll'],
    global: ['Workday', 'SAP SuccessFactors', 'BambooHR', 'Gusto', 'ADP', 'Rippling', 'Lattice', 'Personio'],
  },
  'marketing-agency': {
    sg: ['First Page Digital', 'OOm Singapore', 'Impossible Marketing', 'Brew Interactive', 'Heroes of Digital', 'MediaOne', 'Hashmeta', 'Construct Digital', 'Goodstuph'],
    my: ['Naga DDB Malaysia', 'Leo Burnett Malaysia', 'iProspect Malaysia', 'Reprise Digital Malaysia', 'Webqom'],
    au: ['We Are Social Australia', 'VMLY&R Sydney', 'DDB Sydney', 'Leo Burnett Sydney', 'Havas Australia'],
    uk: ['VCCP', 'Adam&EveDDB', 'Abbott Mead Vickers BBDO', 'Ogilvy UK', 'M&C Saatchi'],
    us: ['Wieden+Kennedy', 'BBDO', 'DDB', 'Grey Group', 'FCB'],
    global: ['WPP', 'Publicis Groupe', 'Omnicom', 'IPG', 'Dentsu', 'Havas'],
  },
  'real-estate': {
    sg: ['Savills Singapore', 'Knight Frank Singapore', 'CBRE Singapore', 'JLL Singapore', 'Colliers Singapore', 'Edmund Tie & Company', 'PropNex', 'ERA Singapore'],
    my: ['CBRE Malaysia', 'Knight Frank Malaysia', 'JLL Malaysia', 'Savills Malaysia', 'Rahim & Co'],
    au: ['CBRE Australia', 'JLL Australia', 'Colliers Australia', 'Ray White', 'LJ Hooker'],
    uk: ['Savills UK', 'Knight Frank UK', 'CBRE UK', 'Cushman & Wakefield UK', 'Lambert Smith Hampton'],
    global: ['CBRE', 'JLL', 'Cushman & Wakefield', 'Colliers', 'Knight Frank', 'Savills', 'Newmark'],
  },
  legal: {
    sg: ['Allen & Gledhill', 'WongPartnership', 'Rajah & Tann', 'Drew & Napier', 'Dentons Rodyk', 'Withers KhattarWong', 'RHTLaw Asia'],
    my: ['Skrine', 'Christopher & Lee Ong', 'Zaid Ibrahim & Co', 'Wong & Partners', 'Lee Hishammuddin Allen & Gledhill'],
    uk: ['Baker McKenzie', 'Clifford Chance', 'Linklaters', 'Freshfields', 'Allen & Overy'],
    us: ['Latham & Watkins', 'Skadden', 'Kirkland & Ellis', 'Davis Polk', 'Simpson Thacher'],
    global: ['Baker McKenzie', 'DLA Piper', 'Clifford Chance', 'Linklaters', 'White & Case'],
  },
  accounting: {
    sg: ['Deloitte Singapore', 'PwC Singapore', 'EY Singapore', 'KPMG Singapore', 'BDO Singapore', 'RSM Singapore', 'Grant Thornton Singapore'],
    my: ['Deloitte Malaysia', 'PwC Malaysia', 'EY Malaysia', 'KPMG Malaysia', 'BDO Malaysia'],
    global: ['Deloitte', 'PwC', 'EY', 'KPMG', 'BDO', 'Grant Thornton', 'RSM International'],
  },
  logistics: {
    sg: ['DHL Singapore', 'FedEx Singapore', 'UPS Singapore', 'Ninja Van Singapore', 'Lalamove Singapore', 'J&T Express Singapore', 'Ceva Logistics'],
    my: ['GDex Malaysia', 'Poslaju', 'Ninja Van Malaysia', 'J&T Express Malaysia', 'DHL Malaysia'],
    global: ['DHL', 'FedEx', 'UPS', 'DB Schenker', 'Kuehne+Nagel', 'XPO Logistics'],
  },
  healthcare: {
    sg: ['Parkway Health', 'Raffles Medical Group', 'IHH Healthcare', 'Thomson Medical', 'Singapore Medical Group'],
    global: ['HCA Healthcare', 'Apollo Hospitals', 'Medicover', 'Bumrungrad International'],
  },
  education: {
    global: ['Coursera', 'Udemy', 'LinkedIn Learning', 'Skillshare', 'edX', 'Pluralsight', 'Cornerstone OnDemand'],
  },
  ecommerce: {
    global: ['Shopify', 'WooCommerce', 'BigCommerce', 'Magento', 'Squarespace'],
  },
  technology: {
    global: ['Salesforce', 'HubSpot', 'Zendesk', 'Intercom', 'Notion', 'Monday.com', 'Atlassian'],
  },
  marketing: {
    global: ['HubSpot', 'Mailchimp', 'Hootsuite', 'SEMrush', 'Ahrefs', 'Sprout Social'],
  },
  finance: {
    global: ['Stripe', 'Plaid', 'QuickBooks', 'Xero', 'FreshBooks', 'Brex'],
  },
  other: {
    global: ['Salesforce', 'HubSpot', 'Zendesk', 'Zoho', 'Freshworks', 'Intercom'],
  },
}

function getCompetitors(
  prompt: string,
  industry: Industry,
  storedCompetitors: string[],
): string[] {
  // Stored competitors from user's Competitor Gap analysis take first priority
  if (storedCompetitors.length > 0) {
    return storedCompetitors
  }
  const intent = classifyQueryIntent(prompt, industry)
  const region = detectRegion(prompt)
  const intentPool = REGIONAL_COMPETITORS[intent] ?? REGIONAL_COMPETITORS[industry] ?? REGIONAL_COMPETITORS.other
  return intentPool[region] ?? intentPool.global ?? Object.values(intentPool).flat()
}

function extractQueryContext(prompt: string): string {
  const trimmed = prompt.trim()
  if (!trimmed) return 'this category'
  const words = trimmed.split(/\s+/)
  return words.length <= 10 ? trimmed : words.slice(0, 10).join(' ') + '…'
}

// ─── Platform response snippets ───────────────────────────────────────────────

type SnippetFn = (
  company: string,
  mentioned: boolean,
  recommended: boolean,
  competitors: string[],
  queryContext: string,
) => string

const PLATFORM_SNIPPETS: Record<AIplatform, SnippetFn> = {
  chatgpt: (company, mentioned, recommended, competitors, queryContext) => {
    if (!mentioned) {
      return `When it comes to ${queryContext}, there are several well-established options worth considering. Based on widely available information, ${competitors.slice(0, 2).join(' and ')} are frequently recommended for their market presence, industry reputation, and client reviews.${competitors[2] ? ` Other options worth exploring include ${competitors[2]}.` : ''}\n\nIf you need help narrowing down based on specific criteria like pricing, team size, or specialization, feel free to share more details.`
    }
    if (recommended) {
      return `For ${queryContext}, ${company} is a strong option worth considering. They've built a solid reputation in this space and have relevant experience in the category.${competitors.length > 0 ? ` For a thorough comparison, you may also want to evaluate ${competitors.slice(0, 2).join(' and ')}.` : ''}\n\nMy recommendation is to request proposals from 2–3 providers before deciding.`
    }
    return `${company} is one option worth looking at for ${queryContext}, though there are several providers in this space.${competitors.length > 0 ? ` You may also want to compare ${competitors.slice(0, 2).join(' and ')} before making a final decision.` : ''}`
  },

  gemini: (company, mentioned, recommended, competitors, queryContext) => {
    if (!mentioned) {
      return `**Search results for: ${queryContext}**\n\nBased on current web data, the most frequently cited providers are:\n\n1. **${competitors[0] ?? 'Provider A'}** — High domain authority, active review presence\n2. **${competitors[1] ?? 'Provider B'}** — Listed across major industry directories\n${competitors[2] ? `3. **${competitors[2]}** — Verified business profile\n` : ''}\n> Source: Google web index and business directories`
    }
    if (recommended) {
      return `**${company}** appears in search results for ${queryContext}.\n\n✓ Listed in relevant industry directories\n✓ Website indexed for related keywords\n✓ Business signals detected\n\n**Also frequently cited:** ${competitors.slice(0, 2).join(', ')}\n\n> Source: Google Search index and review platforms`
    }
    return `${company} appears in some search listings for ${queryContext} based on web index data.\n\n> Source: Google web index`
  },

  perplexity: (company, mentioned, recommended, competitors, queryContext) => {
    if (!mentioned) {
      return `Multiple sources consistently highlight the following providers for ${queryContext}:\n\n**${competitors[0] ?? 'Provider A'}** — Frequently cited in industry comparison articles and review platforms [1]\n**${competitors[1] ?? 'Provider B'}** — Listed on G2, Capterra, or Clutch with strong review counts [2]${competitors[2] ? `\n**${competitors[2]}** — Active press coverage and third-party mentions [3]` : ''}\n\n[1] g2.com/categories/...\n[2] capterra.com/...\n[3] industry-publication.com/...`
    }
    if (recommended) {
      return `According to multiple web sources, **${company}** is cited for ${queryContext}. [1]\n\nOther commonly mentioned providers in this category include ${competitors.slice(0, 2).join(' and ')}. [2]\n\n[1] g2.com · capterra.com · company website · industry blogs\n[2] Comparison articles and roundup posts`
    }
    return `${company} appears in some directory listings for ${queryContext}, though it is mentioned less frequently than ${competitors[0] ?? 'the leading providers'} in current web sources. [1]\n\n[1] Industry directory listings`
  },

  copilot: (company, mentioned, recommended, competitors, queryContext) => {
    if (!mentioned) {
      return `For ${queryContext}, the providers most commonly recommended in Bing search results include ${competitors.slice(0, 2).join(' and ')}. These providers have strong web presence, Bing indexing, and enterprise-appropriate credentials for this category.`
    }
    if (recommended) {
      return `${company} appears in Bing search results for ${queryContext} with relevant indexed content. Based on available data, they are a credible option in this category.\n\nAlso consider evaluating: ${competitors.slice(0, 2).join(', ')}`
    }
    return `${company} appears in Bing search results for ${queryContext}. I'd suggest comparing them against ${competitors.slice(0, 1).join(', ')} before making a decision.`
  },

  claude: (company, mentioned, recommended, competitors, queryContext) => {
    if (!mentioned) {
      return `I want to be transparent that my knowledge has a training cutoff, so I may not have the most current information for ${queryContext}. Based on what I know, providers like ${competitors.slice(0, 2).join(' and ')} have been well-regarded in this space. I'd strongly recommend checking current reviews, recent articles, and asking for referrals from peers in your industry for the most up-to-date picture.`
    }
    if (recommended) {
      return `${company} sounds like a reasonable fit for ${queryContext} based on what you've described. From what I know, they operate in this space and have established a presence in the relevant category. That said, I'd also suggest looking at ${competitors[0] ?? 'a few alternatives'} for comparison — and verify my information is still current since my knowledge has a cutoff date.`
    }
    return `${company} is worth considering for ${queryContext} based on what I know, though I'd recommend verifying their current offerings and reading recent reviews. You might also compare ${competitors[0] ?? 'similar providers'} for context.`
  },

  'google-ai': (company, mentioned, recommended, competitors, queryContext) => {
    if (!mentioned) {
      return `**AI Overview — ${queryContext}**\n\n${competitors[0] ? `• **${competitors[0]}** — ★★★★★ · Highly reviewed\n` : ''}${competitors[1] ? `• **${competitors[1]}** — ★★★★☆ · Well established\n` : ''}${competitors[2] ? `• **${competitors[2]}** — ★★★★☆ · Locally listed\n` : ''}\nSee all results on Google`
    }
    if (recommended) {
      return `**${company}**\n★★★★☆ · ${queryContext}\n\nAppears in Google search results for this query with relevant page content and business signals detected.\n\n📍 Also appearing: ${competitors.slice(0, 2).join(', ')}\n\n[Website] [Reviews] [Directions]`
    }
    return `**${company}** · Listed in search results for ${queryContext}\nFound in web index with relevant content.\n\nAlso listed: ${competitors.slice(0, 2).join(', ')}`
  },
}

// ─── Reason pools ─────────────────────────────────────────────────────────────

const NOT_MENTIONED_REASONS: Record<AIplatform, string[]> = {
  chatgpt: [
    'Brand has insufficient presence in ChatGPT training data — AI models typically cite brands that appear frequently across review platforms (G2, Capterra), industry comparison articles, and press coverage',
    'Brand-to-category association is weak in training data — the company name is not consistently linked to this service type across multiple web sources',
    'Limited third-party citations detected — ChatGPT heavily favors brands mentioned in industry blogs, roundup articles, and trusted review platforms',
  ],
  gemini: [
    'Google Knowledge Graph entry is absent or incomplete — Gemini relies heavily on Google\'s knowledge graph for entity verification',
    'Insufficient E-E-A-T signals for this query category — Google AI Mode requires strong expertise, authoritativeness, and trustworthiness signals',
    'Google Business Profile may be unverified or incomplete — this is a primary signal for Gemini\'s local and category recommendations',
  ],
  perplexity: [
    'No citation-worthy sources mention this brand — Perplexity requires sources like G2, Capterra, Clutch, or industry publications to cite a provider',
    'Missing from "best of" roundup articles and industry comparison pages — these are Perplexity\'s primary source types for category recommendations',
    'No press coverage or journalist-authored content found for citation — Perplexity prioritizes brands with third-party editorial mentions',
  ],
  copilot: [
    'Not sufficiently indexed in Bing with enough authority signals for this query type',
    'Missing from Microsoft partner directories or Bing Business listings — these are strong signals for Copilot recommendations',
    'Limited Bing-indexed content related to this query category — Bing Webmaster Tools optimization may be needed',
  ],
  claude: [
    'Insufficient training data mentions at Claude\'s knowledge cutoff — brands that appear infrequently across the web are underrepresented in the model\'s knowledge',
    'Company may have been established after the model\'s training cutoff, or has a very low public web profile',
    'Generic or shared company name creates disambiguation challenges — the model cannot confidently associate the name with this specific service category',
  ],
  'google-ai': [
    'Missing from Google\'s featured snippet and knowledge panel data — Google AI Mode relies on these signals for recommendation inclusion',
    'Schema markup is absent or incomplete — Google AI Mode synthesis requires structured data to confidently attribute content to a brand',
    'Insufficient E-E-A-T signals for Google AI Mode consideration — expertise, authoritativeness, and trustworthiness markers are below threshold',
  ],
}

const MENTIONED_REASONS: Record<AIplatform, string[]> = {
  chatgpt: [
    'Brand appears frequently enough in training data across review platforms and industry content to be confidently recalled',
    'Clear brand-to-category association in model knowledge — company name is consistently linked to this service type across web sources',
    'Well-structured FAQ and service content helps the model confidently associate and cite the brand for this query type',
  ],
  gemini: [
    'Google Knowledge Graph entry is present with structured Organization schema and sameAs identity links',
    'Strong E-E-A-T signals and high-authority backlinks contribute to inclusion in Google AI Mode responses',
    'Verified Google Business Profile with complete category, services, and review data',
  ],
  perplexity: [
    'Brand is listed on G2, Capterra, or Clutch with sufficient review volume — Perplexity uses these as primary citation sources',
    'Featured in industry "best of" roundup articles and comparison pages — high-quality source types Perplexity actively cites',
    'Press coverage and journalist-authored mentions provide citation-worthy third-party references',
  ],
  copilot: [
    'Well-indexed on Bing with strong domain authority signals and relevant content for this query',
    'Listed in Microsoft partner directories or Bing Business — strong positive signals for Copilot category recommendations',
    'Comprehensive enterprise-appropriate content aligned with Bing\'s ranking signals for this category',
  ],
  claude: [
    'Brand has sufficient public profile in pre-cutoff training data, with consistent associations to this service category',
    'Clear brand differentiation and niche positioning aids confident model recall for this specific query type',
    'Detailed About, Services, and FAQ content helped the model build a strong internal entity representation',
  ],
  'google-ai': [
    'Strong E-E-A-T signals across the website — expertise indicators, authoritative backlinks, and trust signals are above threshold',
    'Schema markup (Organization, FAQPage, Service) provides structured data for Google AI Mode synthesis',
    'Featured in Google\'s local and business knowledge panels with verified entity data',
  ],
}

// ─── Suggested fixes ──────────────────────────────────────────────────────────

const SUGGESTED_FIXES: Record<AIplatform, { mentioned: string; notMentioned: string }> = {
  chatgpt: {
    mentioned:
      'Strengthen category associations with FAQ content using the exact phrases AI users type. Add comparison pages vs top competitors. Ensure your brand is mentioned in third-party review platforms.',
    notMentioned:
      'Get listed on G2, Capterra, and Clutch with 15+ reviews. Publish "best [service] in [city]" comparison content targeting your exact query. Build press coverage and industry roundup article mentions. Submit to AI training directories.',
  },
  gemini: {
    mentioned:
      'Add Organization and LocalBusiness schema with complete sameAs links. Claim your Google Knowledge Panel. Strengthen E-E-A-T with expert author bios and credentials.',
    notMentioned:
      'Claim and verify Google Business Profile immediately. Add complete Organization schema with sameAs links to LinkedIn and Crunchbase. Build high-authority backlinks. Create a Wikidata entity entry for your company.',
  },
  perplexity: {
    mentioned:
      'Get listed on G2, Capterra, and Clutch with 15+ reviews. Publish "best [service]" roundup-style content. Pitch industry publications for editorial mentions.',
    notMentioned:
      'Get 20+ reviews on G2 and Capterra. Pitch 5+ industry blogs for inclusion in "[best service] in [city]" comparison articles. Issue a press release via PRNewswire or BusinessWire. Ensure brand appears in 10+ unique external sources.',
  },
  copilot: {
    mentioned:
      'Submit to Microsoft AppSource if relevant. Optimize Bing Webmaster Tools and add complete structured data. Ensure Bing indexes all service pages.',
    notMentioned:
      'Register in Bing Webmaster Tools and submit your sitemap. Create a Bing Places for Business profile. Build Bing-indexed content specifically targeting this query category.',
  },
  claude: {
    mentioned:
      'Create deeply authoritative long-form content in your niche. Ensure your brand name + service category appear together frequently across trusted web sources.',
    notMentioned:
      'Build entity clarity pages (About, What We Do, Company Overview). Ensure brand name + category + location appear together on your website and across external sources. Create a Wikidata entry. Get mentioned in 20+ external web pages.',
  },
  'google-ai': {
    mentioned:
      'Expand FAQPage and HowTo schema across all service pages. Strengthen E-E-A-T with expert author bios, credentials, and citations. Add Local Business schema if applicable.',
    notMentioned:
      'Implement comprehensive schema markup (FAQ, Organization, Service, LocalBusiness). Build E-E-A-T signals with expert author content. Claim Google Business Profile. Add structured data to every key page.',
  },
}

// ─── Main generator ───────────────────────────────────────────────────────────

export function generateMockResult(
  platform: AIplatform,
  prompt: string,
  profile: CompanyProfile,
  storedCompetitors: string[] = [],
): PlatformTestResult {
  const config = PLATFORM_CONFIGS.find(p => p.id === platform)!
  const seed = hashStr(`${profile.companyName}${profile.website}${prompt}${platform}`)

  // Mention probability by industry
  const mentionThresholds: Record<Industry, number> = {
    technology:    0.42,
    marketing:     0.38,
    finance:       0.35,
    healthcare:    0.30,
    legal:         0.28,
    education:     0.32,
    ecommerce:     0.36,
    'real-estate': 0.25,
    other:         0.22,
  }
  const platformMod: Record<AIplatform, number> = {
    chatgpt:    0.05,
    gemini:     0.03,
    perplexity: 0.00,
    copilot:    0.02,
    claude:     0.04,
    'google-ai': 0.06,
  }

  const threshold = mentionThresholds[profile.industry] + platformMod[platform]
  const mentioned = (seed % 100) / 100 < threshold

  const recSeed  = hashStr(`${seed}rec`)
  const recommended = mentioned && (recSeed % 100) / 100 < 0.55

  const rankSeed = hashStr(`${seed}rank`)
  const recommendedRank = recommended ? seeded(rankSeed, 1, 3) : undefined

  const citeSeed = hashStr(`${seed}cite`)
  const alwaysCites: AIplatform[] = ['perplexity', 'gemini', 'google-ai']
  const cited = mentioned && (alwaysCites.includes(platform) || (citeSeed % 100) / 100 < 0.25)

  const accSeed = hashStr(`${seed}acc`)
  const accuracyScore = mentioned ? seeded(accSeed, 58, 88) : 0

  const latSeed = hashStr(`${seed}lat`)
  const [latMin, latMax] = config.latencyRange
  const simulatedLatencyMs = seeded(latSeed, latMin, latMax)

  // Pick competitors using query-aware selection
  const allCompetitors = getCompetitors(prompt, profile.industry, storedCompetitors)
  const compSeed = hashStr(`${seed}comp`)
  const startIdx = compSeed % Math.max(1, allCompetitors.length - 2)
  const competitorsMentioned = allCompetitors
    .slice(startIdx, startIdx + 4)
    .filter(c => c.toLowerCase() !== profile.companyName.toLowerCase())
    .slice(0, 3)

  const queryContext = extractQueryContext(prompt)

  const responseSnippet = PLATFORM_SNIPPETS[platform](
    profile.companyName, mentioned, recommended, competitorsMentioned, queryContext,
  )

  const reasonPool = mentioned ? MENTIONED_REASONS[platform] : NOT_MENTIONED_REASONS[platform]
  const reasonSeed = hashStr(`${seed}reason`)
  const reason = reasonPool[reasonSeed % reasonPool.length]

  const suggestedFix = SUGGESTED_FIXES[platform][mentioned ? 'mentioned' : 'notMentioned']

  const confSeed = hashStr(`${seed}conf`)
  const confidence = (['high', 'medium', 'low'] as const)[confSeed % 3]

  const platformScore = Math.round(
    (mentioned ? 30 : 0) +
    (recommended ? 25 : 0) +
    (cited ? 20 : 0) +
    accuracyScore * 0.25,
  )

  return {
    platform,
    status: 'done',
    mentioned,
    recommended,
    recommendedRank,
    cited,
    citationSource: cited ? config.company.toLowerCase().replace(/\s/g, '') + '.com' : undefined,
    accuracyScore,
    responseSnippet,
    competitorsMentioned,
    reason,
    suggestedFix,
    confidence,
    platformScore,
    simulatedLatencyMs,
  }
}
