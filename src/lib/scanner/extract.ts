import type { ScanSignals } from './types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
}

/** Collect all matches of a global regex into an array (group 1 by default). */
function matchAll(html: string, re: RegExp, group = 1): string[] {
  const results: string[] = []
  const clone = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')
  let m: RegExpExecArray | null
  while ((m = clone.exec(html)) !== null) {
    const val = stripTags(m[group] ?? '').trim()
    if (val) results.push(val)
  }
  return results
}

/** Extract a single <meta> tag value, handles both attribute orders. */
function extractMeta(html: string, nameVal: string, nameAttr = 'name'): string | null {
  const patterns = [
    new RegExp(`<meta[^>]+${nameAttr}=["']${nameVal}["'][^>]+content=["']([^"']*)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']*)[^>]+${nameAttr}=["']${nameVal}["']`, 'i'),
    // single-quote to double-quote combos
    new RegExp(`<meta[^>]+${nameAttr}='${nameVal}'[^>]+content='([^']*)'`, 'i'),
    new RegExp(`<meta[^>]+content='([^']*)'[^>]+${nameAttr}='${nameVal}'`, 'i'),
  ]
  for (const pat of patterns) {
    const m = html.match(pat)
    if (m?.[1]?.trim()) return m[1].trim()
  }
  return null
}

// ─── Main extractor ───────────────────────────────────────────────────────────

