import { AlertTriangle, AlertCircle, Info, CheckCircle2 } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import type { AuditIssue, Severity } from '@/types'

interface TopIssuesProps {
  issues: AuditIssue[]
}

const severityIcon: Record<Severity, React.ReactNode> = {
  critical: <AlertCircle size={14} className="text-red-400" />,
  high:     <AlertTriangle size={14} className="text-orange-400" />,
  medium:   <AlertTriangle size={14} className="text-yellow-400" />,
  low:      <Info size={14} className="text-sky-400" />,
}

const areaColors: Record<string, string> = {
  AEO:       'text-violet-400 bg-violet-400/10 border-violet-400/20',
  GEO:       'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
  Schema:    'text-pink-400 bg-pink-400/10 border-pink-400/20',
  Content:   'text-amber-400 bg-amber-400/10 border-amber-400/20',
  Technical: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
}

export function TopIssues({ issues }: TopIssuesProps) {
  const criticalCount = issues.filter((i) => i.severity === 'critical').length
  const highCount = issues.filter((i) => i.severity === 'high').length

  return (
    <Card className="animate-fade-up">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white">Top Issues Found</h2>
          <p className="text-xs text-slate-500">
            {criticalCount > 0 && `${criticalCount} critical`}
            {criticalCount > 0 && highCount > 0 && ', '}
            {highCount > 0 && `${highCount} high priority`}
            {criticalCount === 0 && highCount === 0 && 'Sorted by impact'}
          </p>
        </div>
        <span className="rounded-full border border-white/[0.06] bg-surface-200 px-2.5 py-0.5 text-xs font-medium text-slate-400">
          {issues.length} issues
        </span>
      </div>

      <div className="space-y-2">
        {issues.map((issue, idx) => (
          <div
            key={issue.id}
            className="group flex gap-3 rounded-lg border border-transparent p-3 transition-colors hover:border-white/[0.06] hover:bg-surface-200"
          >
            <div className="mt-0.5 shrink-0">{severityIcon[issue.severity]}</div>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-slate-200">{issue.title}</span>
                <span className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${areaColors[issue.area] ?? 'text-slate-400 bg-slate-400/10 border-slate-400/20'}`}>
                  {issue.area}
                </span>
                <Badge variant={issue.severity}>{issue.severity}</Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-500">{issue.description}</p>
            </div>
            <div className="shrink-0 text-right">
              <span className="text-xs text-slate-600">–{issue.impact}pts</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
