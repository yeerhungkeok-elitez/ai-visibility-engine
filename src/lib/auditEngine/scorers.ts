import type { CategoryResult, ScoringIssue, ImpactLevel, EffortLevel, PriorityLabel } from '@/types'
import type { ExtractedWebsiteData } from './websiteData'

function priority(impact: ImpactLevel, effort: EffortLevel): PriorityLabel {
  if (impact === 'critical') return 'P1'
  if (impact === 'high' && effort === 'quick-win') return 'P1'
  if (impact === 'high') return 'P2'
  if (impact === 'medium' && effort === 'quick-win') return 'P2'
  if (impact === 'medium') return 'P3'
  return 'P4'
}

// ─── 1. Entity Clarity ────────────────────────────────────────────────────────

export function scoreEntityClarity(d: ExtractedWebsiteData): CategoryResult {
  const issues: ScoringIssue[] = []
  const passedChecks: string[] = []
  let score = 100

  if (d.hasAboutPage) {
    passedChecks.push('About / brand page exists')
  } else {
    score -= 18
    issues.push({
      id: 'ec-1',
      title: 'No dedicated About / Brand page',
      description: 'Your site has no clearly structured brand entity page for AI systems to reference.',
      whyItMatters: 'LLMs build entity understanding primarily from About pages with consistent NAP data, Organization schema, and sameAs links. Without one, your brand appears ambiguous and is less likely to be cited.',
      fix: 'Create a /about page with company name, founding year, mission, leadership, and add Organization JSON-LD with sameAs links to LinkedIn, Crunchbase, and your social profiles.',
      impact: 'high',
      effort: 'quick-win',
      priority: priority('high', 'quick-win'),
    })
  }

  if (d.hasTeamPage) {
    passedChecks.push('Team / people page present')
  } else {
    score -= 9
    issues.push({
      id: 'ec-2',
      title: 'No Team or People page',
      description: 'There are no named individuals associated with your brand online.',
      whyItMatters: 'AI assistants cross-reference people to verify brand legitimacy. Named, linked individuals (especially with LinkedIn profiles) dramatically increase entity trustworthiness scores.',
      fix: 'Add a /team page with each person\'s name, role, bio, and a link to their LinkedIn. Add Person schema for key team members.',
      impact: 'medium',
      effort: 'quick-win',
      priority: priority('medium', 'quick-win'),
    })
  }

  if (d.hasGoogleKnowledgePanel) {
    passedChecks.push('Google Knowledge Panel claimed')
  } else {
    score -= 17
    issues.push({
      id: 'ec-3',
      title: 'No Google Knowledge Panel',
      description: 'Your brand does not have a verified Knowledge Panel in Google Search.',
      whyItMatters: 'Google\'s Knowledge Graph is a primary training and retrieval source for many LLMs. A Knowledge Panel signals your entity is verified and understood by the world\'s largest knowledge graph.',
      fix: 'Claim your Google Business Profile, ensure your Wikipedia/Wikidata entry exists, add complete Organization schema, and maintain consistent NAP across the web.',
      impact: 'high',
      effort: 'complex',
      priority: priority('high', 'complex'),
    })
  }

  if (d.hasWikipediaPage || d.hasWikidataEntry) {
    passedChecks.push('Wikipedia / Wikidata entry found')
  } else {
    score -= 13
    issues.push({
      id: 'ec-4',
      title: 'No Wikipedia or Wikidata entry',
      description: 'Your company has no presence in Wikipedia or Wikidata.',
      whyItMatters: 'Wikipedia and Wikidata are extremely high-trust knowledge sources that LLMs were heavily trained on. Entities with Wikidata QIDs are far more likely to be cited by ChatGPT, Perplexity, and similar tools.',
      fix: 'Create a Wikidata item for your company (wikidata.org). If your company meets Wikipedia\'s notability standards, create or request a Wikipedia article. Ensure sameAs in your schema points to the Wikidata QID.',
      impact: 'high',
      effort: 'complex',
      priority: priority('high', 'complex'),
    })
  }

  if (d.crunchbaseUrl) {
    passedChecks.push('Crunchbase profile found')
  } else {
    score -= 8
    issues.push({
      id: 'ec-5',
      title: 'No Crunchbase profile',
      description: 'Your company is absent from Crunchbase, a widely referenced B2B knowledge source.',
      whyItMatters: 'Crunchbase is a structured data source that AI tools use to look up company details. It contributes to entity disambiguation and is listed as a sameAs target in recommended Organization schema.',
      fix: 'Create a free Crunchbase profile at crunchbase.com. Add the Crunchbase URL as a sameAs value in your Organization JSON-LD.',
      impact: 'medium',
      effort: 'quick-win',
      priority: priority('medium', 'quick-win'),
    })
  }

  if (d.socialProfiles.length >= 3) {
    passedChecks.push(`${d.socialProfiles.length} social profiles linked`)
  } else {
    score -= 6
    issues.push({
      id: 'ec-6',
      title: 'Fewer than 3 social profiles linked',
      description: `Only ${d.socialProfiles.length} social profile(s) are linked from your website.`,
      whyItMatters: 'AI systems use sameAs links to corroborate brand identity across platforms. Each verified social profile reduces entity ambiguity and strengthens your brand\'s digital footprint.',
      fix: 'Add sameAs links in your Organization schema for every major platform: LinkedIn, Twitter/X, Facebook, YouTube, and GitHub if relevant.',
      impact: 'low',
      effort: 'quick-win',
      priority: priority('low', 'quick-win'),
    })
  }

  if (d.napConsistencyPct >= 80) {
    passedChecks.push('NAP consistency is strong')
  } else if (d.napConsistencyPct >= 60) {
    score -= 9
    issues.push({
      id: 'ec-7',
      title: 'Inconsistent NAP data across the web',
      description: `NAP (Name, Address, Phone) consistency is ${d.napConsistencyPct}% — below the 80% threshold.`,
      whyItMatters: 'AI crawlers aggregate your entity data from multiple sources. Conflicting business names, addresses, or phone numbers create confusion and reduce confidence in citing your brand as an authoritative source.',
      fix: 'Audit your business listings with a tool like Moz Local or BrightLocal. Standardize your exact business name, address format, and phone number across all platforms.',
      impact: 'medium',
      effort: 'medium',
      priority: priority('medium', 'medium'),
    })
  } else {
    score -= 16
    issues.push({
      id: 'ec-7',
      title: 'Poor NAP consistency across the web',
      description: `NAP consistency is only ${d.napConsistencyPct}% — critically below threshold.`,
      whyItMatters: 'AI crawlers aggregate your entity data from multiple sources. Conflicting business names, addresses, or phone numbers create confusion and reduce confidence in citing your brand.',
      fix: 'Audit listings with Moz Local or BrightLocal. Standardize your exact business name, address format, and phone number across all platforms and update immediately.',
      impact: 'high',
      effort: 'medium',
      priority: priority('high', 'medium'),
    })
  }

  return {
    id: 'entity-clarity',
    name: 'Entity Clarity',
    score: Math.max(0, Math.min(100, score)),
    weight: 0.12,
    description: 'How clearly AI systems can identify, verify, and trust your brand as a distinct entity',
    issues,
    passedChecks,
  }
}

