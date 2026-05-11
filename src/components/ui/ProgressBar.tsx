'use client'

import clsx from 'clsx'

interface ProgressBarProps {
  value: number
  label?: string
  showValue?: boolean
  className?: string
}

function getBarColor(value: number) {
  if (value >= 70) return 'bg-emerald-500'
  if (value >= 45) return 'bg-amber-500'
  return 'bg-red-500'
}

export function ProgressBar({ value, label, showValue = true, className }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div className={clsx('w-full', className)}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          {label && <span className="text-slate-400">{label}</span>}
          {showValue && <span className="font-medium text-slate-300">{clamped}</span>}
        </div>
      )}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-300">
        <div
          className={clsx('h-full rounded-full transition-all duration-700', getBarColor(clamped))}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}
