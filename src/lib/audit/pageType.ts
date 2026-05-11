import type { ScanSignals } from '@/lib/scanner/types'

export type PageType =
  | 'homepage'
  | 'about'
  | 'service'
  | 'contact'
  | 'blog'
  | 'insight'
  | 'faq'
  | 'case-study'
  | 'career'
  | 'unknown'

export const PAGE_TYPE_LABELS: Record<PageType, string> = {
  'homepage':   'Homepage',
  'about':      'About Page',
  'service':    'Services Page',
  'contact':    'Contact Page',
  'blog':       'Blog Post',
  'insight':    'Insight / Article',
  'faq':        'FAQ Page',
  'case-study': 'Case Study',
  'career':     'Careers Page',
  'unknown':    'Page',
}

export function detectPageType(url: string, signals?: ScanSignals): PageType {
  if (signals?.isHomepage) return 'homepage'

  const path = url.toLowerCase().replace(/^https?:\/\/[^/]+/, '').replace(/\/$/, '')
  if (path === '' || path === '/') return 'homepage'

  if (/\/(about|who-we-are|our-story|our-team|company|team)/.test(path)) return 'about'
  if (/\/(contact|get-in-touch|reach-us|hire-us|contact-us)/.test(path)) return 'contact'
  if (/\/(faq|faqs|frequently-asked)/.test(path)) return 'faq'
  if (/\/(careers|jobs|job-openings|work-with-us|join-us|join-the-team)/.test(path)) return 'career'
  if (/\/(case-stud|case_stud|success-stor|client-stor|portfolio|work\/)/.test(path)) return 'case-study'
  if (/\/(blog|news|articles|posts|updates|press)/.test(path)) return 'blog'
  if (/\/(insight|insights|resources|guides|whitepapers|knowledge)/.test(path)) return 'insight'
  if (/\/(services?|solutions?|products?|offerings?|what-we-do|capabilities)/.test(path)) return 'service'

  if (signals?.hasServiceSchema) return 'service'
  if (signals?.hasFAQSchema || signals?.hasFAQSection) return 'faq'

  return 'unknown'
}
