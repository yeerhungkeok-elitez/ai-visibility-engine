'use client'

import { useState, useCallback, useEffect } from 'react'
import { Header } from '@/components/layout/Header'
import { ReportPreview } from '@/components/report/ReportPreview'
import { ExportButtons } from '@/components/report/ExportButtons'
import { generateReport } from '@/lib/reportGenerator'
import { generateCompetitorGapReport } from '@/lib/competitorGap/engine'
import { loadProfile, loadCompetitors, saveCompetitors } from '@/lib/storage'
import type { ReportData } from '@/lib/reportGenerator'
import type { CompanyProfile } from '@/types'
import { FileText, LayoutDashboard, X, Loader2, Building2, Globe, Tag } from 'lucide-react'
import Link from 'next/link'

function LoadingSkeleton() {
  return (
    <div className="space-y-5">
      <div className="h-56 animate-pulse rounded-xl bg-surface-50" />
      <div className="grid gap-4 sm:grid-cols-2">
        {[1, 2, 3, 4].map(i => (
          <div
            key={i}
            className="h-40 animate-pulse rounded-xl bg-surface-50"
            style={{ animationDelay: `${i * 100}ms` }}
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-xl bg-surface-50" style={{ animationDelay: '500ms' }} />
    </div>
  )
}

export default function ReportsPage() {
  const [profile, setProfile] = useState<CompanyProfile | null>(null)
  const [competitors, setCompetitors] = useState<[string, string, string]>(['', '', ''])
  const [report, setReport] = useState<ReportData | null>(null)
  const [generating, setGenerating] = useState(false)
  const [noProfile, setNoProfile] = useState(false)

  useEffect(() => {
    const p = loadProfile()
    setProfile(p)
    const saved = loadCompetitors()
    setCompetitors([
      saved[0] ?? '',
      saved[1] ?? '',
      saved[2] ?? '',
    ])
  }, [])

  const handleGenerate = useCallback(async () => {
    const currentProfile = loadProfile()
    if (!currentProfile) {
      setNoProfile(true)
      return
    }
    setNoProfile(false)
    setGenerating(true)
    setReport(null)

    const filled = competitors.filter(c => c.trim())
    saveCompetitors(filled)

    await new Promise(r => setTimeout(r, 1200))

    const competitorGap = filled.length > 0
      ? generateCompetitorGapReport(currentProfile, filled)
      : undefined

    const result = generateReport(currentProfile, competitorGap)
    setReport(result)
    setGenerating(false)
  }, [competitors])

  function setCompetitor(index: 0 | 1 | 2, value: string) {
    setCompetitors(prev => {
      const next: [string, string, string] = [...prev] as [string, string, string]
      next[index] = value
      return next
    })
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <Header
        title="AI Visibility Report"
        subtitle="Generate a full client-ready report with scores, issues, fixes, and a 90-day roadmap"
      />

      <main className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-5xl space-y-6">

          {/* No profile warning */}
          {noProfile && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/5 py-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15">
                <FileText size={24} className="text-amber-400" />
              </div>
              <h2 className="mb-2 text-lg font-bold text-white">No company profile found</h2>
              <p className="mb-5 max-w-sm text-sm text-slate-400">
                Set up your company profile on the Dashboard before generating a report.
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

          {/* Setup card */}
          <div className="rounded-xl border border-white/[0.06] bg-surface-50 p-5">
            <h3 className="mb-4 text-sm font-semibold text-white">Report Setup</h3>

            {/* Profile summary */}
            {profile ? (
              <div className="mb-5 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-surface-100 px-3 py-2 text-xs text-slate-300">
                  <Building2 size={12} className="text-slate-500" />
                  {profile.companyName}
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-surface-100 px-3 py-2 text-xs text-slate-300">
                  <Globe size={12} className="text-slate-500" />
                  {profile.website}
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-surface-100 px-3 py-2 text-xs text-slate-300">
                  <Tag size={12} className="text-slate-500" />
                  {profile.industry}
                </div>
              </div>
            ) : (
              <div className="mb-5 rounded-lg border border-white/[0.06] bg-surface-100 px-4 py-3 text-xs text-slate-500">
                No profile loaded — go to Dashboard to set up your company profile.
              </div>
            )}

            {/* Competitor inputs */}
            <div className="mb-5">
              <p className="mb-2 text-xs font-medium text-slate-400">
                Competitors <span className="text-slate-600">(optional — include gap analysis in report)</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {([0, 1, 2] as const).map(i => (
                  <div key={i} className="relative">
                    <input
                      value={competitors[i]}
                      onChange={e => setCompetitor(i, e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleGenerate()}
                      placeholder={`Competitor ${i + 1}`}
                      disabled={generating}
                      className="h-9 w-48 rounded-lg border border-white/[0.08] bg-surface-100 pl-3 pr-8 text-xs text-white placeholder-slate-600 outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 disabled:opacity-50"
                    />
                    {competitors[i] && (
                      <button
                        onClick={() => setCompetitor(i, '')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Generate button */}
            <button
              onClick={handleGenerate}
              disabled={generating || !profile}
              className="flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {generating ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Generating report…
                </>
              ) : (
                <>
                  <FileText size={14} />
                  Generate Report
                </>
              )}
            </button>
          </div>

          {/* Loading */}
          {generating && <LoadingSkeleton />}

          {/* Report output */}
          {report && !generating && (
            <div className="space-y-6 animate-fade-up">
              <ExportButtons report={report} />
              <ReportPreview report={report} />
            </div>
          )}

          {/* Empty state */}
          {!report && !generating && !noProfile && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-white/[0.06] bg-surface-50 py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-200 opacity-40">
                <FileText size={24} className="text-slate-400" />
              </div>
              <h3 className="text-sm font-semibold text-slate-300">
                Your report will appear here
              </h3>
              <p className="mt-1.5 max-w-xs text-xs text-slate-500">
                Configure your setup above and click Generate Report to create a full AI visibility audit report ready for client presentation.
              </p>
            </div>
          )}

        </div>
      </main>
    </div>
  )
}