export function extractSignals(html: string, url: string): ScanSignals {
  const parsedUrl = new URL(url)
  const origin = parsedUrl.origin
  const isHomepage =
    parsedUrl.pathname === '/' || parsedUrl.pathname === '' || parsedUrl.pathname === '/index.html'

  // ── Title ──────────────────────────────────────────────────────────────────
  const titleRaw = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  const title = titleRaw ? stripTags(titleRaw[1]).trim() || null : null

  // ── Meta description ───────────────────────────────────────────────────────
  const metaDescription = extractMeta(html, 'description')

  // ── Canonical ──────────────────────────────────────────────────────────────
  const canonRe = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i)
    ?? html.match(/<link[^>]+href=["']([^"']*)[^>]+rel=["']canonical["']/i)
  const canonicalUrl = canonRe?.[1]?.trim() || null

  // ── Robots meta ────────────────────────────────────────────────────────────
  const robotsMeta = extractMeta(html, 'robots')

  // ── Open Graph ─────────────────────────────────────────────────────────────
  const ogTitle       = extractMeta(html, 'og:title', 'property')
  const ogDescription = extractMeta(html, 'og:description', 'property')

  // ── Headings ───────────────────────────────────────────────────────────────
  const h1Tags = matchAll(html, /<h1[^>]*>([\s\S]*?)<\/h1>/gi)
  const h2Tags = matchAll(html, /<h2[^>]*>([\s\S]*?)<\/h2>/gi)
  const h3Tags = matchAll(html, /<h3[^>]*>([\s\S]*?)<\/h3>/gi)

  // ── Body text (strip head, scripts, nav, footer first) ────────────────────
  const cleaned = html
    .replace(/<head[\s\S]*?<\/head>/i, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')

  const bodyText = stripTags(cleaned).replace(/\s+/g, ' ').trim().slice(0, 8000)
  const wordCount = bodyText.split(/\s+/).filter(Boolean).length

  // ── Links ──────────────────────────────────────────────────────────────────
  const internalLinks: string[] = []
  const externalLinks: string[] = []

  let linkM: RegExpExecArray | null
  const linkRe = /<a[^>]+href=["']([^"'#?][^"']*)["']/gi
  while ((linkM = linkRe.exec(html)) !== null) {
    const href = linkM[1].trim()
    if (!href || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) continue
    try {
      const abs = new URL(href, origin).href
      if (abs.startsWith(origin)) {
        internalLinks.push(abs)
      } else if (abs.startsWith('http')) {
        externalLinks.push(abs)
      }
    } catch {}
  }

  const uniqueInternal = Array.from(new Set(internalLinks)).slice(0, 80)
  const uniqueExternal = Array.from(new Set(externalLinks)).slice(0, 80)

  // ── Images ─────────────────────────────────────────────────────────────────
  const allImgs = html.match(/<img[^>]*/gi) ?? []
  const imageCount = allImgs.length
  const imagesWithoutAlt = allImgs.filter(img => !/alt=["'][^"']+["']/.test(img)).length

  // ── Schema JSON-LD ─────────────────────────────────────────────────────────
  const schemaBlocks: string[] = []
  let schemaM: RegExpExecArray | null
  const schemaRe = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  while ((schemaM = schemaRe.exec(html)) !== null) {
    const block = schemaM[1].trim()
    if (block) schemaBlocks.push(block)
  }

  const schemaTypes: string[] = []
  let hasFAQSchema = false
  let hasOrganizationSchema = false
  let hasServiceSchema = false

  for (const block of schemaBlocks) {
    try {
      const parsed = JSON.parse(block)
      const items = Array.isArray(parsed) ? parsed : [parsed]
      for (const item of items) {
        const t: string = item['@type'] ?? ''
        if (t) {
          schemaTypes.push(t)
          if (/faqpage|faq/i.test(t)) hasFAQSchema = true
          if (/organization|localbusiness/i.test(t)) hasOrganizationSchema = true
          if (/service|product|softwareapplication|professionalservice/i.test(t)) hasServiceSchema = true
        }
        // Also check @graph arrays
        if (Array.isArray(item['@graph'])) {
          for (const node of item['@graph']) {
            const nt: string = node['@type'] ?? ''
            if (nt) {
              schemaTypes.push(nt)
              if (/faqpage|faq/i.test(nt)) hasFAQSchema = true
              if (/organization|localbusiness/i.test(nt)) hasOrganizationSchema = true
              if (/service|product|softwareapplication|professionalservice/i.test(nt)) hasServiceSchema = true
            }
          }
        }
      }
    } catch {}
  }

  // ── FAQ section detection ──────────────────────────────────────────────────
  const hasFAQSection =
    hasFAQSchema ||
    /frequently asked questions|faq/i.test(bodyText) ||
    /class=["'][^"']*faq[^"']*["']/.test(html) ||
    /id=["'][^"']*faq[^"']*["']/.test(html) ||
    /<details[\s\S]*?<\/details>/i.test(html)   // accordion often used for FAQs

  // ── Contact info ───────────────────────────────────────────────────────────
  const hasContactInfo =
    /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/.test(bodyText) ||
    /(\+?[\d\s\-().]{8,})/.test(bodyText) ||
    /contact|get in touch|reach us|enquir/i.test(bodyText)

  // ── CTA detection ──────────────────────────────────────────────────────────
  const ctaKeywords = [
    'get started', 'sign up', 'start free', 'try free', 'free trial',
    'book a demo', 'request demo', 'contact us', 'learn more',
    'buy now', 'shop now', 'register now', 'subscribe', 'apply now',
    'schedule', 'get a quote', 'join now', 'talk to us', 'book now',
  ]
  const lowerBody = bodyText.toLowerCase()
  const hasCTA = ctaKeywords.some(kw => lowerBody.includes(kw))

  // ── Video detection (check raw HTML for embeds) ───────────────────────────
  const hasVideo =
    /<video[^>]/i.test(html) ||
    /youtube\.com\/embed|youtu\.be\/|vimeo\.com\/video/i.test(html) ||
    /data-video|video-container|video-wrapper/i.test(html)

  // ── Trust signals ──────────────────────────────────────────────────────────
  const trustPatterns: { pattern: RegExp; label: string }[] = [
    { pattern: /certified|accredited|licensed/i,                          label: 'Certification mentioned' },
    { pattern: /\d+\s*years?\s*(of\s*)?experience/i,                     label: 'Experience highlighted' },
    { pattern: /award|recognised|recognized|winner/i,                     label: 'Awards mentioned' },
    { pattern: /case stud|success stor/i,                                 label: 'Case studies present' },
    { pattern: /testimonial|review|what our clients|what clients say/i,   label: 'Social proof present' },
    { pattern: /guarantee|money.?back/i,                                  label: 'Guarantee mentioned' },
    { pattern: /trusted by|partners?|our clients/i,                       label: 'Trust/partners mentioned' },
    { pattern: /\b(?:iso|soc2|soc\s*2|gdpr|hipaa|pci)\b/i,               label: 'Compliance certification' },
    { pattern: /press|featured in|as seen in|in the news/i,               label: 'Press mentions' },
    { pattern: /\d{2,}[\+k]?\s*(?:clients?|customers?|users?|companies)/i, label: 'Customer count' },
  ]
  const trustSignals = trustPatterns
    .filter(({ pattern }) => pattern.test(bodyText))
    .map(({ label }) => label)

  // ── Service keyword detection ──────────────────────────────────────────────
  const serviceTerms = [
    'recruitment', 'staffing', 'consulting', 'services', 'solutions',
    'platform', 'software', 'agency', 'management', 'outsourcing',
    'training', 'advisory', 'development', 'marketing', 'design',
    'analytics', 'technology', 'cloud', 'accounting', 'legal',
    'healthcare', 'logistics', 'finance', 'property', 'retail',
    'engineering', 'support', 'automation', 'payroll', 'hr',
  ]
  const serviceKeywords = serviceTerms.filter(term => lowerBody.includes(term))

  return {
    url,
    scannedAt: new Date().toISOString(),
    title,
    titleLength: title?.length ?? 0,
    metaDescription,
    metaDescriptionLength: metaDescription?.length ?? 0,
    canonicalUrl,
    robotsMeta,
    h1Tags,
    h2Tags,
    h3Tags,
    bodyText,
    wordCount,
    internalLinks: uniqueInternal,
    externalLinks: uniqueExternal,
    internalLinkCount: uniqueInternal.length,
    externalLinkCount: uniqueExternal.length,
    imageCount,
    imagesWithoutAlt,
    ogTitle,
    ogDescription,
    schemaBlocks: schemaBlocks.slice(0, 10),
    schemaTypes,
    hasFAQSchema,
    hasOrganizationSchema,
    hasServiceSchema,
    hasFAQSection,
    hasContactInfo,
    hasCTA,
    hasVideo,
    trustSignals,
    serviceKeywords,
    isHomepage,
    hasSSL: url.startsWith('https://'),
  }
}