// ─── 2. AEO Content Structure ─────────────────────────────────────────────────

export function scoreAeoContentStructure(d: ExtractedWebsiteData): CategoryResult {
  const issues: ScoringIssue[] = []
  const passedChecks: string[] = []
  let score = 100

  if (d.hasFaqPage && d.faqItemCount >= 5) {
    passedChecks.push('FAQ page with 5+ items')
  } else {
    score -= 20
    issues.push({
      id: 'aeo-1',
      title: 'No FAQ page or insufficient Q&A content',
      description: 'Your site lacks a dedicated FAQ page — the primary format AI assistants extract direct answers from.',
      whyItMatters: 'AI answer engines (ChatGPT, Perplexity, Gemini) are optimized to extract and return direct question–answer pairs. FAQPage schema-backed content is cited 3× more often than general prose in AI-generated responses.',
      fix: 'Create a /faq page with 10–20 Q&A pairs targeting your most common customer questions. Structure each as an H2 question with a clear, concise 2–3 sentence answer, then add FAQPage JSON-LD.',
      impact: 'critical',
      effort: 'quick-win',
      priority: priority('critical', 'quick-win'),
    })
  }

  const questionRatio = d.totalH2Headings > 0 ? d.questionHeadings / d.totalH2Headings : 0
  if (questionRatio >= 0.15) {
    passedChecks.push('Good ratio of question-format headings')
  } else {
    score -= 15
    issues.push({
      id: 'aeo-2',
      title: 'Very few question-format headings',
      description: `Only ${d.questionHeadings} of ${d.totalH2Headings} H2 headings (${Math.round(questionRatio * 100)}%) are phrased as questions.`,
      whyItMatters: 'Voice search and AI assistant queries are almost entirely question-based. Pages with interrogative headings (Who/What/How/Why/When) directly match how AI retrieves answers and selects content for featured snippets.',
      fix: 'Rewrite declarative section headings as questions: "Our Features" → "What features does [Product] include?", "How We Work" → "How does [Company] work?"',
      impact: 'high',
      effort: 'quick-win',
      priority: priority('high', 'quick-win'),
    })
  }

  if (d.hasGlossaryPage) {
    passedChecks.push('Glossary / definitions page exists')
  } else {
    score -= 10
    issues.push({
      id: 'aeo-3',
      title: 'No glossary or definitions page',
      description: 'Your site does not contain a glossary or industry terminology reference.',
      whyItMatters: 'Definition-style content ("What is X?") is the #1 format AI assistants pull from for explanatory responses. A glossary makes you the authoritative definitional source in your industry.',
      fix: 'Create a /glossary page defining 20–50 industry terms. Format each as: term (H2 or H3), 2-sentence definition, usage context. Add DefinedTerm or Glossary schema.',
      impact: 'medium',
      effort: 'medium',
      priority: priority('medium', 'medium'),
    })
  }

  if (d.conversationalScore >= 60) {
    passedChecks.push('Content uses conversational, answer-ready structure')
  } else if (d.conversationalScore >= 40) {
    score -= 10
    issues.push({
      id: 'aeo-4',
      title: 'Content structure is not optimised for AI extraction',
      description: 'Page content reads as marketing copy rather than structured information.',
      whyItMatters: 'LLMs extract "answer candidates" — short, self-contained paragraphs that directly follow a question. Marketing-heavy copy with vague claims is rarely selected for AI-generated responses.',
      fix: 'After each section heading, add a single-sentence direct answer (a "lede" sentence), then expand. This mirrors how Wikipedia structures entries — the format LLMs were most trained on.',
      impact: 'high',
      effort: 'medium',
      priority: priority('high', 'medium'),
    })
  } else {
    score -= 18
    issues.push({
      id: 'aeo-4',
      title: 'Content is not structured for AI answer extraction',
      description: 'Page content is dense marketing prose with no answer-ready formatting.',
      whyItMatters: 'LLMs extract "answer candidates" from short, self-contained paragraphs that directly follow a question. Marketing copy with vague claims is almost never selected for AI-generated responses.',
      fix: 'Rewrite key pages using the "inverted pyramid": start with the direct answer (1–2 sentences), then expand with supporting evidence. Follow the Wikipedia content model.',
      impact: 'critical',
      effort: 'medium',
      priority: priority('critical', 'medium'),
    })
  }

  if (d.featuredSnippetTargets >= 8) {
    passedChecks.push('Strong featured snippet / PAA targeting')
  } else {
    score -= 9
    issues.push({
      id: 'aeo-5',
      title: 'Low featured snippet / PAA coverage',
      description: `Only ${d.featuredSnippetTargets} pages are optimised for featured snippets or People Also Ask results.`,
      whyItMatters: 'Featured snippets and PAA boxes are the primary interface between traditional search and AI overviews. Content that already wins these positions is directly ingested by AI search products like SearchGPT and AI Overviews.',
      fix: 'Identify your top 20 informational queries in Google Search Console. For each, create a 40–60 word direct-answer paragraph immediately following an H2 question. Target definition, list, and table formats.',
      impact: 'medium',
      effort: 'medium',
      priority: priority('medium', 'medium'),
    })
  }

  return {
    id: 'aeo-content-structure',
    name: 'AEO Content Structure',
    score: Math.max(0, Math.min(100, score)),
    weight: 0.15,
    description: 'How well your content is structured for extraction and citation by AI answer engines',
    issues,
    passedChecks,
  }
}

