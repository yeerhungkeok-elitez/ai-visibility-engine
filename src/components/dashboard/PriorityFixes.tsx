import { Zap, Clock, Wrench, ArrowUpRight } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { getEffortColor, getImpactColor } from '@/lib/scoring'
import type { PriorityFix } from '@/types'
import clsx from 'clsx'

interface PriorityFixesProps {
  fixes: PriorityFix[]
  onViewGuide?: (fix: PriorityFix) => void
}

const effortIcon: Record<string, React.ReactNode> = {
  'quick-win': <Zap size={12} />,
  'medium':    <Clock size={12} />,
  'complex':   <Wrench size={12} />,
}

const effortLabel: Record<string, string> = {
  'quick-win': 'Quick Win',
  'medium':    'Medium Effort',
  'complex':   'Complex',
}

export function PriorityFixes({ fixes, onViewGuide }: PriorityFixesProps) {
  return (
    <Card className="animate-fade-up">
      <div className="mb-5">
        <h2 className="text-sm font-semibold text-white">Priority Fixes</h2>
        <p className="text-xs text-slate-500">Highest-ROI actions to improve your AI visibility score</p>
      </div>

      <div className="space-y-3">
        {fixes.map((fix, idx) => (
          <div
            key={fix.id}
            className="rounded-xl border border-white/[0.06] bg-surface-200 p-4 transition-colors hover:border-white/[0.10]"
          >
            <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600/20 text-xs font-bold text-brand-400">
                  {idx + 1}
                </span>
                <h3 className="text-sm font-semibold text-slate-100">{fix.title}</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={clsx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold', getEffortColor(fix.effort))}>
                  {effortIcon[fix.effort]}
                  {effortLabel[fix.effort]}
                </span>
                <span className={clsx('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold', getImpactColor(fix.impact))}>
                  {fix.impact} impact
                </span>
              </div>
            </div>

            <p className="mb-3 text-xs leading-relaxed text-slate-400">{fix.description}</p>

            {fix.actionHint && (
              <div className="mb-3 rounded-lg border border-white/[0.04] bg-surface-DEFAULT px-3 py-2">
                <p className="font-mono text-[11px] text-slate-400 break-all">{fix.actionHint}</p>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Est. score lift: <span className="font-semibold text-emerald-400">+{fix.estimatedLift} pts</span>
              </span>
              <button
                type="button"
                onClick={() => onViewGuide?.(fix)}
                className="flex items-center gap-1 rounded-lg border border-white/[0.06] bg-surface-300 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-brand-500/30 hover:text-brand-300"
              >
                View guide
                <ArrowUpRight size={11} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
