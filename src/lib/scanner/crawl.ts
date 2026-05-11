const PRIORITY_KEYWORDS = [
  'about', 'service', 'services', 'solution', 'solutions', 'contact', 'faq',
  'blog', 'insights', 'article', 'case-study', 'case-studies', 'recruitment',
  'staffing', 'payroll', 'outsourcing', 'job-redesign', 'career', 'employer',
  'consulting',
]

const SKIP_EXT =
  /\.(pdf|jpg|jpeg|png|gif|svg|webp|zip|xml|rss|json|css|js|woff|woff2|ttf|ico|mp4|mp3|wav|ogg)(\?|$)/i

/**
 * Given a list of internal links from the homepage, returns up to `max`
 * additional page URLs, ordered by relevance to AEO/GEO priority keywords.
 */
export function prioritisePages(
  internalLinks: string[],
  homepageUrl: string,
  max: number,
): string[] {
  let origin: string
  try { origin = new URL(homepageUrl).origin } catch { return [] }

  const seen = new Set<string>()
  const candidates: { url: string; score: number }[] = []

  for (const raw of internalLinks) {
    try {
      const u = new URL(raw, origin)
      if (u.origin !== origin) continue
      if (SKIP_EXT.test(u.pathname)) continue

      const pathname = u.pathname.replace(/\/$/, '') || '/'
      if (pathname === '/') continue

      const normalized = origin + pathname
      if (seen.has(normalized)) continue
      seen.add(normalized)

      const path = pathname.toLowerCase()
      const kwScore = PRIORITY_KEYWORDS.reduce((s, kw) => (path.includes(kw) ? s + 2 : s), 0)
      const depth = path.split('/').filter(Boolean).length
      const depthPenalty = depth > 1 ? (depth - 1) * 0.5 : 0

      candidates.push({ url: normalized, score: kwScore - depthPenalty })
    } catch {}
  }

  candidates.sort((a, b) => b.score - a.score)
  return candidates.slice(0, max).map(c => c.url)
}
