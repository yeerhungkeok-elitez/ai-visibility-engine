import { ReactNode } from 'react'
import clsx from 'clsx'

interface CardProps {
  children: ReactNode
  className?: string
  glow?: boolean
}

export function Card({ children, className, glow }: CardProps) {
  return (
    <div
      className={clsx(
        'rounded-xl border border-white/[0.06] bg-surface-50 p-5',
        glow && 'shadow-[0_0_30px_-8px_rgba(99,102,241,0.25)]',
        className
      )}
    >
      {children}
    </div>
  )
}