// ─── 3. GEO Authority Signals ─────────────────────────────────────────────────

export function scoreGeoAuthoritySignals(d: ExtractedWebsiteData): CategoryResult {
  const issues: ScoringIssue[] = []
  const passedChecks: string[] = []
  let score = 100

  if (d.domainAuthority >= 50) {
    passedChecks.push(`Domain Authority ${d.domainAuthority} — strong`)
  } else if (d.domainAuthority >= 30) {
    score -= 9
    issues.push({
      id: 'geo-1',
      title: 'Moderate domain authority — limited citation potential',
      description: `Domain Authority is ${d.domainAuthority}/100. LLMs prefer high-DA sources for citation.`,
      whyItMatters: 'Generative AI models weight domain authority when deciding which sources to cite. Sites with DA < 40 are rarely surfaced as primary sources in AI-generated content, even if their on-page content is excellent.',
      fix: 'Invest in link-building through: guest posts on industry publications, data-driven studies that attract natural links, PR campaigns targeting tech/industry media, and partnerships with complementary SaaS products.',
      impact: 'medium',
      effort: 'complex',
      priority: priority('medium', 'complex'),
    })
  } else {
    score -= 16
    issues.push({
      id: 'geo-1',
      title: 'Low domain authority — rarely cited by AI',
      description: `Domain Authority is only ${d.domainAuthority}/100 — below the threshold for AI citation.`,
      whyItMatters: 'Generative AI models weight domain authority heavily when deciding which sources to cite. Sites with DA < 30 are almost never surfaced as primary sources in AI-generated content.',
      fix: 'Build domain authority through: high-quality backlinks from industry publications, original research, digital PR, and being referenced in roundup articles on DA 50+ sites.',
      impact: 'high',
      effort: 'complex',
      priority: priority('high', 'complex'),
    })
  }

  if (d.pressmentions >= 10) {
    passedChecks.push('10+ press mentions found')
  } else if (d.pressmentions >= 5) {
    score -= 8
    issues.push({
      id: 'geo-2',
      title: 'Sparse press coverage',
      description: `Only ${d.pressmentions} press mentions detected across news and media sites.`,
      whyItMatters: 'Press coverage in established publications is a strong GEO signal. LLMs are trained on news corpora and heavily weight companies that appear in editorial content vs. self-published material.',
      fix: 'Engage a B2B PR agency or use HARO/Connectively to secure expert commentary in industry publications. Aim for 2–3 publications per month to build a media footprint.',
      impact: 'medium',
      effort: 'complex',
      priority: priority('medium', 'complex'),
    })
  } else {
    score -= 15
    issues.push({
      id: 'geo-2',
      title: 'Near-zero press and media coverage',
      description: `Only ${d.pressmentions} press mentions found — your brand is essentially invisible in editorial media.`,
      whyItMatters: 'Press coverage in established publications is a primary GEO signal. LLMs trained on news corpora heavily favour companies that appear in editorial content. Zero press presence means LLMs have no independent corroboration of your brand.',
      fix: 'Start with HARO/Connectively to get quoted as an expert in your industry. Target 1 publication placement per month. Publish a data-driven study or industry report that journalists will cover organically.',
      impact: 'high',
      effort: 'complex',
      priority: priority('high', 'complex'),
    })
  }

  if (d.expertBylines) {
    passedChecks.push('Expert-authored content with bylines')
  } else {
    score -= 12
    issues.push({
      id: 'geo-3',
      title: 'No expert bylines on content',
      description: 'Blog and content pages lack named authors with visible credentials.',
      whyItMatters: 'Google\'s E-E-A-T (Experience, Expertise, Authority, Trust) framework directly impacts which content AI Overviews cite. Content without expert authorship is deprioritised in AI-generated responses that require accurate information.',
      fix: 'Add author bio boxes to all blog posts and guides. Link each author to their LinkedIn profile. Add Person schema for each author with relevant credentials. Consider appointing a formal "Director of Content" or "Chief Research Officer" role.',
      impact: 'high',
      effort: 'medium',
      priority: priority('high', 'medium'),
    })
  }

  if (d.referringDomains >= 150) {
    passedChecks.push(`${d.referringDomains} referring domains — strong backlink diversity`)
  } else if (d.referringDomains >= 75) {
    score -= 6
  } else {
    score -= 12
    issues.push({
      id: 'geo-4',
      title: 'Low referring domain diversity',
      description: `Only ${d.referringDomains} unique domains link to your site — limiting perceived authority.`,
      whyItMatters: 'Link diversity signals breadth of industry recognition. AI systems that use retrieval-augmented generation prioritise sources that are widely referenced from many independent domains.',
      fix: 'Focus link-building on acquiring links from diverse domains (not just volume). Target industry directories, partner pages, podcast mentions, conference speaker bios, and guest contributions.',
      impact: 'medium',
      effort: 'complex',
      priority: priority('medium', 'complex'),
    })
  }

  if (d.industryAwards >= 2) {
    passedChecks.push('Industry awards / recognition present')
  } else {
    score -= 8
    issues.push({
      id: 'geo-5',
      title: 'No industry awards or recognition',
      description: 'Your site displays no industry awards, rankings, or formal recognitions.',
      whyItMatters: 'Award mentions in third-party publications and award-winner listings create high-quality, structured entity signals. G2 Leader badges, Gartner recognitions, and industry awards all get indexed and referenced by AI systems.',
      fix: 'Apply for relevant industry awards (G2 Best Software, Capterra Top 20, etc.). Display badges prominently and link back to the award listing page — this creates bidirectional entity validation.',
      impact: 'medium',
      effort: 'medium',
      priority: priority('medium', 'medium'),
    })
  }

  if (d.academicCitations >= 1) {
    passedChecks.push('Academic or research citations found')
  } else {
    score -= 7
    issues.push({
      id: 'geo-6',
      title: 'No academic or research citations',
      description: 'Your content or brand is not referenced in any academic or research publications.',
      whyItMatters: 'Academic and research citations are the gold standard of AI trust signals. LLMs trained on research corpora treat academically-cited sources with significantly higher authority weight.',
      fix: 'Publish original industry research, salary reports, or benchmark studies that researchers will cite. Partner with a university or industry body to co-author a whitepaper.',
      impact: 'low',
      effort: 'complex',
      priority: priority('low', 'complex'),
    })
  }

  return {
    id: 'geo-authority-signals',
    name: 'GEO Authority Signals',
    score: Math.max(0, Math.min(100, score)),
    weight: 0.12,
    description: 'The strength of off-page authority signals that AI models use to validate your expertise',
    issues,
    passedChecks,
  }
}

