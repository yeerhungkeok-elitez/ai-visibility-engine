'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  FileText, Download, Printer, Copy, Check,
  AlertTriangle, LayoutDashboard, ExternalLink,
  Shield, TrendingUp, Zap, Target, Clock,
  MessageSquare, Code2, Building2, Star, ChevronRight,
  ArrowRight, BookOpen, Globe,
} from 'lucide-react'
import clsx from 'clsx'
import { loadProfile, loadDetailedAudit, loadFixPackFromStorage } from '@/lib/storage'
import { ReportScoreProjection } from '@/components/report/ReportScoreProjection'
import { computeProjection } from '@/lib/scoring/projection'
import type {
  DetailedAuditResult, ScoringIssue, FixPackEntry, CompanyProfile,
} from '@/types'

// ─── Score helpers ────────────────────────────────────────────────────────────

function sc(score: number) {
  if (score >= 70) return { text: 'text-emerald-700', bg: 'bg-emerald-50', bar: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-700', ring: 'ring-emerald-200' }
  if (score >= 50) return { text: 'text-amber-700', bg: 'bg-amber-50', bar: 'bg-amber-500', badge: 'bg-amber-100 text-amber-700', ring: 'ring-amber-200' }
  if (score >= 30) return { text: 'text-orange-700', bg: 'bg-orange-50', bar: 'bg-orange-500', badge: 'bg-orange-100 text-orange-700', ring: 'ring-orange-200' }
  return { text: 'text-red-700', bg: 'bg-red-50', bar: 'bg-red-500', badge: 'bg-red-100 text-red-700', ring: 'ring-red-200' }
}

function grade(score: number) {
  if (score >= 85) return 'A'
  if (score >= 70) return 'B'
  if (score >= 55) return 'C'
  if (score >= 40) return 'D'
  return 'F'
}

function gradeDesc(score: number) {
  if (score >= 70) return 'Strong AI Visibility'
  if (score >= 50) return 'Moderate AI Visibility'
  if (score >= 30) return 'Weak AI Visibility'
  return 'Critical — Low AI Visibility'
}

function impactBadge(impact: string) {
  if (impact === 'critical') return 'bg-red-100 text-red-700 border border-red-200'
  if (impact === 'high') return 'bg-orange-100 text-orange-700 border border-orange-200'
  if (impact === 'medium') return 'bg-amber-100 text-amber-700 border border-amber-200'
  return 'bg-slate-100 text-slate-600 border border-slate-200'
}

function effortBadge(effort: string) {
  if (effort === 'quick-win') return 'bg-emerald-100 text-emerald-700'
  if (effort === 'medium') return 'bg-blue-100 text-blue-700'
  return 'bg-purple-100 text-purple-700'
}

function effortLabel(effort: string) {
  if (effort === 'quick-win') return 'Quick Win'
  if (effort === 'medium') return 'Medium'
  return 'Complex'
}

// ─── Data helpers ─────────────────────────────────────────────────────────────

type IssueWithCat = ScoringIssue & { categoryName: string }

function allIssues(result: DetailedAuditResult): IssueWithCat[] {
  const impOrd: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 }
  const effOrd: Record<string, number> = { 'quick-win': 0, medium: 1, complex: 2 }
  return result.categories
    .flatMap(c => c.issues.map(i => ({ ...i, categoryName: c.name })))
    .sort((a, b) => {
      const d = (impOrd[a.impact] ?? 3) - (impOrd[b.impact] ?? 3)
      return d !== 0 ? d : (effOrd[a.effort] ?? 2) - (effOrd[b.effort] ?? 2)
    })
}

function execSummary(result: DetailedAuditResult, profile: CompanyProfile): [string, string] {
  const sorted = [...result.categories].sort((a, b) => b.score - a.score)
  const best = sorted[0]
  const worst = sorted[sorted.length - 1]
  const g = grade(result.overallScore)
  const d = gradeDesc(result.overallScore)
  const p1 = `${profile.companyName} scored ${result.overallScore}/100 (Grade ${g}) on the AI Visibility Engine audit, indicating ${d.toLowerCase()}. The audit analysed nine core categories: answer engine optimisation, generative engine readiness, entity clarity, technical SEO, schema markup, content depth, trust signals, off-site authority, and conversion readiness.`
  const crit = result.criticalIssues
  const p2 = `The strongest category is ${best.name} (${best.score}/100), while ${worst.name} (${worst.score}/100) represents the highest opportunity for improvement. ${crit > 0 ? `${crit} critical issue${crit !== 1 ? 's' : ''} require immediate attention to prevent exclusion from AI-generated recommendations.` : 'No critical issues were identified, though several recommended improvements will meaningfully strengthen AI visibility.'}`
  return [p1, p2]
}

type DiagCard = { question: string; catId: string; icon: React.ReactNode; good: string; fair: string; poor: string }

const DIAG: DiagCard[] = [
  {
    question: 'Does AI understand this business clearly?',
    catId: 'entity-clarity',
    icon: <Building2 size={15} />,
    good: 'Strong entity signals are present. AI engines can identify, categorise, and describe this business with confidence.',
    fair: 'Partial entity recognition. Strengthening brand signals will improve how AI categorises and recommends this business.',
    poor: 'AI engines struggle to identify what this business does. Critical entity information is missing — this is the highest priority fix.',
  },
  {
    question: 'Does the website answer buyer questions well?',
    catId: 'aeo-content-structure',
    icon: <MessageSquare size={15} />,
    good: 'The website answers common buyer questions through FAQs, structured headings, and clear content — well-positioned for AI citations.',
    fair: 'Some Q&A content exists but structured FAQ sections and conversational headings need expansion for AI to reliably cite this site.',
    poor: 'The website is not structured to answer buyer questions. AI assistants are unlikely to recommend or cite this business.',
  },
  {
    question: 'Does the brand have enough trust signals?',
    catId: 'trust-and-proof',
    icon: <Shield size={15} />,
    good: 'Strong trust signals detected: testimonials, case studies, client logos, and certifications are present and visible.',
    fair: 'Some trust signals exist. Case studies, client logos, or certifications would significantly strengthen AI confidence in this brand.',
    poor: 'Very few trust signals detected. AI engines strongly favour brands with visible social proof, reviews, and credibility indicators.',
  },
  {
    question: 'Is the website machine-readable by AI?',
    catId: 'schema-readiness',
    icon: <Code2 size={15} />,
    good: 'Good structured data coverage. AI engines can accurately parse and categorise all key pages on this website.',
    fair: 'Some schema markup is present but critical types — FAQPage, Organization, or Service schema — are missing.',
    poor: 'Minimal structured data. AI engines cannot reliably categorise this website or cite it in structured responses.',
  },
]

