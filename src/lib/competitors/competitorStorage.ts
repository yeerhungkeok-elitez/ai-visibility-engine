import type { CompetitorScanReport, CompetitorEntry, StoredCompetitorData } from '@/types/competitorScan'

const KEY = 'ave_competitor_scans'

function isBrowser() { return typeof window !== 'undefined' }

export function saveCompetitorReport(
  entries: CompetitorEntry[],
  report: CompetitorScanReport,
): void {
  if (!isBrowser()) return
  try {
    const data: StoredCompetitorData = { entries, report, savedAt: new Date().toISOString() }
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {}
}

export function loadCompetitorReport(): StoredCompetitorData | null {
  if (!isBrowser()) return null
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as StoredCompetitorData) : null
  } catch { return null }
}

export function clearCompetitorReport(): void {
  if (!isBrowser()) return
  localStorage.removeItem(KEY)
}