// ─── 4. Technical SEO ─────────────────────────────────────────────────────────

export function scoreTechnicalSeo(d: ExtractedWebsiteData): CategoryResult {
  const issues: ScoringIssue[] = []
  const passedChecks: string[] = []
  let score = 100

  if (d.hasHttps) passedChecks.push('HTTPS enabled — secure connection')
  if (d.hasSitemap) passedChecks.push('XML sitemap present')
  if (d.hasRobotsTxt) passedChecks.push('robots.txt configured')
  if (d.mobileFriendly) passedChecks.push('Mobile-friendly layout confirmed')
  if (d.hasCanonicalTags) passedChecks.push('Canonical tags implemented')
  if (d.hasMetaTags) passedChecks.push('Meta title and description tags present')
  if (d.fid <= 100) passedChecks.push(`First Input Delay ${d.fid}ms — passing`)

  if (d.lcp <= 2.5) {
    passedChecks.push(`LCP ${d.lcp}s — Core Web Vital passing`)
  } else {
    score -= 12
    issues.push({
      id: 'tech-1',
      title: `LCP ${d.lcp}s — Largest Contentful Paint failing`,
      description: `Page load LCP is ${d.lcp}s, exceeding the 2.5s threshold for a "Good" rating.`,
      whyItMatters: 'AI content indexers (Googlebot AI crawlers, Bing Copilot crawlers) prioritise pages that load quickly. Slow LCP reduces crawl frequency and can exclude pages from AI-generated response pools. Google\'s AI Overview strongly correlates with Core Web Vitals passing.',
      fix: 'Optimise your hero image with WebP format and preload it in the <head>. Defer non-critical scripts. Use a CDN. Target LCP < 2.5s. Tools: PageSpeed Insights, Lighthouse.',
      impact: 'high',
      effort: 'medium',
      priority: priority('high', 'medium'),
    })
  }

  if (d.cls <= 0.1) {
    passedChecks.push(`CLS ${d.cls} — Layout Shift passing`)
  } else {
    score -= 9
    issues.push({
      id: 'tech-2',
      title: `CLS ${d.cls} — Cumulative Layout Shift failing`,
      description: `Layout shift score of ${d.cls} exceeds the 0.1 threshold.`,
      whyItMatters: 'High CLS signals an unstable, low-quality page experience to Google\'s ranking systems. Pages with poor CWV are down-ranked in both standard and AI-assisted search results.',
      fix: 'Set explicit width and height attributes on all images and embeds. Avoid inserting content above existing content. Reserve space for ads and dynamic elements. Use CSS aspect-ratio for media.',
      impact: 'medium',
      effort: 'medium',
      priority: priority('medium', 'medium'),
    })
  }

  if (d.brokenLinks === 0) {
    passedChecks.push('No broken links detected')
  } else {
    score -= Math.min(10, d.brokenLinks * 2)
    issues.push({
      id: 'tech-3',
      title: `${d.brokenLinks} broken links detected`,
      description: `${d.brokenLinks} internal or external links return 404 or error responses.`,
      whyItMatters: 'Broken links degrade crawl efficiency and signal poor site maintenance. AI crawlers may deprioritise sites with link rot, reducing indexing coverage of your content.',
      fix: 'Use Screaming Frog or Ahrefs to audit all links monthly. Fix internal 404s immediately. Replace or remove external broken links. Set up Google Search Console to monitor crawl errors.',
      impact: 'medium',
      effort: 'quick-win',
      priority: priority('medium', 'quick-win'),
    })
  }

  if (d.pageSpeedScore >= 70) {
    passedChecks.push(`PageSpeed score ${d.pageSpeedScore}/100`)
  } else if (d.pageSpeedScore >= 50) {
    score -= 8
    issues.push({
      id: 'tech-4',
      title: `PageSpeed score ${d.pageSpeedScore}/100 — below threshold`,
      description: 'Overall PageSpeed Insights performance score is below 70.',
      whyItMatters: 'Page speed is a confirmed ranking factor and directly impacts how frequently Googlebot and AI crawlers re-index your content. Faster sites are re-indexed more frequently, ensuring AI tools have your latest content.',
      fix: 'Run PageSpeed Insights (pagespeed.web.dev) and implement the top 3 recommendations. Common wins: enable gzip/Brotli compression, eliminate render-blocking resources, reduce unused CSS/JS.',
      impact: 'medium',
      effort: 'medium',
      priority: priority('medium', 'medium'),
    })
  } else {
    score -= 14
    issues.push({
      id: 'tech-4',
      title: `PageSpeed score ${d.pageSpeedScore}/100 — critical performance issue`,
      description: 'Performance score is critically low and will impact AI crawl frequency.',
      whyItMatters: 'Sites with very low PageSpeed scores are crawled less frequently, meaning AI systems may have outdated versions of your content. Combined with Core Web Vitals failures, this significantly reduces AI visibility.',
      fix: 'Conduct a full performance audit. Priority fixes: move to a faster host, implement lazy loading, minify all assets, remove unused plugins/scripts, and use a CDN like Cloudflare.',
      impact: 'high',
      effort: 'medium',
      priority: priority('high', 'medium'),
    })
  }

  return {
    id: 'technical-seo',
    name: 'Technical SEO',
    score: Math.max(0, Math.min(100, score)),
    weight: 0.10,
    description: 'Technical health and crawlability signals that enable AI systems to index your content',
    issues,
    passedChecks,
  }
}

// ─── 5. Schema Readiness ──────────────────────────────────────────────────────

