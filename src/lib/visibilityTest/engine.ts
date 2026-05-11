import type { AIplatform, PlatformTestResult, VisibilityTestRun } from '@/types/visibility'
import type { CompanyProfile } from '@/types'
import { generateMockResult } from './mockEngine'

// Adapter interface — swap MockAdapter for a real API adapter per platform
export interface PlatformAdapter {
  test(prompt: string, profile: CompanyProfile): Promise<PlatformTestResult>
}

class MockAdapter implements PlatformAdapter {
  constructor(private platform: AIplatform) {}

  async test(prompt: string, profile: CompanyProfile): Promise<PlatformTestResult> {
    const result = generateMockResult(this.platform, prompt, profile)
    await new Promise(r => setTimeout(r, result.simulatedLatencyMs))
    return result
  }
}

const ADAPTERS: Record<AIplatform, PlatformAdapter> = {
  chatgpt:     new MockAdapter('chatgpt'),
  gemini:      new MockAdapter('gemini'),
  perplexity:  new MockAdapter('perplexity'),
  copilot:     new MockAdapter('copilot'),
  claude:      new MockAdapter('claude'),
  'google-ai': new MockAdapter('google-ai'),
}

export type OnResultCallback = (platform: AIplatform, result: PlatformTestResult) => void

export async function runVisibilityTest(
  prompt: string,
  platforms: AIplatform[],
  profile: CompanyProfile,
  onResult: OnResultCallback,
): Promise<VisibilityTestRun> {
  const startedAt = Date.now()

  // Fire all platforms concurrently — each resolves at its own simulated latency
  const entries = await Promise.all(
    platforms.map(async platform => {
      const result = await ADAPTERS[platform].test(prompt, profile)
      onResult(platform, result)
      return [platform, result] as const
    }),
  )

  const results = Object.fromEntries(entries) as Partial<Record<AIplatform, PlatformTestResult>>
  const done = Object.values(results).filter(Boolean) as PlatformTestResult[]

  const mentionCount     = done.filter(r => r.mentioned).length
  const recommendedCount = done.filter(r => r.recommended).length
  const citedCount       = done.filter(r => r.cited).length
  const averageAccuracy  = done.length > 0
    ? Math.round(done.reduce((s, r) => s + r.accuracyScore, 0) / done.length)
    : 0
  const overallScore     = done.length > 0
    ? Math.round(done.reduce((s, r) => s + r.platformScore, 0) / done.length)
    : 0

  return {
    id: `vt-${startedAt}`,
    prompt,
    companyName: profile.companyName,
    domain: profile.website,
    testedAt: new Date().toISOString(),
    selectedPlatforms: platforms,
    results,
    overallScore,
    mentionCount,
    recommendedCount,
    citedCount,
    averageAccuracy,
  }
}
