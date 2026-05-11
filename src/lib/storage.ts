import type { CompanyProfile, AuditResult, DetailedAuditResult, FixPackEntry } from '@/types'

const PROFILE_KEY = 'ave_company_profile'
const AUDIT_KEY = 'ave_audit_result'

function isBrowser() {
  return typeof window !== 'undefined'
}

export function saveProfile(profile: CompanyProfile): void {
  if (!isBrowser()) return
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
}

export function loadProfile(): CompanyProfile | null {
  if (!isBrowser()) return null
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    return raw ? (JSON.parse(raw) as CompanyProfile) : null
  } catch {
    return null
  }
}

export function saveAuditResult(result: AuditResult): void {
  if (!isBrowser()) return
  localStorage.setItem(AUDIT_KEY, JSON.stringify(result))
}

export function loadAuditResult(): AuditResult | null {
  if (!isBrowser()) return null
  try {
    const raw = localStorage.getItem(AUDIT_KEY)
    return raw ? (JSON.parse(raw) as AuditResult) : null
  } catch {
    return null
  }
}

export function clearStorage(): void {
  if (!isBrowser()) return
  localStorage.removeItem(PROFILE_KEY)
  localStorage.removeItem(AUDIT_KEY)
}

// ─── Detailed audit result ───────────────────────────────────────────────────

const DETAILED_AUDIT_KEY = 'ave_detailed_audit'

export function saveDetailedAudit(result: DetailedAuditResult): void {
  if (!isBrowser()) return
  try { localStorage.setItem(DETAILED_AUDIT_KEY, JSON.stringify(result)) } catch {}
}

export function loadDetailedAudit(): DetailedAuditResult | null {
  if (!isBrowser()) return null
  try {
    const raw = localStorage.getItem(DETAILED_AUDIT_KEY)
    return raw ? (JSON.parse(raw) as DetailedAuditResult) : null
  } catch { return null }
}

// ─── Fix pack ─────────────────────────────────────────────────────────────────

const FIX_PACK_KEY = 'ave_fix_pack'

export function saveFixPack(entries: FixPackEntry[]): void {
  if (!isBrowser()) return
  try { localStorage.setItem(FIX_PACK_KEY, JSON.stringify(entries)) } catch {}
}

export function loadFixPackFromStorage(): FixPackEntry[] {
  if (!isBrowser()) return []
  try {
    const raw = localStorage.getItem(FIX_PACK_KEY)
    return raw ? (JSON.parse(raw) as FixPackEntry[]) : []
  } catch { return [] }
}

// ─── Competitor names ────────────────────────────────────────────────────────

const COMPETITORS_KEY = 'ave_competitors'

export function saveCompetitors(names: string[]): void {
  if (!isBrowser()) return
  localStorage.setItem(COMPETITORS_KEY, JSON.stringify(names.filter(n => n.trim())))
}

export function loadCompetitors(): string[] {
  if (!isBrowser()) return []
  try {
    const raw = localStorage.getItem(COMPETITORS_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}
