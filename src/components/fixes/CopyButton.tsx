'use client'

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import clsx from 'clsx'

interface CopyButtonProps {
  text: string
  label?: string
  size?: 'sm' | 'md'
  className?: string
}

export function CopyButton({ text, label = 'Copy', size = 'sm', className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback for browsers without clipboard API
      const el = document.createElement('textarea')
      el.value = text
      el.style.position = 'fixed'
      el.style.opacity = '0'
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const isSmall = size === 'sm'

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={clsx(
        'inline-flex shrink-0 items-center gap-1.5 rounded-lg border font-medium transition-all',
        isSmall
          ? 'px-2.5 py-1.5 text-[11px]'
          : 'px-3.5 py-2 text-xs',
        copied
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
          : 'border-white/[0.08] bg-surface-300 text-slate-300 hover:border-white/[0.14] hover:bg-surface-400 hover:text-white active:scale-95',
        className
      )}
    >
      {copied ? (
        <>
          <Check size={isSmall ? 11 : 13} />
          Copied!
        </>
      ) : (
        <>
          <Copy size={isSmall ? 11 : 13} />
          {label}
        </>
      )}
    </button>
  )
}
