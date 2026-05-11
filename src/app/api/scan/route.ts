import { NextRequest, NextResponse } from 'next/server'
import { extractSignals } from '@/lib/scanner/extract'
import type { ScanFailure } from '@/lib/scanner/types'

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'

function fail(error: ScanFailure['error'], userMessage: string, status = 422): NextResponse {
  return NextResponse.json({ success: false, error, userMessage }, { status })
}

export async function POST(req: NextRequest) {
  // ── Parse body ─────────────────────────────────────────────────────────────
  let rawUrl: string
  try {
    const body = await req.json()
    rawUrl = typeof body?.url === 'string' ? body.url.trim() : ''
  } catch {
    return fail('invalid_url', 'Invalid request body.', 400)
  }

  if (!rawUrl) {
    return fail('invalid_url', 'Please provide a URL to scan.', 400)
  }

  // ── Normalise & validate URL ───────────────────────────────────────────────
  let targetUrl = rawUrl
  if (!/^https?:\/\//i.test(targetUrl)) {
    targetUrl = 'https://' + targetUrl
  }

  let parsed: URL
  try {
    parsed = new URL(targetUrl)
  } catch {
    return fail(
      'invalid_url',
      'That doesn\'t look like a valid URL. Please enter something like "https://yourwebsite.com".',
    )
  }

  // Only allow http/https
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return fail('invalid_url', 'Only http:// and https:// URLs are supported.')
  }

  // ── Fetch the page ─────────────────────────────────────────────────────────
  let html: string
  try {
    const res = await fetch(targetUrl, {
      headers: {
        'User-Agent': UA,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cache-Control': 'no-cache',
      },
      // AbortSignal.timeout is available in Node 18+ (Next 14 ships Node 18+)
      signal: AbortSignal.timeout(18_000),
      redirect: 'follow',
    })

    if (res.status === 403 || res.status === 401) {
      return fail(
        'blocked',
        `The website returned HTTP ${res.status}, which usually means it blocks automated scanning. ` +
          'You can still use the mock audit data, which is representative of common issues in your industry.',
      )
    }

    if (!res.ok) {
      return fail(
        'fetch_failed',
        `The website responded with HTTP ${res.status}. Please check that the URL is correct and the site is live.`,
      )
    }

    const contentType = res.headers.get('content-type') ?? ''
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      return fail(
        'not_html',
        'The URL does not return an HTML page (it may be a PDF, image, or API endpoint). ' +
          'Please enter your main website URL, e.g. "https://yourwebsite.com".',
      )
    }

    // Limit to 2 MB to protect memory
    const buf = await res.arrayBuffer()
    if (buf.byteLength > 2_097_152) {
      html = new TextDecoder().decode(buf.slice(0, 2_097_152))
    } else {
      html = new TextDecoder().decode(buf)
    }
  } catch (err: unknown) {
    const name = (err as Error)?.name ?? ''
    if (name === 'TimeoutError' || name === 'AbortError') {
      return fail(
        'timeout',
        'The website took too long to respond (timeout after 18 s). ' +
          'The site may be slow or temporarily down. Please try again.',
      )
    }
    const msg = (err as Error)?.message ?? ''
    const isNetwork = /ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|fetch failed/i.test(msg)
    return fail(
      'network_error',
      isNetwork
        ? 'Could not reach that website. Please check the URL and make sure the site is live and publicly accessible.'
        : 'An unexpected error occurred while scanning. Please try again or use the mock audit data.',
    )
  }

  // ── Extract signals ────────────────────────────────────────────────────────
  const signals = extractSignals(html, targetUrl)
  return NextResponse.json({ success: true, signals })
}
