'use client'

import { useState } from 'react'
import { Building2, Globe, ChevronDown } from 'lucide-react'
import type { CompanyProfile, Industry, CompanySize } from '@/types'
import { Card } from '@/components/ui/Card'
import clsx from 'clsx'

interface CompanyFormProps {
  initial?: CompanyProfile | null
  onSubmit: (profile: CompanyProfile) => void
  isLoading?: boolean
}

const industries: { value: Industry; label: string }[] = [
  { value: 'technology',   label: 'Technology / SaaS' },
  { value: 'ecommerce',    label: 'E-Commerce / Retail' },
  { value: 'healthcare',   label: 'Healthcare' },
  { value: 'finance',      label: 'Finance / FinTech' },
  { value: 'education',    label: 'Education / EdTech' },
  { value: 'marketing',    label: 'Marketing / Agency' },
  { value: 'legal',        label: 'Legal / Professional Services' },
  { value: 'real-estate',  label: 'Real Estate' },
  { value: 'other',        label: 'Other' },
]

const sizes: { value: CompanySize; label: string; desc: string }[] = [
  { value: 'solo',       label: 'Solo',       desc: '1 person' },
  { value: 'small',      label: 'Small',      desc: '2–50' },
  { value: 'medium',     label: 'Medium',     desc: '51–500' },
  { value: 'enterprise', label: 'Enterprise', desc: '500+' },
]

const inputClass =
  'w-full rounded-lg border border-white/[0.08] bg-surface-200 px-3.5 py-2.5 text-sm text-slate-200 placeholder-slate-500 outline-none transition-colors focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20'

const labelClass = 'mb-1.5 block text-xs font-medium text-slate-400'

export function CompanyForm({ initial, onSubmit, isLoading }: CompanyFormProps) {
  const [form, setForm] = useState<Omit<CompanyProfile, 'auditedAt'>>({
    companyName: initial?.companyName ?? '',
    website:     initial?.website ?? '',
    industry:    initial?.industry ?? 'technology',
    companySize: initial?.companySize ?? 'small',
  })

  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({})

  function validate() {
    const e: typeof errors = {}
    if (!form.companyName.trim()) e.companyName = 'Company name is required'
    if (!form.website.trim()) e.website = 'Website URL is required'
    else if (!/^https?:\/\/.+/.test(form.website) && !form.website.includes('.')) {
      e.website = 'Enter a valid URL (e.g. https://example.com)'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    onSubmit({ ...form, auditedAt: new Date().toISOString() })
  }

  return (
    <Card className="animate-fade-up">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600/20">
          <Building2 size={16} className="text-brand-400" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">Company Profile</h2>
          <p className="text-xs text-slate-500">Enter your details to generate an AI visibility audit</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Company Name */}
          <div>
            <label className={labelClass}>Company Name</label>
            <input
              type="text"
              placeholder="Acme Corporation"
              value={form.companyName}
              onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
              className={clsx(inputClass, errors.companyName && 'border-red-500/50')}
            />
            {errors.companyName && <p className="mt-1 text-xs text-red-400">{errors.companyName}</p>}
          </div>

          {/* Website */}
          <div>
            <label className={labelClass}>Website URL</label>
            <div className="relative">
              <Globe size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="https://acme.com"
                value={form.website}
                onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                className={clsx(inputClass, 'pl-8', errors.website && 'border-red-500/50')}
              />
            </div>
            {errors.website && <p className="mt-1 text-xs text-red-400">{errors.website}</p>}
          </div>
        </div>

        {/* Industry */}
        <div>
          <label className={labelClass}>Industry</label>
          <div className="relative">
            <select
              value={form.industry}
              onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value as Industry }))}
              className={clsx(inputClass, 'appearance-none pr-8')}
            >
              {industries.map((i) => (
                <option key={i.value} value={i.value}>{i.label}</option>
              ))}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
          </div>
        </div>

        {/* Company Size */}
        <div>
          <label className={labelClass}>Company Size</label>
          <div className="grid grid-cols-4 gap-2">
            {sizes.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setForm((f) => ({ ...f, companySize: s.value }))}
                className={clsx(
                  'flex flex-col items-center rounded-lg border px-3 py-2.5 text-center transition-colors',
                  form.companySize === s.value
                    ? 'border-brand-500/50 bg-brand-600/15 text-brand-300'
                    : 'border-white/[0.06] bg-surface-200 text-slate-400 hover:border-white/[0.12] hover:text-slate-200'
                )}
              >
                <span className="text-xs font-semibold">{s.label}</span>
                <span className="text-[10px] opacity-60">{s.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/20 transition-all hover:bg-brand-500 active:scale-[0.99] disabled:opacity-60"
        >
          {isLoading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Analyzing…
            </>
          ) : (
            'Generate AI Visibility Audit'
          )}
        </button>
      </form>
    </Card>
  )
}
