'use client'

import { useState, useEffect } from 'react'
import { Header } from '@/components/layout/Header'
import { CompanyForm } from '@/components/dashboard/CompanyForm'
import { ScoreCard } from '@/components/dashboard/ScoreCard'
import { TopIssues } from '@/components/dashboard/TopIssues'
import { PriorityFixes } from '@/components/dashboard/PriorityFixes'
import { AuditSummaryBanner } from '@/components/dashboard/AuditSummaryBanner'
import { GuideModal } from '@/components/dashboard/GuideModal'
import { generateAudit } from '@/lib/mockAudit'
import { saveProfile, loadProfile, saveAuditResult, loadAuditResult } from '@/lib/storage'
import type { CompanyProfile, AuditResult, PriorityFix } from '@/types'
import { ScanSearch, Sparkles } from 'lucide-react'

export default function DashboardPage() {
  const [profile, setProfile] = useState<CompanyProfile | null>(null)
  const [result, setResult] = useState<AuditResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [selectedFix, setSelectedFix] = useState<PriorityFix | null>(null)

  useEffect(() => {
    setMounted(true)
    const savedProfile = loadProfile()
    const savedResult = loadAuditResult()
    if (savedProfile) setProfile(savedProfile)
    if (savedResult) setResult(savedResult)
    if (!savedProfile) setShowForm(true)
  }, [])

  function handleFormSubmit(newProfile: CompanyProfile) {
    setIsLoading(true)
    // Simulate async audit generation
    setTimeout(() => {
      const audit = generateAudit(newProfile)
      setProfile(newProfile)
      setResult(audit)
      saveProfile(newProfile)
      saveAuditResult(audit)
      setIsLoading(false)
      setShowForm(false)
    }, 1400)
  }

  function handleRunAudit() {
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!mounted) {
    return (
      <div className="flex flex-1 flex-col">
        <div className="flex h-16 items-center border-b border-white/[0.06] px-6">
          <div className="h-4 w-32 animate-pulse rounded bg-surface-300" />
        </div>
        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-5xl space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded-xl bg-surface-50" />
            ))}
          </div>
        </main>
      </div>
    )
  }

  const hasResult = !!result && !!profile

  return (
    <>
    <GuideModal fix={selectedFix} onClose={() => setSelectedFix(null)} />
    <div className="flex flex-1 flex-col overflow-hidden">
      <Header
        title="Dashboard"
        subtitle={hasResult ? `Visibility audit for ${profile!.companyName}` : 'AI Visibility Engine'}
        onRunAudit={hasResult ? handleRunAudit : undefined}
      />

      <main className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-5xl">

          {/* Empty state — no audit yet */}
          {!hasResult && !showForm && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600/20">
                <Sparkles size={28} className="text-brand-400" />
              </div>
              <h2 className="mb-2 text-xl font-bold text-white">Welcome to AI Visibility Engine</h2>
              <p className="mb-6 max-w-md text-sm text-slate-400">
                Find out how visible your business is to AI assistants like ChatGPT, Perplexity, and Google AI Overviews.
                Get your free readiness score in 60 seconds.
              </p>
              <button
                onClick={() => setShowForm(true)}
                className="flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-600/30 transition-all hover:bg-brand-500 active:scale-95"
              >
                <ScanSearch size={16} />
                Run Your First Audit
              </button>
            </div>
          )}

          {/* Form */}
          {showForm && (
            <div className="mb-6">
              <CompanyForm
                initial={profile}
                onSubmit={handleFormSubmit}
                isLoading={isLoading}
              />
            </div>
          )}

          {/* Results */}
          {hasResult && !showForm && (
            <div className="space-y-6">
              <AuditSummaryBanner result={result!} profile={profile!} />

              {/* Score + stats row */}
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <ScoreCard result={result!} />
                </div>

                {/* Quick stats panel */}
                <div className="flex flex-col gap-4">
                  <StatTile
                    label="Issues Found"
                    value={result!.issues.length.toString()}
                    sub={`${result!.issues.filter((i) => i.severity === 'critical').length} critical`}
                    color="text-red-400"
                  />
                  <StatTile
                    label="Est. Score Lift"
                    value={`+${result!.priorityFixes.reduce((s, f) => s + f.estimatedLift, 0)}`}
                    sub="if all fixes applied"
                    color="text-emerald-400"
                  />
                  <StatTile
                    label="Quick Wins"
                    value={result!.priorityFixes.filter((f) => f.effort === 'quick-win').length.toString()}
                    sub="low-effort, high-impact"
                    color="text-brand-400"
                  />
                </div>
              </div>

              <TopIssues issues={result!.issues} />
              <PriorityFixes fixes={result!.priorityFixes} onViewGuide={setSelectedFix} />
            </div>
          )}
        </div>
      </main>
    </div>
    </>
  )
}

function StatTile({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-white/[0.06] bg-surface-50 p-4">
      <span className="text-xs text-slate-500">{label}</span>
      <span className={`text-3xl font-black leading-none ${color}`}>{value}</span>
      <span className="text-[11px] text-slate-500">{sub}</span>
    </div>
  )
}
