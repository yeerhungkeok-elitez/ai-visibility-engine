import { ScanSearch, Bell } from 'lucide-react'

interface HeaderProps {
  title: string
  subtitle?: string
  onRunAudit?: () => void
}

export function Header({ title, subtitle, onRunAudit }: HeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.06] bg-surface-50/80 px-6 backdrop-blur-sm">
      <div>
        <h1 className="text-base font-semibold text-white">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.06] bg-surface-200 text-slate-400 transition-colors hover:text-slate-200"
        >
          <Bell size={14} />
        </button>
        {onRunAudit && (
          <button
            type="button"
            onClick={onRunAudit}
            className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-brand-600/20 transition-all hover:bg-brand-500 active:scale-95"
          >
            <ScanSearch size={14} />
            Run Audit
          </button>
        )}
      </div>
    </header>
  )
}
