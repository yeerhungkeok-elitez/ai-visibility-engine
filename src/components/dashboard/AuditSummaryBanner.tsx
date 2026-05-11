import { Globe, Clock, ShieldCheck } from 'lucide-react'
import { getGradeLetter, getScoreColor } from '@/lib/scoring'
import type { AuditResult, CompanyProfile } from '@/types'

interface AuditSummaryBannerProps {
  result: AuditResult
  profile: CompanyProfile
}

export function AuditSummaryBanner({ result, profile }: AuditSummaryBannerProps) {
  const grade = getGradeLetter(result.overallScore)
  const color = getScoreColor(result.overallScore)
  const ts = new Date(result.auditedAt).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })

  return (
    <div className="mb-6 flex flex-wrap items-center gap-4 rounded-xl border border-white/[0.06] bg-surface-50/60 px-4 py-3">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Globe size={13} className="text-slate-500" />
        <span className="font-medium text-slate-300">{result.domain}</span>
      </div>
      <div className="h-3 w-px bg-white/10 hidden sm:block" />
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Clock size={13} className="text-slate-500" />
        Last audited {ts}
      </div>
      <div className="h-3 w-px bg-white/10 hidden sm:block" />
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <ShieldCheck size={13} className="text-slate-500" />
        {profile.companyName}
      </div>
      <div className="ml-auto">
        <span
          className="rounded-full px-3 py-1 text-xs font-bold"
          style={{ backgroundColor: `${color}18`, color }}
        >
          Grade {grade}
        </span>
      </div>
    </div>
  )
}