export function scoreSchemaReadiness(d: ExtractedWebsiteData): CategoryResult {
  const issues: ScoringIssue[] = []
  const passedChecks: string[] = []

  // Points-based (additive)
  let score = 0

  if (d.hasOrganizationSchema) { score += 12; passedChecks.push('Organization schema implemented') }
  if (d.hasWebSiteSchema)       { score += 8;  passedChecks.push('WebSite schema with SearchAction') }
  if (d.hasBreadcrumbSchema)    { score += 6;  passedChecks.push('BreadcrumbList schema present') }

  if (d.hasFaqSchema) {
    score += 20
    passedChecks.push('FAQPage schema — high-value for AI extraction')
  } else {
    issues.push({
      id: 'schema-1',
      title: 'FAQPage schema missing — highest priority schema gap',
      description: 'No FAQPage JSON-LD detected on any page.',
      whyItMatters: 'FAQPage schema is the single most impactful schema type for AI visibility. It explicitly marks Q&A pairs for machine extraction and is the primary way AI Overviews, featured snippets, and voice assistants pull structured answers from your site.',
      fix: 'Add FAQPage JSON-LD to your FAQ page and any page with Q&A content. Use the @type FAQPage with mainEntity containing @type Question and acceptedAnswer. Aim for 5–10 pairs per page.',
      impact: 'critical',
      effort: 'quick-win',
      priority: priority('critical', 'quick-win'),
    })
  }

  if (d.hasArticleSchema) {
    score += 15
    passedChecks.push('Article / BlogPosting schema found')
  } else {
    issues.push({
      id: 'schema-2',
      title: 'No Article or BlogPosting schema',
      description: 'Blog posts and articles lack structured data markup.',
      whyItMatters: 'Article schema tells AI crawlers the type, author, date, and topic of your content — context that\'s used to assess recency and credibility. Without it, your articles are treated as generic web pages with no topical authority signals.',
      fix: 'Add Article or BlogPosting JSON-LD to every blog post. Include: headline, author (Person schema), datePublished, dateModified, image, and publisher.',
      impact: 'high',
      effort: 'medium',
      priority: priority('high', 'medium'),
    })
  }

  if (d.hasHowToSchema) {
    score += 12
    passedChecks.push('HowTo schema implemented')
  } else {
    issues.push({
      id: 'schema-3',
      title: 'HowTo schema missing on process pages',
      description: 'Step-by-step content exists but lacks HowTo structured markup.',
      whyItMatters: 'HowTo schema unlocks procedural rich results and explicitly signals expertise to AI systems. AI assistants frequently pull HowTo steps for task-based queries ("How to set up X"), and schema-marked content is significantly preferred.',
      fix: 'Identify all pages with step-by-step instructions. Add HowTo JSON-LD with @type HowTo, name, and step array containing HowToStep objects with name and text.',
      impact: 'high',
      effort: 'quick-win',
      priority: priority('high', 'quick-win'),
    })
  }

  if (d.hasPersonSchema) {
    score += 10
    passedChecks.push('Person schema for team/authors')
  } else {
    issues.push({
      id: 'schema-4',
      title: 'No Person schema for team members or authors',
      description: 'No Person structured data found on team, about, or author pages.',
      whyItMatters: 'Person schema links individuals to your organisation in the knowledge graph. It signals E-E-A-T to AI systems: that real, identifiable people with verifiable expertise are behind your content.',
      fix: 'Add Person JSON-LD to author bio pages and the team page. Include: name, jobTitle, worksFor (with Organisation reference), url (LinkedIn), and sameAs.',
      impact: 'medium',
      effort: 'quick-win',
      priority: priority('medium', 'quick-win'),
    })
  }

  if (d.hasReviewSchema) {
    score += 10
    passedChecks.push('Review / AggregateRating schema found')
  } else {
    issues.push({
      id: 'schema-5',
      title: 'No Review or AggregateRating schema',
      description: 'Customer reviews or ratings exist but are not marked up with schema.',
      whyItMatters: 'Review schema enables star ratings in search results and signals social proof to AI systems. AggregateRating data is used by AI tools to evaluate trustworthiness when recommending products or services.',
      fix: 'Add AggregateRating schema to your homepage or pricing page using ratings from G2, Capterra, or Trustpilot. Include ratingValue, reviewCount, and bestRating.',
      impact: 'medium',
      effort: 'quick-win',
      priority: priority('medium', 'quick-win'),
    })
  }

  if (d.hasProductSchema) {
    score += 7
    passedChecks.push('Product schema implemented')
  }

  if (d.hasSiteLinksSearchBox) {
    score += 0
    passedChecks.push('SiteLinksSearchBox schema active')
  }

  return {
    id: 'schema-readiness',
    name: 'Schema Readiness',
    score: Math.max(0, Math.min(100, score)),
    weight: 0.12,
    description: 'Breadth and quality of structured data markup that enables AI systems to understand your content',
    issues,
    passedChecks,
  }
}

// ─── 6. Content Depth ─────────────────────────────────────────────────────────

