'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  FileBarChart2,
  Zap,
  Settings,
  ChevronRight,
  Bot,
  ScanSearch,
  GitCompare,
  FileText,
} from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  { label: 'Dashboard',        href: '/dashboard',       icon: LayoutDashboard },
  { label: 'Website Audit',    href: '/audit',            icon: FileBarChart2 },
  { label: 'Visibility Test',  href: '/visibility-test',  icon: ScanSearch },
  { label: 'Competitor Gap',   href: '/competitor-gap',   icon: GitCompare },
  { label: 'Reports',          href: '/reports',           icon: FileText },
  { label: 'Quick Wins',       href: '/quick-wins',       icon: Zap,      soon: true },
  { label: 'Settings',        href: '/settings',        icon: Settings, soon: true },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/[0.06] bg-surface-50">
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/[0.06] px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600">
          <Bot size={18} className="text-white" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-white">AI Visibility</p>
          <p className="text-[10px] font-medium tracking-widest text-brand-400 uppercase">Engine</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3">
        <p className="mb-2 mt-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Main
        </p>
        {navItems.map(({ label, href, icon: Icon, soon }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={soon ? '#' : href}
              className={clsx(
                'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                active
                  ? 'bg-brand-600/20 text-brand-300'
                  : 'text-slate-400 hover:bg-surface-200 hover:text-slate-200',
                soon && 'cursor-not-allowed opacity-50'
              )}
              onClick={soon ? (e) => e.preventDefault() : undefined}
            >
              <Icon size={16} className={active ? 'text-brand-400' : 'text-slate-500 group-hover:text-slate-300'} />
              <span className="flex-1">{label}</span>
              {soon && (
                <span className="rounded-full bg-surface-300 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                  Soon
                </span>
              )}
              {active && <ChevronRight size={14} className="text-brand-500" />}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-white/[0.06] p-4">
        <div className="flex items-center gap-3 rounded-lg p-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-purple-600 text-xs font-bold text-white">
            AV
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-300">Free Plan</p>
            <p className="text-[10px] text-slate-500">1 audit / month</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
