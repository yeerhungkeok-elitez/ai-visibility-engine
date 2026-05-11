import clsx from 'clsx'

type BadgeVariant = 'critical' | 'high' | 'medium' | 'low' | 'success' | 'info' | 'default'

interface BadgeProps {
  children: React.ReactNode
  variant?: BadgeVariant
  className?: string
}

const variantClasses: Record<BadgeVariant, string> = {
  critical: 'text-red-400 bg-red-400/10 border-red-400/25',
  high:     'text-orange-400 bg-orange-400/10 border-orange-400/25',
  medium:   'text-yellow-400 bg-yellow-400/10 border-yellow-400/25',
  low:      'text-sky-400 bg-sky-400/10 border-sky-400/25',
  success:  'text-emerald-400 bg-emerald-400/10 border-emerald-400/25',
  info:     'text-brand-400 bg-brand-400/10 border-brand-400/25',
  default:  'text-slate-400 bg-slate-400/10 border-slate-400/20',
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium tracking-wide',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  )
}
