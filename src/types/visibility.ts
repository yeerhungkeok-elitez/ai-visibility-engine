export type AIplatform =
  | 'chatgpt'
  | 'gemini'
  | 'perplexity'
  | 'copilot'
  | 'claude'
  | 'google-ai'

export type PlatformTestStatus = 'idle' | 'queued' | 'testing' | 'done' | 'error'

export interface PlatformConfig {
  id: AIplatform
  name: string
  company: string
  emoji: string
  color: string          // hex for inline styles
  colorClass: string     // tailwind text-* class
  borderClass: string    // tailwind border-* class
  bgClass: string        // tailwind bg-* class
  description: string
  latencyRange: [number, number]  // simulated ms
}

export interface PlatformTestResult {
  platform: AIplatform
  status: PlatformTestStatus

  // Core metrics
  mentioned: boolean
  recommended: boolean
  recommendedRank?: number
  cited: boolean
  citationSource?: string
  accuracyScore: number   // 0–100

  // Content
  responseSnippet: string
  competitorsMentioned: string[]
  reason: string
  suggestedFix: string
  confidence: 'high' | 'medium' | 'low'
  platformScore: number  // 0–100 computed

  // Meta
  simulatedLatencyMs: number
}

export interface VisibilityTestRun {
  id: string
  prompt: string
  companyName: string
  domain: string
  testedAt: string
  selectedPlatforms: AIplatform[]
  results: Partial<Record<AIplatform, PlatformTestResult>>

  // Aggregates
  overallScore: number
  mentionCount: number
  recommendedCount: number
  citedCount: number
  averageAccuracy: number
}
