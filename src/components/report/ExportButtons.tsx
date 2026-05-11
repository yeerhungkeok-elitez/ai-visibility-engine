'use client'

import { useState } from 'react'
import { Download, FileText, Printer, CheckCircle2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { generateMarkdown, generateHTML, printReport } from '@/lib/reportGenerator/exporters'
import type { ReportData } from '@/lib/reportGenerator'

interface ExportButtonsProps {
  report: ReportData
}

type ExportState = 'idle' | 'working' | 'done'

function ExportButton({
  icon: Icon,
  label,
  sublabel,
  state,
  onClick,
}: {
  icon: LucideIcon
  label: string
  sublabel: string
  state: ExportState
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      disabled={state === 'working'}
      className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-surface-100 px-4 py-3 text-left transition-all hover:border-white/[0.14] hover:bg-surface-200 disabled:opacity-50"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600/20">
        {state === 'done' ? (
          <CheckCircle2 size={16} className="text-emerald-400" />
        ) : (
          <Icon size={16} className="text-brand-400" />
        )}
      </div>
      <div>
        <div className="text-xs font-semibold text-white">
          {state === 'working' ? 'Preparing…' : state === 'done' ? 'Downloaded!' : label}
        </div>
        <div className="text-[11px] text-slate-500">{sublabel}</div>
      </div>
    </button>
  )
}

export function ExportButtons({ report }: ExportButtonsProps) {
  const [mdState, setMdState] = useState<ExportState>('idle')
  const [htmlState, setHtmlState] = useState<ExportState>('idle')
  const [printState, setPrintState] = useState<ExportState>('idle')

  async function handleMarkdown() {
    setMdState('working')
    await new Promise(r => setTimeout(r, 300))
    generateMarkdown(report)
    setMdState('done')
    setTimeout(() => setMdState('idle'), 2500)
  }

  async function handleHTML() {
    setHtmlState('working')
    await new Promise(r => setTimeout(r, 400))
    generateHTML(report)
    setHtmlState('done')
    setTimeout(() => setHtmlState('idle'), 2500)
  }

  async function handlePrint() {
    setPrintState('working')
    await new Promise(r => setTimeout(r, 200))
    printReport(report)
    setPrintState('done')
    setTimeout(() => setPrintState('idle'), 2500)
  }

  return (
    <div className="sticky top-0 z-10 rounded-xl border border-white/[0.06] bg-surface-100/80 p-4 backdrop-blur-sm">
      <div className="mb-3 flex items-center gap-2">
        <Download size={14} className="text-slate-400" />
        <span className="text-xs font-semibold text-slate-300">Export Report</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <ExportButton
          icon={FileText}
          label="Markdown"
          sublabel=".md file for Notion, Docs"
          state={mdState}
          onClick={handleMarkdown}
        />
        <ExportButton
          icon={FileText}
          label="HTML"
          sublabel="Self-contained, print-ready"
          state={htmlState}
          onClick={handleHTML}
        />
        <ExportButton
          icon={Printer}
          label="Print / PDF"
          sublabel="Opens browser print dialog"
          state={printState}
          onClick={handlePrint}
        />
      </div>
    </div>
  )
}