function genActionPlan(result: DetailedAuditResult) {
  const issues = allIssues(result)
  const qw = issues.filter(i => i.effort === 'quick-win')
  const med = issues.filter(i => i.effort === 'medium')
  const cpx = issues.filter(i => i.effort === 'complex')
  return [
    {
      week: 'Week 1',
      theme: 'Quick Technical & Schema Fixes',
      color: 'border-emerald-300 bg-emerald-50',
      headColor: 'text-emerald-800',
      items: qw.slice(0, 6),
    },
    {
      week: 'Week 2',
      theme: 'Page Content & FAQ Improvements',
      color: 'border-blue-300 bg-blue-50',
      headColor: 'text-blue-800',
      items: med.filter(i => ['critical', 'high'].includes(i.impact)).slice(0, 5),
    },
    {
      week: 'Week 3',
      theme: 'Trust Signals & Case Studies',
      color: 'border-purple-300 bg-purple-50',
      headColor: 'text-purple-800',
      items: [...med.filter(i => i.impact === 'medium'), ...cpx.slice(0, 2)].slice(0, 5),
    },
    {
      week: 'Week 4',
      theme: 'Internal Links & Conversion',
      color: 'border-amber-300 bg-amber-50',
      headColor: 'text-amber-800',
      items: [...cpx, ...med.filter(i => i.impact === 'low')].slice(0, 5),
    },
  ]
}

// ─── Export helpers ───────────────────────────────────────────────────────────

