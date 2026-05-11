'use client'

import { useState, useCallback, useEffect } from 'react'
import { Header } from '@/components/layout/Header'
import { PromptBuilder } from '@/components/visibility/PromptBuilder'
import { PlatformCard } from '@/components/visibility/PlatformCard'
import { TestSummary } from '@/components/visibility/TestSummary'
import { runVisibilityTest } from '@/lib/visibilityTest/engine'
import { loadProfile } from '@/lib/storage'
import { PLATFORM_CONFIGS } from '@/lib/visibilityTest/platforms'
import type { AIplatform, PlatformTestResult, PlatformTestStatus, VisibilityTestRun } from '@/types/visibility'
import type { CompanyProfile } from '@/types'
import { ScanSearch, LayoutDashboard } from 'lucide-react'
import Link from 'next/link'

const ALL_PLATFORMS: AIplatform[] = ['chatgpt', 'gemini', 'perplexity', 'copilot', 'claude', 'google-ai']

const IDLE_STATUSES: Record<AIplatform, PlatformTestStatus> = {
  chatgpt: 'idle', gemini: 'idle', perplexity: 'idle',
  copilot: 'idle', claude: 'idle', 'google-ai': 'idle',
}

export default function VisibilityTestPage() {
  const [profile, setProfile] = useState<CompanyProfile | null>(null)
  const [prompt, setPrompt] = useState('')
  const [selectedPlatforms, setSelectedPlatforms] = useState<AIplatform[]>(ALL_PLATFORMS)
  const [running, setRunning] = useState(false)
  const [statuses, setStatuses] = useState<Record<AIplatform, PlatformTestStatus>>(IDLE_STATUSES)
  const [results, setResults] = useState<Partial<Record<AIplatform, PlatformTestResult>>>({})
  const [testRun, setTestRun] = useState<VisibilityTestRun | null>(null)
  const [noProfile, setNoProfile] = useState(false)

  useEffect(() => {
    setProfile(loadProfile())
  }, [])

  const handleRun = useCallback(async () => {
    const currentProfile = loadProfile()
    if (!currentProfile) {
      setNoProfile(true)
      return
    }
    setNoProfile(false)
    setRunning(true)
    setResults({})
    setTestRun(null)

    // Set selected to testing, unselected to idle
    const next = { ...IDLE_STATUSES }
    for (const p of selectedPlatforms) next[p] = 'testing'
    setStatuses(next)

    const run = await runVisibilityTest(
      prompt,
      selectedPlatforms,
      currentProfile,
      (platform, result) => {
        setResults(prev => ({ ...prev, [platform]: result }))
        setStatuses(prev => ({ ...prev, [platform]: 'done' }))
      },
    )

    setTestRun(run)
    setRunning(false)
  }, [prompt, selectedPlatforms])

  const hasRun = running || !!testRun

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <Header
        title="AI Visibility Test"
        subtitle="Simulate how your brand appears across major AI platforms"
      />

      <main className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-5xl space-y-6">

          {/* No profile warning */}
          {noProfile && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/5 py-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15">
                <ScanSearch size={24} className="text-amber-400" />
              </div>
              <h2 className="mb-2 text-lg font-bold text-white">No company profile found</h2>
              <p className="mb-5 max-w-sm text-sm text-slate-400">
                Set up your company profile on the Dashboard before running a visibility test.
              </p>
              <Link
                href="/dashboard"
                className="flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-500"
              >
                <LayoutDashboard size={14} />
                Go to Dashboard
              </Link>
            </div>
          )}

          {/* Prompt builder */}
          <PromptBuilder
            prompt={prompt}
            onPromptChange={setPrompt}
            selectedPlatforms={selectedPlatforms}
            onPlatformsChange={setSelectedPlatforms}
            onRun={handleRun}
            running={running}
            companyName={profile?.companyName}
          />

          {/* Summary card */}
          {testRun && !running && (
            <TestSummary run={testRun} />
          )}

          {/* Platform cards */}
          {hasRun && (
            <div>
              <h3 className="mb-3 text-sm font-semibold text-white">Platform Results</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {PLATFORM_CONFIGS.filter(c => selectedPlatforms.includes(c.id)).map(config => (
                  <PlatformCard
                    key={config.id}
                    config={config}
                    status={statuses[config.id]}
                    result={results[config.id]}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Empty state */}
          {!hasRun && !noProfile && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-white/[0.06] bg-surface-50 py-16 text-center">
              <div className="mb-4 grid grid-cols-3 gap-2 opacity-40">
                {PLATFORM_CONFIGS.map(p => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-center rounded-lg ${p.bgClass} p-3 text-xl`}
                  >
                    {p.emoji}
                  </div>
                ))}
              </div>
              <h3 className="mt-2 text-sm font-semibold text-slate-300">
                Enter a prompt and run the test
              </h3>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Simulate how ChatGPT, Gemini, Perplexity, and more respond to queries about your business.
              </p>
            </div>
          )}

        </div>
      </main>
    </div>
  )
}