export function scoreContentDepth(d: ExtractedWebsiteData): CategoryResult {
  const issues: ScoringIssue[] = []
  const passedChecks: string[] = []
  let score = 100

  if (d.averageWordCount >= 900) {
    passedChecks.push(`Average page length ${d.averageWordCount} words — comprehensive`)
  } else if (d.averageWordCount >= 700) {
    score -= 8
    issues.push({
      id: 'cd-1',
      title: 'Average page content is below ideal length',
      description: `Average word count is ${d.averageWordCount} words — below the 900-word threshold for AI citation-quality content.`,
      whyItMatters: 'LLMs prefer comprehensive pages for citation. Research shows that AI-cited sources average 1,400+ words, as longer content signals more thorough treatment of a topic. Short pages are rarely selected as primary sources.',
      fix: 'Expand your top 10 pages to 1,000–1,500 words by adding: use case examples, comparison tables, step-by-step instructions, and an FAQ section at the bottom of each page.',
      impact: 'medium',
      effort: 'medium',
      priority: priority('medium', 'medium'),
    })
  } else {
    score -= 14
    issues.push({
      id: 'cd-1',
      title: 'Content is significantly too thin',
      description: `Average word count of ${d.averageWordCount} words is well below what AI systems require for citation-quality content.`,
      whyItMatters: 'Thin content is the #1 reason AI tools don\'t cite business websites. LLMs are trained to avoid short, low-information pages as citations. Pages under 500 words are almost never selected for AI-generated responses.',
      fix: 'Conduct a content audit. For every key page under 700 words, create a content expansion plan. Add: real customer examples, data and statistics, comparison sections, and deep-dive FAQs.',
      impact: 'high',
      effort: 'medium',
      priority: priority('high', 'medium'),
    })
  }

  const longPageRatio = d.totalPages > 0 ? d.pagesAbove1000Words / d.totalPages : 0
  if (longPageRatio >= 0.25) {
    passedChecks.push(`${d.pagesAbove1000Words} pages exceed 1,000 words`)
  } else {
    score -= 9
    issues.push({
      id: 'cd-2',
      title: 'Too few long-form, comprehensive pages',
      description: `Only ${d.pagesAbove1000Words} of ${d.totalPages} pages (${Math.round(longPageRatio * 100)}%) exceed 1,000 words.`,
      whyItMatters: 'Long-form content (1,500+ words) is the primary format AI models cite for complex informational queries. Comprehensive "pillar" pages covering a topic in full are selected 4× more often than short pages.',
      fix: 'Create or expand 5–10 "pillar" pages to 2,000+ words each, covering your core topics exhaustively. Use these as content hubs with internal links to supporting topic cluster pages.',
      impact: 'medium',
      effort: 'complex',
      priority: priority('medium', 'complex'),
    })
  }

  if (d.hasOriginalResearch) {
    passedChecks.push('Original research or data published')
  } else {
    score -= 13
    issues.push({
      id: 'cd-3',
      title: 'No original research or proprietary data',
      description: 'Your site publishes no original studies, surveys, reports, or proprietary data.',
      whyItMatters: 'Original research is the single highest-value content type for AI citation. AI tools actively seek primary sources with original data to cite in statistical claims. Sites that publish original research receive 10–50× more AI citations than those that only curate existing information.',
      fix: 'Publish an annual industry benchmark report, survey your customer base and publish findings, or create a data-driven "State of [Industry]" report. Even a small survey of 100 respondents provides citable original data.',
      impact: 'high',
      effort: 'complex',
      priority: priority('high', 'complex'),
    })
  }

  if (d.hasExpertContent) {
    passedChecks.push('Expert-level, technical content present')
  } else {
    score -= 10
    issues.push({
      id: 'cd-4',
      title: 'No expert-level technical content',
      description: 'Content is written at a general audience level with no deep technical or specialist material.',
      whyItMatters: 'AI systems assess content depth through reading level, specificity, and citation-worthiness. Generic content without expert-level insight is filtered out in favour of more authoritative sources when AI composes responses.',
      fix: 'Create "deep dive" content: technical guides, architecture explanations, expert opinion pieces, and case studies with specific data. Ensure content is written by or reviewed by a genuine domain expert.',
      impact: 'medium',
      effort: 'complex',
      priority: priority('medium', 'complex'),
    })
  }

  if (d.internalLinkingScore >= 70) {
    passedChecks.push('Strong internal linking structure')
  } else {
    score -= 6
    issues.push({
      id: 'cd-5',
      title: 'Weak internal linking structure',
      description: `Internal linking score is ${d.internalLinkingScore}/100 — pages are under-connected.`,
      whyItMatters: 'Internal links create topical clusters that signal content authority to both search engines and AI crawlers. Well-linked content clusters tell AI systems you have comprehensive coverage of a topic, increasing citation likelihood.',
      fix: 'Add 3–5 internal links per page pointing to related content. Build topic clusters: a pillar page linking to 8–12 supporting posts, each linking back to the pillar. Use descriptive anchor text.',
      impact: 'low',
      effort: 'quick-win',
      priority: priority('low', 'quick-win'),
    })
  }

  if (d.contentUpdateFrequency === 'daily' || d.contentUpdateFrequency === 'weekly') {
    passedChecks.push('Content updated frequently')
  } else if (d.contentUpdateFrequency === 'rarely') {
    score -= 8
    issues.push({
      id: 'cd-6',
      title: 'Content is rarely updated — freshness issue',
      description: 'Most pages have not been updated in an extended period.',
      whyItMatters: 'Content freshness is a significant AI recency signal. AI systems like Perplexity specifically note publication and update dates. Stale content is deprioritised for time-sensitive queries and signals poor site maintenance.',
      fix: 'Set a content calendar with quarterly reviews of all core pages. Update statistics, examples, and dates. Add "Last updated: [date]" to all key pages and include dateModified in Article schema.',
      impact: 'medium',
      effort: 'medium',
      priority: priority('medium', 'medium'),
    })
  }

  return {
    id: 'content-depth',
    name: 'Content Depth',
    score: Math.max(0, Math.min(100, score)),
    weight: 0.12,
    description: 'The comprehensiveness and expertise level of your content — a primary AI citation signal',
    issues,
    passedChecks,
  }
}

// ─── 7. Trust & Proof ─────────────────────────────────────────────────────────

