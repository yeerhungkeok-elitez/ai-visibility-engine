export type AutoFixAvailability = 'yes' | 'partial' | 'no'

// Maps each issue ID to the page path it most commonly affects
const ISSUE_PAGE_PATH: Record<string, string> = {
  // Entity Clarity
  'ec-1': '/about',
  'ec-2': '/about',
  'ec-3': '/',
  'ec-4': '/',
  'ec-5': '/',
  // AEO Content Structure
  'aeo-1': '/services',
  'aeo-2': '/',
  'aeo-3': '/',
  'aeo-4': '/services',
  'aeo-5': '/blog',
  // GEO / Off-site Authority
  'geo-1': '/about',
  'geo-2': '/about',
  'geo-3': '/',
  // Technical SEO
  'tech-1': '/',
  'tech-2': '/',
  'tech-3': '/',
  // Schema Readiness
  'schema-1': '/',
  'schema-2': '/services',
  'schema-3': '/about',
  'schema-4': '/services',
  'schema-5': '/',
  // Content Depth
  'cd-1': '/services',
  'cd-2': '/blog',
  'cd-3': '/services',
  // Trust & Proof
  'tp-1': '/blog',
  'tp-2': '/blog',
  'tp-3': '/about',
  'tp-4': '/about',
  // Off-site Visibility
  'off-1': '/',
  'off-2': '/',
  'off-3': '/',
  'off-4': '/',
  'off-5': '/',
  // Conversion Readiness
  'cr-1': '/services',
  'cr-2': '/',
  'cr-3': '/services',
  'cr-4': '/',
}

// Maps each issue ID to auto-fix availability
const ISSUE_AUTOFIX: Record<string, AutoFixAvailability> = {
  // Entity Clarity
  'ec-1': 'yes',
  'ec-2': 'partial',
  'ec-3': 'no',
  'ec-4': 'no',
  'ec-5': 'partial',
  // AEO Content Structure
  'aeo-1': 'yes',
  'aeo-2': 'yes',
  'aeo-3': 'yes',
  'aeo-4': 'yes',
  'aeo-5': 'partial',
  // GEO / Off-site Authority
  'geo-1': 'partial',
  'geo-2': 'yes',
  'geo-3': 'no',
  // Technical SEO
  'tech-1': 'partial',
  'tech-2': 'partial',
  'tech-3': 'no',
  // Schema Readiness
  'schema-1': 'yes',
  'schema-2': 'yes',
  'schema-3': 'yes',
  'schema-4': 'partial',
  'schema-5': 'partial',
  // Content Depth
  'cd-1': 'yes',
  'cd-2': 'yes',
  'cd-3': 'partial',
  // Trust & Proof
  'tp-1': 'partial',
  'tp-2': 'partial',
  'tp-3': 'no',
  'tp-4': 'no',
  // Off-site Visibility
  'off-1': 'no',
  'off-2': 'no',
  'off-3': 'no',
  'off-4': 'no',
  'off-5': 'no',
  // Conversion Readiness
  'cr-1': 'yes',
  'cr-2': 'yes',
  'cr-3': 'partial',
  'cr-4': 'partial',
}

export function getAffectedUrl(issueId: string, website: string): string {
  const path = ISSUE_PAGE_PATH[issueId] ?? '/'
  const base = website
    .replace(/\/$/, '')
    .replace(/^(?!https?:\/\/)/, 'https://')
  return path === '/' ? base : `${base}${path}`
}

export function getAutoFixAvailability(issueId: string): AutoFixAvailability {
  return ISSUE_AUTOFIX[issueId] ?? 'partial'
}

export function autoFixLabel(av: AutoFixAvailability): string {
  if (av === 'yes')     return 'Auto-fix available'
  if (av === 'partial') return 'Partial auto-fix'
  return 'Manual fix only'
}

export function autoFixColor(av: AutoFixAvailability): string {
  if (av === 'yes')     return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/25'
  if (av === 'partial') return 'text-amber-400 bg-amber-400/10 border-amber-400/25'
  return 'text-slate-400 bg-slate-400/10 border-slate-400/20'
}
