import { prioritisePages } from '@/lib/scanner/crawl'
import type { PageScanResult } from '@/lib/scanner/types'

const MAX_EXTRA_PAGES = 5

async function fetchOnePage(url: string): Promise<PageScanResult> {
  try {
    const res = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
    const data = await res.json()
    if (data.success) return { url, status: 'success', signals: data.signals }
    return { url, status: 'error', errorMessage: data.userMessage ?? 'Failed to scan page.' }
  } catch {
    return { url, status: 'error', errorMessage: 'Network error scanning page.' }
  }
}

function normaliseUrl(url: string): string {
  let u = url.trim()
  if (!u.startsWith('http')) u = `https://${u}`
  try { return new URL(u).href } catch { return u }
}

export type ScanProgressCallback = (
  phase: 'homepage' | 'page',
  pageUrl: string,
  completedCount: number,
  totalCount: number,
) => void

/**
 * Scans a competitor website: homepage + up to MAX_EXTRA_PAGES priority pages.
 * Reports progress via optional callback.
 */
export async function scanCompetitor(
  rawUrl: string,
  onProgress?: ScanProgressCallback,
): Promise<{ pages: PageScanResult[]; error?: string }> {
  const url = normaliseUrl(rawUrl)

  onProgress?.('homepage', url, 0, 1)
  const homepageResult = await fetchOnePage(url)

  if (homepageResult.status === 'error') {
    return {
      pages: [homepageResult],
      error: homepageResult.errorMessage ?? 'Failed to scan homepage.',
    }
  }

  const pages: PageScanResult[] = [homepageResult]
  const internalLinks = homepageResult.signals?.internalLinks ?? []
  const extraUrls     = prioritisePages(internalLinks, url, MAX_EXTRA_PAGES)

  if (!extraUrls.length) return { pages }

  onProgress?.('page', extraUrls[0], 1, extraUrls.length + 1)

  for (let i = 0; i < extraUrls.length; i++) {
    const pageUrl = extraUrls[i]
    onProgress?.('page', pageUrl, i + 1, extraUrls.length + 1)
    const result = await fetchOnePage(pageUrl)
    pages.push(result)
  }

  return { pages }
}