export function scoreTrustAndProof(d: ExtractedWebsiteData): CategoryResult {
  const issues: ScoringIssue[] = []
  const passedChecks: string[] = []
  let score = 100

  if (d.hasPrivacyPolicy) passedChecks.push('Privacy policy present')
  if (d.hasCookiePolicy) passedChecks.push('Cookie policy present')
  if (d.hasTestimonials && d.testimonialCount >= 5) passedChecks.push(`${d.testimonialCount} customer testimonials displayed`)
  if (d.hasClientLogos) passedChecks.push('Client logo wall present')
  if (d.trustBadges >= 2) passedChecks.push(`${d.trustBadges} trust badges displayed`)

  if (d.hasCaseStudies && d.caseStudyCount >= 2) {
    passedChecks.push(`${d.caseStudyCount} case studies published`)
  } else {
    score -= 16
    issues.push({
      id: 'tp-1',
      title: 'No case studies or customer success stories',
      description: 'Your site lacks in-depth case studies demonstrating real customer outcomes.',
      whyItMatters: 'Case studies are the highest-trust content format for AI systems evaluating B2B credibility. They contain named customers, specific outcomes, and verifiable data — exactly what AI tools look for when assessing whether to recommend a solution.',
      fix: 'Interview 3 customers and write case studies with: customer name, challenge, solution, and measurable results (e.g., "reduced churn by 34%"). Use a standard template: Background → Challenge → Solution → Results → Quote.',
      impact: 'high',
      effort: 'medium',
      priority: priority('high', 'medium'),
    })
  }

  if (d.hasAwards) {
    passedChecks.push('Awards or certifications displayed')
  } else {
    score -= 8
    issues.push({
      id: 'tp-2',
      title: 'No awards or industry certifications shown',
      description: 'No awards, certifications, or third-party validations are displayed.',
      whyItMatters: 'Third-party awards and certifications are trust signals that AI systems use to evaluate provider credibility. G2 Leader badges, SOC2 certificates, and industry awards all contribute to perceived authority.',
      fix: 'Apply for relevant awards: G2 Best Software, Capterra Top Rated, Product Hunt badges. Display earned certifications (SOC2, ISO, GDPR compliant) prominently in the footer and pricing page.',
      impact: 'medium',
      effort: 'medium',
      priority: priority('medium', 'medium'),
    })
  }

  if (d.hasMediaCoverage) {
    passedChecks.push('Media coverage / press mentions on-site')
  } else {
    score -= 12
    issues.push({
      id: 'tp-3',
      title: 'No media coverage or "as seen in" section',
      description: 'Press mentions and media coverage are absent from the website.',
      whyItMatters: 'AI systems assess trustworthiness partly through media corroboration. A "Featured in" or "As seen in" section with logos from recognised publications signals editorial validation — a strong trust signal that AI tools use to assess credibility.',
      fix: 'Secure 3–5 press placements (HARO, PR Newswire, direct journalist outreach). Add an "As featured in" logo strip to your homepage. Link each logo to the actual article.',
      impact: 'high',
      effort: 'complex',
      priority: priority('high', 'complex'),
    })
  }

  if (d.hasSecurityPage) {
    passedChecks.push('Security / Trust page exists')
  } else {
    score -= 7
    issues.push({
      id: 'tp-4',
      title: 'No dedicated security or trust page',
      description: 'There is no /security or /trust page outlining data protection and security practices.',
      whyItMatters: 'For B2B SaaS, AI assistants handling procurement queries specifically look for security documentation. A visible security page increases trust with both AI evaluation systems and enterprise buyers who query AI tools during vendor research.',
      fix: 'Create a /security page covering: data encryption, compliance certifications (SOC2, GDPR, HIPAA if applicable), uptime SLA, penetration testing schedule, and vulnerability disclosure process.',
      impact: 'medium',
      effort: 'quick-win',
      priority: priority('medium', 'quick-win'),
    })
  }

  return {
    id: 'trust-and-proof',
    name: 'Trust & Proof',
    score: Math.max(0, Math.min(100, score)),
    weight: 0.10,
    description: 'Credibility signals that AI systems evaluate when deciding whether to recommend your brand',
    issues,
    passedChecks,
  }
}

// ─── 8. Off-Site Visibility ───────────────────────────────────────────────────

export function scoreOffSiteVisibility(d: ExtractedWebsiteData): CategoryResult {
  const issues: ScoringIssue[] = []
  const passedChecks: string[] = []
  let score = 100

  if (d.hasGoogleBusinessProfile) {
    passedChecks.push('Google Business Profile claimed and active')
  } else {
    score -= 22
    issues.push({
      id: 'off-1',
      title: 'No Google Business Profile',
      description: 'Your business does not have a claimed Google Business Profile.',
      whyItMatters: 'Google Business Profile is directly integrated with Google\'s Knowledge Graph, which powers AI Overviews and Gemini responses. An unclaimed GBP means you\'re missing a primary entity validation signal for the world\'s largest AI-powered search product.',
      fix: 'Claim your Google Business Profile at business.google.com immediately. Complete 100% of all fields: business description, categories, hours, phone, website, photos, and Q&A. Aim for 50+ reviews.',
      impact: 'critical',
      effort: 'quick-win',
      priority: priority('critical', 'quick-win'),
    })
  }

  if (d.napConsistencyPct >= 80) {
    passedChecks.push('NAP consistency across directories is strong')
  } else {
    score -= 14
    issues.push({
      id: 'off-2',
      title: `NAP consistency only ${d.napConsistencyPct}% across directories`,
      description: 'Business name, address, and phone vary across online directories.',
      whyItMatters: 'AI systems aggregate entity data from hundreds of online sources. Inconsistent NAP data is a strong signal of an unreliable or low-quality entity, reducing your likelihood of being cited in AI-generated local and brand queries.',
      fix: 'Use BrightLocal or Moz Local to audit all citations. Standardise your exact legal business name, full address format, and primary phone number. Update inconsistencies across the top 50 directories.',
      impact: 'high',
      effort: 'medium',
      priority: priority('high', 'medium'),
    })
  }

  if (d.directoryListings >= 25) {
    passedChecks.push(`Listed in ${d.directoryListings} online directories`)
  } else {
    score -= 10
    issues.push({
      id: 'off-3',
      title: `Only ${d.directoryListings} directory listings — below threshold`,
      description: 'Your business is present in fewer directories than the minimum recommended for AI visibility.',
      whyItMatters: 'Directory listings are structured data sources that AI crawlers harvest for entity verification. Each consistent listing reinforces your entity\'s existence and legitimacy, similar to how citations reinforce academic credibility.',
      fix: 'Submit to the top 30 business directories: Google Business, Bing Places, Apple Maps, Yelp, Clutch, G2, Capterra, TrustRadius, Crunchbase, LinkedIn, AngelList, and industry-specific directories.',
      impact: 'medium',
      effort: 'medium',
      priority: priority('medium', 'medium'),
    })
  }

  if (d.citationCount >= 60) {
    passedChecks.push(`${d.citationCount} citations across the web`)
  } else {
    score -= 9
    issues.push({
      id: 'off-4',
      title: `Low citation count — ${d.citationCount} web citations`,
      description: 'Your brand is mentioned in fewer online sources than ideal for AI entity recognition.',
      whyItMatters: 'The number of times your brand is mentioned (cited) across the web directly influences how strongly AI systems recognise your entity. More citations = stronger entity signal = higher AI recommendation likelihood.',
      fix: 'Build citations through: directory submissions, press releases, podcast appearances, guest posts, community forums (Reddit, Quora), and product listing sites (Product Hunt, AlternativeTo).',
      impact: 'medium',
      effort: 'complex',
      priority: priority('medium', 'complex'),
    })
  }

  if (d.reviewPlatforms.length >= 3) {
    passedChecks.push(`Reviews on ${d.reviewPlatforms.length} platforms`)
  } else {
    score -= 9
    issues.push({
      id: 'off-5',
      title: 'Present on fewer than 3 review platforms',
      description: `Only active on ${d.reviewPlatforms.length} review platform(s): ${d.reviewPlatforms.join(', ')}.`,
      whyItMatters: 'Review platforms like G2, Capterra, and Trustpilot are heavily referenced by AI tools when users ask for software recommendations. Absence from key platforms means you\'re invisible in AI-generated comparison and recommendation responses.',
      fix: 'Create profiles on G2, Capterra, Trustpilot, and Trustradius. Run a customer email campaign requesting reviews. Aim for 25+ reviews on each platform within 90 days.',
      impact: 'high',
      effort: 'medium',
      priority: priority('high', 'medium'),
    })
  }

  if (d.totalReviews >= 100) {
    passedChecks.push(`${d.totalReviews} total reviews across platforms`)
  } else {
    score -= 6
    issues.push({
      id: 'off-6',
      title: `Only ${d.totalReviews} total reviews — low social proof signal`,
      description: 'Total review count across all platforms is below 100.',
      whyItMatters: 'AI tools like Perplexity and ChatGPT explicitly reference review counts and ratings when recommending B2B software. Low review counts reduce confidence in AI recommendation algorithms.',
      fix: 'Run a review generation campaign: email past customers, add in-app review prompts, and offer a gift card incentive (where compliant). Target 100+ reviews per major platform.',
      impact: 'low',
      effort: 'medium',
      priority: priority('low', 'medium'),
    })
  }

  return {
    id: 'off-site-visibility',
    name: 'Off-Site Visibility',
    score: Math.max(0, Math.min(100, score)),
    weight: 0.09,
    description: 'How consistently your brand is represented across directories, reviews, and citations',
    issues,
    passedChecks,
  }
}