function exportMD(result: DetailedAuditResult, profile: CompanyProfile, fixPack: FixPackEntry[]): void {
  const now = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  const [p1, p2] = execSummary(result, profile)
  const issues = allIssues(result)
  const plan = genActionPlan(result)
  const proj = computeProjection(result, fixPack.map(e => e.issueId))

  let md = `# AI Visibility Audit Report — ${profile.companyName}\n\n`
  md += `**Generated:** ${now} | **Domain:** ${result.domain} | **Score:** ${result.overallScore}/100 (Grade ${grade(result.overallScore)})\n\n`
  md += `---\n\n## Executive Summary\n\n${p1}\n\n${p2}\n\n`

  // Projection section
  md += `---\n\n## Estimated Score Improvement\n\n`
  md += `| Milestone | Score | Lift |\n|---|---|---|\n`
  md += `| Current | ${proj.currentOverall}/100 | — |\n`
  md += `| After Quick Wins | ${proj.afterQuickWins}/100 | +${proj.afterQuickWins - proj.currentOverall} pts |\n`
  md += `| After All Fixes | ${proj.afterAllFixes}/100 | +${proj.afterAllFixes - proj.currentOverall} pts |\n`
  if (proj.fixPackActive) {
    md += `| Your Fix Pack | ${proj.afterFixPack}/100 | +${proj.afterFixPack - proj.currentOverall} pts |\n`
  }
  md += `\n**Top Score Contributors:**\n\n`
  proj.topMovers.slice(0, 5).forEach((m, i) => {
    md += `${i + 1}. **${m.issueTitle}** — +${Math.round(m.overallLift)} overall pts\n`
  })
  md += `\n> ${proj.afterAllFixes - proj.currentOverall} points of improvement possible. Projection is based on detected AEO/GEO readiness improvements. Actual AI visibility depends on search engines, third-party mentions, backlinks, and reviews.\n\n`

  md += `---\n\n## Score Overview\n\n`
  md += `| Category | Score | Grade |\n|---|---|---|\n`
  result.categories.forEach(c => { md += `| ${c.name} | ${c.score}/100 | ${grade(c.score)} |\n` })
  md += `\n**Overall: ${result.overallScore}/100 — ${gradeDesc(result.overallScore)}**\n\n`
  md += `---\n\n## Top Priority Issues\n\n`
  issues.slice(0, 10).forEach((issue, i) => {
    md += `### ${i + 1}. ${issue.title} (${issue.impact.toUpperCase()})\n`
    md += `**Category:** ${issue.categoryName} | **Effort:** ${effortLabel(issue.effort)}\n\n`
    if (issue.affectedUrl) md += `**Exact page to change:** ${issue.affectedUrl}\n\n`
    md += `${issue.description}\n\n**Why it matters:** ${issue.whyItMatters}\n\n**Fix:** ${issue.fix}\n\n`
  })
  md += `---\n\n## Quick Wins\n\n`
  issues.filter(i => i.effort === 'quick-win').forEach((issue, i) => {
    md += `${i + 1}. **${issue.title}** — ${issue.fix}`
    if (issue.affectedUrl) md += ` _(${issue.affectedUrl})_`
    md += '\n'
  })
  if (fixPack.length > 0) {
    md += `\n---\n\n## Fix Pack Summary (${fixPack.length} fixes generated)\n\n`
    fixPack.forEach((entry, i) => {
      md += `### ${i + 1}. ${entry.fixLabel}\n`
      md += `**Page:** ${entry.affectedUrl}\n\n\`\`\`\n${entry.fixContent}\n\`\`\`\n\n`
      if (entry.wordpressGuide) md += `**WordPress Guide:**\n${entry.wordpressGuide}\n\n`
    })
  }
  md += `---\n\n## 30-Day Action Plan\n\n`
  plan.forEach(w => {
    md += `### ${w.week}: ${w.theme}\n`
    if (w.items.length === 0) { md += `_No issues in this priority range._\n\n`; return }
    w.items.forEach(i => {
      md += `- **${i.title}** (${i.categoryName}) — ${i.fix}`
      if (i.affectedUrl) md += `\n  _Page: ${i.affectedUrl}_`
      md += '\n'
    })
    md += '\n'
  })
  md += `---\n\n## 90-Day GEO Roadmap\n\n`
  md += `### Month 1: Website Foundation\nFix all critical and high-impact issues. Implement Organization, FAQ, and Service schema. Rewrite meta titles and descriptions. Add FAQ sections to key pages.\n\n`
  md += `### Month 2: Authority & Content Cluster\nPublish case studies and testimonials. Build internal topic clusters. Start link building. Create expert content that AI tools can cite.\n\n`
  md += `### Month 3: Off-Site Visibility\nList on G2, Capterra, industry directories. Get press mentions. Encourage client reviews. Monitor competitor AI mentions and close content gaps.\n\n`
  md += `---\n\n*Generated by AI Visibility Engine · ${now}*\n`

  const blob = new Blob([md], { type: 'text/markdown; charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${result.domain}-ai-report-${new Date().toISOString().slice(0, 10)}.md`
  a.click()
  URL.revokeObjectURL(a.href)
}

function exportHTML(result: DetailedAuditResult, profile: CompanyProfile, fixPack: FixPackEntry[]): void {
  const now = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  const [p1, p2] = execSummary(result, profile)
  const issues = allIssues(result)
  const plan = genActionPlan(result)
  const proj = computeProjection(result, fixPack.map(e => e.issueId))
  const g = grade(result.overallScore)
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

  const scoreColor = (s: number) => s >= 70 ? '#10b981' : s >= 50 ? '#f59e0b' : s >= 30 ? '#f97316' : '#ef4444'
  const impColor = (i: string) => i === 'critical' ? '#dc2626' : i === 'high' ? '#ea580c' : i === 'medium' ? '#d97706' : '#64748b'

  let html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AI Visibility Report — ${esc(profile.companyName)}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,sans-serif;background:#f8fafc;color:#0f172a;line-height:1.6}
  .container{max-width:960px;margin:0 auto;padding:40px 24px}
  .header{background:linear-gradient(135deg,#1e293b,#0f172a);color:white;border-radius:16px;padding:40px;margin-bottom:32px}
  .header h1{font-size:1.75rem;font-weight:700;margin-bottom:4px}
  .header .sub{font-size:.875rem;color:#94a3b8;margin-bottom:24px}
  .score-ring{display:inline-flex;align-items:center;justify-content:center;width:80px;height:80px;border-radius:50%;border:4px solid ${scoreColor(result.overallScore)};font-size:1.75rem;font-weight:800;color:${scoreColor(result.overallScore)};background:rgba(255,255,255,.05)}
  .meta-row{display:flex;flex-wrap:wrap;gap:16px;margin-top:20px}
  .meta-pill{background:rgba(255,255,255,.1);border-radius:8px;padding:6px 14px;font-size:.75rem;color:#cbd5e1}
  section{background:white;border-radius:12px;border:1px solid #e2e8f0;padding:28px;margin-bottom:24px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
  section h2{font-size:1rem;font-weight:700;color:#0f172a;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid #f1f5f9}
  .score-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
  .score-card{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px}
  .score-card .name{font-size:.75rem;font-weight:600;color:#475569;margin-bottom:8px}
  .score-card .val{font-size:1.25rem;font-weight:700;margin-bottom:6px}
  .bar-bg{background:#e2e8f0;border-radius:9px;height:6px;overflow:hidden}
  .bar-fill{height:6px;border-radius:9px;transition:width .5s}
  .issue-row{padding:14px 0;border-bottom:1px solid #f1f5f9}
  .issue-row:last-child{border-bottom:none}
  .badges{display:flex;gap:6px;margin:6px 0}
  .badge{font-size:.6rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;padding:2px 8px;border-radius:9px}
  .week-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}
  .week-card{border-radius:10px;padding:18px;border:1px solid}
  .week-card h3{font-size:.875rem;font-weight:700;margin-bottom:4px}
  .week-card .theme{font-size:.75rem;color:#64748b;margin-bottom:12px}
  .week-card ul{list-style:disc;padding-left:16px;font-size:.8rem;color:#374151;display:flex;flex-direction:column;gap:6px}
  .month-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
  .month-card{border-radius:10px;padding:18px;background:#f8fafc;border:1px solid #e2e8f0}
  .month-card h3{font-size:.875rem;font-weight:700;color:#0f172a;margin-bottom:8px}
  .month-card p{font-size:.8rem;color:#475569;line-height:1.6}
  .fp-item{padding:14px;background:#f8fafc;border-radius:8px;margin-bottom:10px;border:1px solid #e2e8f0}
  .fp-item pre{background:#f1f5f9;padding:10px;border-radius:6px;font-size:.7rem;white-space:pre-wrap;word-break:break-all;margin-top:8px}
  .exec-p{font-size:.875rem;color:#374151;line-height:1.7;margin-bottom:14px}
  .diag-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
  .diag-card{border-radius:10px;padding:16px;border:1px solid #e2e8f0}
  .diag-q{font-size:.8rem;font-weight:700;color:#0f172a;margin-bottom:6px}
  .diag-txt{font-size:.78rem;color:#475569;line-height:1.6}
  footer{text-align:center;font-size:.75rem;color:#94a3b8;margin-top:32px;padding-top:16px;border-top:1px solid #e2e8f0}
  @media print{body{background:white}.container{padding:20px}section{box-shadow:none;break-inside:avoid}.week-grid,.month-grid{grid-template-columns:repeat(2,1fr)}.score-grid{grid-template-columns:repeat(3,1fr)}}
  @media(max-width:600px){.score-grid,.week-grid,.month-grid,.diag-grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="container">
<div class="header">
  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:24px;flex-wrap:wrap">
    <div>
      <h1>AI Visibility Audit Report</h1>
      <p class="sub">Confidential · Prepared for ${esc(profile.companyName)}</p>
      <div class="meta-row">
        <span class="meta-pill">🌐 ${esc(result.domain)}</span>
        <span class="meta-pill">📅 ${esc(now)}</span>
        <span class="meta-pill">📊 ${result.categories.length} categories analysed</span>
        <span class="meta-pill">⚠️ ${result.totalIssues} issues found</span>
      </div>
    </div>
    <div style="text-align:center">
      <div class="score-ring">${result.overallScore}</div>
      <div style="margin-top:8px;font-size:.7rem;color:#94a3b8">${esc(gradeDesc(result.overallScore))}</div>
    </div>
  </div>
</div>

<section>
  <h2>Executive Summary</h2>
  <p class="exec-p">${esc(p1)}</p>
  <p class="exec-p">${esc(p2)}</p>
</section>

<section>
  <h2>Estimated Score Improvement</h2>
  <div style="display:grid;grid-template-columns:repeat(${proj.fixPackActive ? 4 : 3},1fr);gap:12px;margin-bottom:20px">
    ${[
      { label: 'Current Score', score: proj.currentOverall, lift: 0 },
      { label: 'After Quick Wins', score: proj.afterQuickWins, lift: proj.afterQuickWins - proj.currentOverall },
      { label: 'After All Fixes', score: proj.afterAllFixes, lift: proj.afterAllFixes - proj.currentOverall },
      ...(proj.fixPackActive ? [{ label: `Your Fix Pack (${fixPack.length})`, score: proj.afterFixPack, lift: proj.afterFixPack - proj.currentOverall }] : []),
    ].map(({ label, score, lift }) => {
      const col = score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : score >= 30 ? '#f97316' : '#ef4444'
      return `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;text-align:center">
        <div style="width:52px;height:52px;border-radius:50%;border:2px solid ${col};display:flex;align-items:center;justify-content:center;margin:0 auto 6px;font-size:1.1rem;font-weight:800;color:${col}">${score}</div>
        ${lift > 0 ? `<div style="font-size:.7rem;font-weight:700;color:#10b981;margin-bottom:4px">+${lift} pts</div>` : ''}
        <div style="font-size:.7rem;font-weight:600;color:#475569">${esc(label)}</div>
      </div>`
    }).join('')}
  </div>
  <p style="font-size:.8rem;font-weight:700;color:#0f172a;margin-bottom:10px">Top Score Contributors</p>
  <ol style="padding-left:20px;font-size:.8rem;color:#374151;display:flex;flex-direction:column;gap:6px">
    ${proj.topMovers.slice(0, 5).map(m => `<li><strong>${esc(m.issueTitle)}</strong> — +${Math.round(m.overallLift)} overall pts</li>`).join('')}
  </ol>
  <p style="font-size:.7rem;color:#94a3b8;margin-top:14px;font-style:italic">Projection is based on detected AEO/GEO readiness improvements. Actual AI visibility depends on search engines, third-party mentions, backlinks, reviews, and platform-specific ranking systems.</p>
</section>

<section>
  <h2>Score Overview</h2>
  <div class="score-grid">
`
  result.categories.forEach(c => {
    const col = scoreColor(c.score)
    html += `<div class="score-card">
  <div class="name">${esc(c.name)}</div>
  <div class="val" style="color:${col}">${c.score}/100</div>
  <div class="bar-bg"><div class="bar-fill" style="width:${c.score}%;background:${col}"></div></div>
</div>\n`
  })
  html += `</div></section>\n`

  html += `<section><h2>Top Priority Issues</h2>\n`
  issues.slice(0, 8).forEach((issue, i) => {
    html += `<div class="issue-row">
  <div style="font-size:.875rem;font-weight:600;color:#0f172a">${i + 1}. ${esc(issue.title)}</div>
  <div class="badges">
    <span class="badge" style="background:${impColor(issue.impact)}22;color:${impColor(issue.impact)}">${esc(issue.impact)}</span>
    <span class="badge" style="background:#f1f5f9;color:#475569">${esc(effortLabel(issue.effort))}</span>
    <span class="badge" style="background:#ede9fe;color:#6d28d9">${esc(issue.categoryName)}</span>
  </div>
  <p style="font-size:.8rem;color:#475569;margin-top:4px">${esc(issue.whyItMatters)}</p>
  <p style="font-size:.78rem;color:#10b981;margin-top:4px">→ ${esc(issue.fix)}</p>
  ${issue.affectedUrl ? `<p style="font-size:.75rem;color:#64748b;margin-top:6px">📍 <strong>Exact page to change:</strong> <a href="${esc(issue.affectedUrl)}" style="color:#4f46e5">${esc(issue.affectedUrl)}</a></p>` : ''}
</div>\n`
  })
  html += `</section>\n`

  const quickWins = issues.filter(i => i.effort === 'quick-win')
  if (quickWins.length > 0) {
    html += `<section><h2>Quick Wins (${quickWins.length} available)</h2>\n<ul style="list-style:disc;padding-left:20px;display:flex;flex-direction:column;gap:8px">\n`
    quickWins.forEach(i => {
      html += `<li style="font-size:.8rem;color:#374151"><strong>${esc(i.title)}</strong> — ${esc(i.fix)}</li>\n`
    })
    html += `</ul></section>\n`
  }

  if (fixPack.length > 0) {
    html += `<section><h2>Fix Pack Summary (${fixPack.length} fixes generated)</h2>\n`
    fixPack.forEach((entry, i) => {
      html += `<div class="fp-item">
  <div style="font-size:.875rem;font-weight:600">${i + 1}. ${esc(entry.fixLabel)}</div>
  <div style="font-size:.75rem;color:#64748b;margin-top:2px">Page: ${esc(entry.affectedUrl)}</div>
  <pre>${esc(entry.fixContent)}</pre>`
      if (entry.wordpressGuide) {
        html += `<div style="margin-top:8px;padding:10px;background:#f0f9ff;border-radius:6px;font-size:.75rem;color:#0369a1"><strong>WordPress Guide:</strong><br>${esc(entry.wordpressGuide).replace(/\n/g, '<br>')}</div>`
      }
      html += `</div>\n`
    })
    html += `</section>\n`
  }

  html += `<section><h2>30-Day Action Plan</h2><div class="week-grid">\n`
  const weekColors = ['#d1fae5', '#dbeafe', '#ede9fe', '#fef3c7']
  const weekBorders = ['#6ee7b7', '#93c5fd', '#c4b5fd', '#fcd34d']
  const weekText = ['#065f46', '#1e40af', '#4c1d95', '#92400e']
  plan.forEach((w, idx) => {
    html += `<div class="week-card" style="background:${weekColors[idx]};border-color:${weekBorders[idx]}">
  <h3 style="color:${weekText[idx]}">${esc(w.week)}</h3>
  <div class="theme">${esc(w.theme)}</div>
  <ul>${w.items.length === 0 ? '<li style="color:#64748b">No issues in this range</li>' : w.items.map(i => `<li>${esc(i.title)}</li>`).join('')}</ul>
</div>\n`
  })
  html += `</div></section>\n`

  html += `<section><h2>90-Day GEO Roadmap</h2><div class="month-grid">
<div class="month-card"><h3>Month 1 — Website Foundation</h3><p>Resolve all critical and high-impact issues. Implement Organization, FAQ, and Service schema. Rewrite meta titles and descriptions. Add FAQ sections to key pages.</p></div>
<div class="month-card"><h3>Month 2 — Authority & Content</h3><p>Publish case studies and client testimonials. Build internal content clusters. Begin link building. Create expert content and data-driven articles that AI tools can cite.</p></div>
<div class="month-card"><h3>Month 3 — Off-Site Visibility</h3><p>List on G2, Capterra, Trustpilot, and industry directories. Pursue press mentions and guest articles. Encourage client reviews. Monitor competitor AI visibility and close content gaps.</p></div>
</div></section>\n`

  html += `<section><h2>AI Visibility Notes</h2>
<p style="font-size:.875rem;color:#374151;margin-bottom:12px">Based on this audit, the following factors may limit ${esc(profile.companyName)}'s presence in AI-generated responses:</p>
<ul style="list-style:disc;padding-left:20px;font-size:.8rem;color:#374151;display:flex;flex-direction:column;gap:8px">
`
  const weakCats = result.categories.filter(c => c.score < 50).sort((a, b) => a.score - b.score)
  if (weakCats.length === 0) {
    html += `<li>No major AI visibility blockers detected. Focus on continuous improvement in all categories.</li>\n`
  } else {
    weakCats.forEach(c => {
      html += `<li><strong>${esc(c.name)} (${c.score}/100):</strong> ${esc(c.description)}</li>\n`
    })
  }
  html += `</ul></section>\n`

  html += `<footer>AI Visibility Engine Audit Report · ${esc(profile.companyName)} · ${esc(now)}<br>This report is confidential and intended for internal use and client delivery.</footer>
</div>
</body>
</html>`

  const blob = new Blob([html], { type: 'text/html; charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${result.domain}-ai-report-${new Date().toISOString().slice(0, 10)}.html`
  a.click()
  URL.revokeObjectURL(a.href)
}

// ─── UI Components ────────────────────────────────────────────────────────────

function SectionCard({ title, subtitle, children, id }: {
  title: string; subtitle?: string; children: React.ReactNode; id?: string
}) {
  return (
    <section id={id} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm print:break-inside-avoid">
      <div className="mb-5 border-b border-slate-100 pb-4">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </section>
  )
}

function ScoreBar({ label, score, weight }: { label: string; score: number; weight?: number }) {
  const colors = sc(score)
  return (
    <div className="flex items-center gap-3">
      <div className="w-40 shrink-0 min-w-0">
        <span className="truncate text-xs font-medium text-slate-700">{label}</span>
        {weight !== undefined && (
          <span className="ml-1 text-[10px] text-slate-400">{Math.round(weight * 100)}%</span>
        )}
      </div>
      <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
        <div className={clsx('h-2 rounded-full transition-all', colors.bar)} style={{ width: `${score}%` }} />
      </div>
      <span className={clsx('w-12 text-right text-xs font-bold', colors.text)}>{score}/100</span>
    </div>
  )
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 py-24 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
        <FileText size={28} className="text-slate-400" />
      </div>
      <div>
        <h2 className="text-lg font-bold text-white">No audit data found</h2>
        <p className="mt-1.5 max-w-sm text-sm text-slate-400">
          Run a website audit first to generate a client report. The report uses your latest audit scores and fix pack.
        </p>
      </div>
      <Link
        href="/audit"
        className="flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-500"
      >
        <LayoutDashboard size={14} />
        Go to Audit
      </Link>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ReportPage() {
  const [result, setResult]   = useState<DetailedAuditResult | null>(null)
  const [profile, setProfile] = useState<CompanyProfile | null>(null)
  const [fixPack, setFixPack] = useState<FixPackEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [copied, setCopied]   = useState<string | null>(null)

  useEffect(() => {
    setResult(loadDetailedAudit())
    setProfile(loadProfile())
    setFixPack(loadFixPackFromStorage())
    setLoading(false)
  }, [])

  const copyText = useCallback((text: string, key: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key)
      setTimeout(() => setCopied(null), 2000)
    })
  }, [])

  if (loading) {
    return (
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-5xl space-y-4">
            {[360, 280, 320, 240].map((h, i) => (
              <div key={i} className="h-auto animate-pulse rounded-xl bg-surface-50 p-6" style={{ minHeight: h }}>
                <div className="h-4 w-32 rounded bg-surface-300 mb-4" />
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, j) => (
                    <div key={j} className="h-3 rounded bg-surface-200" style={{ width: `${70 + j * 8}%` }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!result || !profile) {
    return (
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-5xl">
            <EmptyState />
          </div>
        </div>
      </div>
    )
  }

  const colors = sc(result.overallScore)
  const [p1, p2] = execSummary(result, profile)
  const issues   = allIssues(result)
  const quickWins = issues.filter(i => i.effort === 'quick-win')
  const plan     = genActionPlan(result)
  const now      = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* ── Action bar (dark, stays in app theme) ── */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-surface-50/80 px-6 py-3 backdrop-blur-sm print:hidden">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600/20">
            <FileText size={15} className="text-brand-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Client Report</p>
            <p className="text-[10px] text-slate-500">
              {profile.companyName} · {result.domain} · {now}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => copyText(p1 + '\n\n' + p2, 'exec')}
            className={clsx(
              'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-all',
              copied === 'exec'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : 'border-white/[0.08] bg-surface-200 text-slate-400 hover:text-slate-200',
            )}
          >
            {copied === 'exec' ? <Check size={11} /> : <Copy size={11} />}
            Copy Summary
          </button>
          <button
            type="button"
            onClick={() => copyText(plan.map(w => `${w.week}: ${w.theme}\n${w.items.map(i => `• ${i.title}`).join('\n')}`).join('\n\n'), 'plan')}
            className={clsx(
              'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-all',
              copied === 'plan'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : 'border-white/[0.08] bg-surface-200 text-slate-400 hover:text-slate-200',
            )}
          >
            {copied === 'plan' ? <Check size={11} /> : <Copy size={11} />}
            Copy 30-Day Plan
          </button>
          <button
            type="button"
            onClick={() => exportMD(result, profile, fixPack)}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-surface-200 px-3 py-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-200 transition-colors"
          >
            <Download size={11} />
            Export MD
          </button>
          <button
            type="button"
            onClick={() => exportHTML(result, profile, fixPack)}
            className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-500 transition-colors shadow-lg shadow-brand-600/20"
          >
            <Download size={11} />
            Export HTML
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-surface-200 px-3 py-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-200 transition-colors"
          >
            <Printer size={11} />
            Print
          </button>
        </div>
      </div>

      {/* ── Report document (light professional theme) ── */}
      <div className="flex-1 overflow-y-auto bg-slate-100 p-6 print:bg-white print:p-0">
        <div className="mx-auto max-w-5xl space-y-5 print:max-w-none print:space-y-4">

          {/* ── Report header card ── */}
          <div className="rounded-xl bg-slate-900 p-8 text-white shadow-lg print:rounded-none print:shadow-none">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1">
                  AI Visibility Audit Report · Confidential
                </p>
                <h1 className="text-2xl font-bold text-white">{profile.companyName}</h1>
                <p className="mt-1 text-sm text-slate-400">{result.domain}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {[
                    `📅 ${now}`,
                    `📊 ${result.categories.length} categories`,
                    `⚠️ ${result.totalIssues} issues`,
                    `🚨 ${result.criticalIssues} critical`,
                    ...(fixPack.length > 0 ? [`📦 ${fixPack.length} fixes generated`] : []),
                  ].map(t => (
                    <span key={t} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-slate-300">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Score gauge */}
              <div className="flex flex-col items-center gap-2">
                <div className={clsx(
                  'flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 shadow-lg',
                  result.overallScore >= 70 ? 'border-emerald-400' : result.overallScore >= 50 ? 'border-amber-400' : result.overallScore >= 30 ? 'border-orange-400' : 'border-red-400',
                )}>
                  <span className={clsx('text-3xl font-black', colors.text.replace('text-', 'text-').replace('700', '400'))}>{result.overallScore}</span>
                  <span className="text-[10px] font-semibold text-slate-400">/ 100</span>
                </div>
                <div>
                  <p className={clsx('text-center text-xs font-bold', colors.text.replace('700', '400'))}>{grade(result.overallScore)}</p>
                  <p className="text-center text-[10px] text-slate-500">{gradeDesc(result.overallScore)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* ── Executive Summary ── */}
          <SectionCard id="executive-summary" title="Executive Summary">
            <p className="mb-4 text-sm leading-relaxed text-slate-700">{p1}</p>
            <p className="text-sm leading-relaxed text-slate-700">{p2}</p>
            {result.potentialLift > 0 && (
              <div className="mt-5 flex items-center gap-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3">
                <TrendingUp size={16} className="shrink-0 text-brand-600" />
                <p className="text-sm text-slate-700">
                  <span className="font-semibold text-brand-700">Estimated potential lift: +{result.potentialLift} points</span>
                  {' '}if all identified issues are resolved.
                </p>
              </div>
            )}
          </SectionCard>

          {/* ── Score Projection ── */}
          <ReportScoreProjection result={result} fixPack={fixPack} />

          {/* ── Score Overview ── */}
          <SectionCard id="scores" title="Score Overview" subtitle="9-category AI visibility breakdown — scored 0–100">
            <div className="space-y-3">
              {result.categories.map(cat => (
                <ScoreBar key={cat.id} label={cat.name} score={cat.score} weight={cat.weight} />
              ))}
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4">
              {result.categories.map(cat => {
                const c = sc(cat.score)
                return (
                  <div key={cat.id} className={clsx('rounded-lg p-3 text-center', c.bg)}>
                    <p className={clsx('text-xl font-black', c.text)}>{cat.score}</p>
                    <p className="mt-0.5 text-[10px] font-medium text-slate-600 leading-tight">{cat.name}</p>
                  </div>
                )
              })}
            </div>
          </SectionCard>

          {/* ── AI Visibility Diagnosis ── */}
          <SectionCard id="diagnosis" title="AI Visibility Diagnosis" subtitle="Plain-language assessment of AI recommendation readiness">
            <div className="grid gap-4 sm:grid-cols-2">
              {DIAG.map(d => {
                const cat = result.categories.find(c => c.id === d.catId)
                const s = cat?.score ?? 0
                const status = s >= 70 ? 'good' : s >= 40 ? 'fair' : 'poor'
                const statusColor = status === 'good' ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : status === 'fair' ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-red-700 bg-red-50 border-red-200'
                const statusLabel = status === 'good' ? '✓ Strong' : status === 'fair' ? '⚡ Needs Work' : '✗ Critical'
                return (
                  <div key={d.catId} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-2 flex items-start gap-2">
                      <span className="mt-0.5 shrink-0 text-slate-500">{d.icon}</span>
                      <p className="text-xs font-bold text-slate-800">{d.question}</p>
                    </div>
                    <span className={clsx('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold mb-2', statusColor)}>
                      {statusLabel} {cat ? `· ${cat.score}/100` : ''}
                    </span>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {status === 'good' ? d.good : status === 'fair' ? d.fair : d.poor}
                    </p>
                  </div>
                )
              })}
            </div>
          </SectionCard>

          {/* ── Top Priority Issues ── */}
          <SectionCard id="issues" title="Top Priority Issues" subtitle="Sorted by business impact — address critical issues first">
            <div className="divide-y divide-slate-100">
              {issues.slice(0, 10).map((issue, i) => (
                <div key={issue.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <p className="text-sm font-semibold text-slate-900">{issue.title}</p>
                        <span className={clsx('rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase', impactBadge(issue.impact))}>
                          {issue.impact}
                        </span>
                        <span className={clsx('rounded-full px-2 py-0.5 text-[10px] font-semibold', effortBadge(issue.effort))}>
                          {effortLabel(issue.effort)}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
                          {issue.categoryName}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mb-1.5">{issue.whyItMatters}</p>
                      <p className="text-xs font-medium text-slate-700">
                        <span className="mr-1 text-emerald-600">→</span>{issue.fix}
                      </p>
                      {issue.affectedUrl && (
                        <div className="mt-2 flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-400">Exact page to change:</span>
                          <a
                            href={issue.affectedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-medium text-brand-600 hover:text-brand-700 truncate max-w-xs"
                          >
                            <ExternalLink size={9} />
                            {issue.affectedUrl}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* ── Quick Wins ── */}
          {quickWins.length > 0 && (
            <SectionCard id="quick-wins" title={`Quick Wins — ${quickWins.length} available`} subtitle="High-impact fixes that can be done in under a day">
              <div className="grid gap-3 sm:grid-cols-2">
                {quickWins.map(issue => (
                  <div key={issue.id} className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                    <div className="flex items-start gap-2">
                      <Zap size={13} className="mt-0.5 shrink-0 text-emerald-600" />
                      <div>
                        <p className="text-xs font-semibold text-slate-800">{issue.title}</p>
                        <p className="mt-1 text-[11px] text-slate-600">{issue.fix}</p>
                        <span className="mt-1.5 inline-block text-[10px] font-medium text-emerald-700">{issue.categoryName}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          {/* ── Fix Pack Summary ── */}
          {fixPack.length > 0 && (
            <SectionCard id="fix-pack" title={`Fix Pack Summary — ${fixPack.length} generated`} subtitle="Collected fixes from the Auto-Fix Generator, ready to implement">
              <div className="space-y-3">
                {fixPack.map((entry, i) => (
                  <div key={entry.id} className="rounded-lg border border-slate-200 bg-slate-50">
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800">
                          {i + 1}. {entry.fixLabel}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate mt-0.5">{entry.affectedUrl}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(entry.fixContent, `fix-${entry.id}`)}
                        className={clsx(
                          'shrink-0 flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-colors',
                          copied === `fix-${entry.id}` ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-700',
                        )}
                      >
                        {copied === `fix-${entry.id}` ? <Check size={10} /> : <Copy size={10} />}
                        {copied === `fix-${entry.id}` ? 'Copied!' : 'Copy Fix'}
                      </button>
                    </div>
                    <div className="border-t border-slate-200 px-4 py-3">
                      <pre className="max-h-40 overflow-y-auto text-[10px] leading-relaxed text-slate-600 whitespace-pre-wrap break-words">
                        {entry.fixContent}
                      </pre>
                    </div>
                    {entry.wordpressGuide && (
                      <div className="border-t border-blue-100 bg-blue-50 px-4 py-3">
                        <p className="mb-1.5 text-[10px] font-semibold text-blue-700">
                          <BookOpen size={9} className="mr-1 inline" />
                          WordPress Guide
                        </p>
                        <pre className="text-[10px] leading-relaxed text-slate-600 whitespace-pre-wrap">
                          {entry.wordpressGuide}
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          {/* ── 30-Day Action Plan ── */}
          <SectionCard id="action-plan" title="30-Day Action Plan" subtitle="Prioritised week-by-week implementation roadmap">
            <div className="grid gap-4 sm:grid-cols-2">
              {plan.map((w, i) => {
                const weekStyles = [
                  'border-emerald-300 bg-emerald-50',
                  'border-blue-300 bg-blue-50',
                  'border-purple-300 bg-purple-50',
                  'border-amber-300 bg-amber-50',
                ]
                const headStyles = [
                  'text-emerald-800',
                  'text-blue-800',
                  'text-purple-800',
                  'text-amber-800',
                ]
                return (
                  <div key={w.week} className={clsx('rounded-xl border p-4', weekStyles[i])}>
                    <div className="mb-3">
                      <p className={clsx('text-xs font-black uppercase tracking-wide', headStyles[i])}>{w.week}</p>
                      <p className="text-sm font-semibold text-slate-800 mt-0.5">{w.theme}</p>
                    </div>
                    {w.items.length === 0 ? (
                      <p className="text-xs text-slate-500">No specific issues in this priority range.</p>
                    ) : (
                      <ul className="space-y-2">
                        {w.items.map(issue => (
                          <li key={issue.id} className="flex items-start gap-2 text-xs text-slate-700">
                            <ArrowRight size={11} className="mt-0.5 shrink-0 text-slate-400" />
                            <div>
                              <span><strong>{issue.title}</strong> — {issue.fix}</span>
                              {issue.affectedUrl && (
                                <div className="mt-0.5">
                                  <a
                                    href={issue.affectedUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[10px] text-brand-600 hover:text-brand-700 truncate max-w-[240px]"
                                  >
                                    <ExternalLink size={8} />
                                    {issue.affectedUrl}
                                  </a>
                                </div>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              })}
            </div>
          </SectionCard>

          {/* ── 90-Day GEO Roadmap ── */}
          <SectionCard id="roadmap" title="90-Day GEO Roadmap" subtitle="Strategic plan to build long-term AI recommendation authority">
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  month: 'Month 1',
                  label: 'Website Foundation',
                  icon: <Target size={16} />,
                  color: 'border-brand-200 bg-brand-50',
                  headColor: 'text-brand-700',
                  items: [
                    'Fix all critical and high-impact technical issues',
                    'Implement Organization, FAQ, and Service schema',
                    'Rewrite meta titles and descriptions on all key pages',
                    'Add FAQ sections to service and landing pages',
                    'Ensure every page has a unique, keyword-rich H1',
                  ],
                },
                {
                  month: 'Month 2',
                  label: 'Authority & Content',
                  icon: <Star size={16} />,
                  color: 'border-purple-200 bg-purple-50',
                  headColor: 'text-purple-700',
                  items: [
                    'Publish 2–3 client case studies with measurable results',
                    'Add team bios and expert credentials to About page',
                    'Create a topic cluster around your main service keyword',
                    'Publish data-driven content that AI tools can cite',
                    'Begin internal link building across the content cluster',
                  ],
                },
                {
                  month: 'Month 3',
                  label: 'Off-Site Visibility',
                  icon: <Globe size={16} />,
                  color: 'border-emerald-200 bg-emerald-50',
                  headColor: 'text-emerald-700',
                  items: [
                    'List on G2, Capterra, Trustpilot, and industry directories',
                    'Pursue 1–2 press mentions or guest articles',
                    'Encourage and respond to client reviews',
                    'Monitor competitor AI mentions — close content gaps',
                    'Track progress: measure AI citation frequency monthly',
                  ],
                },
              ].map(m => (
                <div key={m.month} className={clsx('rounded-xl border p-4', m.color)}>
                  <div className="mb-3 flex items-center gap-2">
                    <span className={m.headColor}>{m.icon}</span>
                    <div>
                      <p className={clsx('text-[10px] font-black uppercase tracking-wide', m.headColor)}>{m.month}</p>
                      <p className="text-sm font-bold text-slate-800">{m.label}</p>
                    </div>
                  </div>
                  <ul className="space-y-1.5">
                    {m.items.map((item, j) => (
                      <li key={j} className="flex items-start gap-1.5 text-xs text-slate-700">
                        <ChevronRight size={10} className="mt-0.5 shrink-0 text-slate-400" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* ── Competitor & AI Visibility Notes ── */}
          <SectionCard id="competitor-notes" title="AI Visibility Notes" subtitle="Factors that may affect AI recommendation frequency">
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
              <div className="flex items-start gap-2">
                <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600" />
                <p className="text-xs text-amber-800">
                  <strong>Key insight:</strong> AI tools like ChatGPT, Perplexity, and Google AI Overview
                  prioritise brands with strong entity clarity, FAQ content, structured data, and third-party
                  trust signals. Brands without these signals are frequently excluded from AI-generated answers.
                </p>
              </div>
            </div>

            {result.categories.filter(c => c.score < 50).length === 0 ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
                <Shield size={14} className="shrink-0 text-emerald-600" />
                <p className="text-xs text-emerald-800">
                  No major AI visibility blockers detected. Continue building authority in all categories.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-700">
                  The following weak categories may prevent {profile.companyName} from appearing in AI-generated recommendations:
                </p>
                {result.categories
                  .filter(c => c.score < 50)
                  .sort((a, b) => a.score - b.score)
                  .map(cat => {
                    const c = sc(cat.score)
                    return (
                      <div key={cat.id} className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                        <span className={clsx('mt-0.5 shrink-0 text-xl font-black', c.text)}>{cat.score}</span>
                        <div>
                          <p className="text-xs font-semibold text-slate-800">{cat.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{cat.description}</p>
                          {cat.issues.length > 0 && (
                            <p className="mt-1 text-[11px] text-slate-600">
                              Top issue: <strong>{cat.issues[0].title}</strong>
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  })}
              </div>
            )}

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="mb-3 text-xs font-semibold text-slate-700">What strong AI-recommended competitors typically have:</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  'Organization + FAQPage + Service schema on all pages',
                  'Dedicated FAQ and resource pages with 1,000+ words',
                  'Active Google Business Profile with 50+ reviews',
                  'LinkedIn, G2/Capterra/Clutch presence with ratings',
                  'Press mentions on 3+ industry publications',
                  'Expert bylines and author credentials on content',
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <Star size={11} className="mt-0.5 shrink-0 text-amber-500" />
                    <span className="text-[11px] text-slate-700">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </SectionCard>

          {/* ── Report footer ── */}
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-4 text-center shadow-sm">
            <p className="text-xs text-slate-500">
              Generated by <strong className="text-slate-700">AI Visibility Engine</strong> ·{' '}
              {profile.companyName} · {result.domain} · {now}
            </p>
            <p className="mt-1 text-[10px] text-slate-400">
              This report is confidential and intended for internal use and authorised client delivery.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 print:hidden">
              <button onClick={() => exportMD(result, profile, fixPack)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] text-slate-500 hover:text-slate-700 transition-colors">
                <Download size={10} />Export Markdown
              </button>
              <button onClick={() => exportHTML(result, profile, fixPack)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] text-slate-500 hover:text-slate-700 transition-colors">
                <Download size={10} />Export HTML
              </button>
              <button onClick={() => window.print()}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] text-slate-500 hover:text-slate-700 transition-colors">
                <Printer size={10} />Print Report
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