// ─── 9. Conversion Readiness ──────────────────────────────────────────────────

export function scoreConversionReadiness(d: ExtractedWebsiteData): CategoryResult {
  const issues: ScoringIssue[] = []
  const passedChecks: string[] = []
  let score = 100

  if (d.hasPrimaryCTA)    passedChecks.push('Primary CTA present on key pages')
  if (d.ctaAboveFold)     passedChecks.push('CTA visible above the fold')
  if (d.hasContactPage)   passedChecks.push('Contact page exists')
  if (d.hasContactForm)   passedChecks.push('Contact form available')
  if (d.hasPricingPage)   passedChecks.push('Pricing page published')
  if (d.hasFreeTrial)     passedChecks.push('Free trial offer available')
  if (d.hasNewsletterSignup) passedChecks.push('Newsletter / email capture present')

  if (d.hasDemoRequest) {
    passedChecks.push('Demo request / booking available')
  } else {
    score -= 8
    issues.push({
      id: 'cr-1',
      title: 'No demo request or booking flow',
      description: 'Visitors cannot book a product demo directly from the website.',
      whyItMatters: 'When AI assistants recommend B2B tools, users often follow up with specific intent ("How do I get a demo of X?"). A missing demo flow breaks the conversion path for high-intent AI-referred traffic — which typically converts 2–3× better than organic search traffic.',
      fix: 'Add a prominent "Book a Demo" CTA to your header, hero section, and pricing page. Integrate Calendly or HubSpot Meetings. Automate confirmation and reminder emails.',
      impact: 'medium',
      effort: 'quick-win',
      priority: priority('medium', 'quick-win'),
    })
  }

  if (d.hasLiveChat) {
    passedChecks.push('Live chat or chatbot available')
  } else {
    score -= 10
    issues.push({
      id: 'cr-2',
      title: 'No live chat or conversational support',
      description: 'There is no live chat widget or AI chatbot to assist visitors in real time.',
      whyItMatters: 'AI-referred visitors often arrive with specific questions based on what the AI told them. Without a real-time chat option, high-intent visitors who can\'t immediately find what they need will bounce. Live chat also enables you to capture AI-referred traffic intent data.',
      fix: 'Add Intercom, Crisp, or Drift live chat. Configure a chatbot for off-hours coverage with answers to your 10 most common prospect questions. Track UTM source "ai-referral" separately.',
      impact: 'medium',
      effort: 'medium',
      priority: priority('medium', 'medium'),
    })
  }

  if (d.loadTimeSeconds <= 3) {
    passedChecks.push(`Load time ${d.loadTimeSeconds}s — acceptable`)
  } else {
    score -= 8
    issues.push({
      id: 'cr-3',
      title: `Page load time ${d.loadTimeSeconds}s — hurting conversions`,
      description: 'Page load exceeds 3 seconds, significantly impacting conversion rates.',
      whyItMatters: 'Every 1-second delay in page load reduces conversions by ~7%. AI-referred visitors who clicked through with purchase intent are particularly sensitive to load time — they\'ve already made a decision and are verifying their choice.',
      fix: 'Target sub-3s load time. Quick wins: optimise and compress all images (WebP format), enable browser caching, use a CDN, defer non-critical JavaScript, and remove unused third-party scripts.',
      impact: 'medium',
      effort: 'medium',
      priority: priority('medium', 'medium'),
    })
  }

  if (d.hasExitIntent) {
    passedChecks.push('Exit-intent capture active')
  } else {
    score -= 6
    issues.push({
      id: 'cr-4',
      title: 'No exit-intent capture mechanism',
      description: 'Visitors leaving the site are not presented with a retention offer or lead capture.',
      whyItMatters: 'AI-referred visitors who don\'t convert immediately are still high-value prospects. Exit-intent popups offering a lead magnet, free trial extension, or discount can recover 5–10% of otherwise lost visitors.',
      fix: 'Implement an exit-intent popup with a high-value offer: free resource download, extended trial, or a discount code. Tools: Sumo, OptinMonster, or ConvertBox. A/B test the offer.',
      impact: 'low',
      effort: 'quick-win',
      priority: priority('low', 'quick-win'),
    })
  }

  return {
    id: 'conversion-readiness',
    name: 'Conversion Readiness',
    score: Math.max(0, Math.min(100, score)),
    weight: 0.08,
    description: 'How effectively your site converts AI-referred visitors once they arrive',
    issues,
    passedChecks,
  }
}
