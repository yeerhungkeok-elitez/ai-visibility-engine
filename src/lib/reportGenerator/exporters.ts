import type { ReportData, ActionItem } from './index'
import { DIMENSION_META, DIMENSIONS } from '@/types/competitorGap'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function e(s: string | number): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function scoreHex(score: number): string {
  if (score >= 70) return '#10b981'
  if (score >= 45) return '#f59e0b'
  return '#ef4444'
}

function impactHex(impact: string): string {
  if (impact === 'critical') return '#ef4444'
  if (impact === 'high')     return '#f97316'
  if (impact === 'medium')   return '#f59e0b'
  return '#60a5fa'
}

function effortBadge(effort: string): string {
  const map: Record<string, string> = {
    'quick-win': 'Quick Win',
    medium:      'Med. Effort',
    complex:     'Complex',
  }
  return map[effort] ?? effort
}

const WEEK_LABELS: Record<number, string> = {
  1: 'Week 1 — Quick Wins (Days 1–7)',
  2: 'Week 2 — Content Foundation (Days 8–14)',
  3: 'Week 3 — Authority Building (Days 15–21)',
  4: 'Week 4 — AI Optimization (Days 22–30)',
}

// ─── Download ─────────────────────────────────────────────────────────────────

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// ─── Markdown export ──────────────────────────────────────────────────────────

export function generateMarkdown(report: ReportData): string {
  const { profile, auditResult, executiveSummary, topIssues, fixGroups, competitorGap, thirtyDayPlan, ninetyDayRoadmap } = report
  const date = new Date(report.generatedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  const sections: string[] = []

  // Header
  sections.push(`# AI Visibility Report: ${profile.companyName}`)
  sections.push(`**Generated:** ${date}  \n**Domain:** ${profile.website}  \n**Industry:** ${profile.industry}  \n**AI Readiness Score:** ${auditResult.overallScore}/100 (Grade: ${auditResult.grade})`)
  sections.push('---')

  // 1. Executive Summary
  sections.push('## 01 Executive Summary')
  sections.push(`**${executiveSummary.headline}**\n\n${executiveSummary.overview}`)
  sections.push('### Strengths\n' + executiveSummary.strengths.map(s => `- ${s}`).join('\n'))
  sections.push('### Critical Gaps\n' + executiveSummary.gaps.map(g => `- ${g}`).join('\n'))
  sections.push('### Strategic Recommendation\n' + executiveSummary.recommendation)
  sections.push('---')

  // 2. AI Readiness Score
  sections.push('## 02 AI Recommendation Readiness Score')
  sections.push(`**Overall Score: ${auditResult.overallScore}/100 — Grade ${auditResult.grade}**\n\n*${auditResult.totalIssues} issues identified · ${auditResult.criticalIssues} critical · Up to ${auditResult.potentialLift} point improvement potential*`)

  sections.push('### Category Breakdown\n')
  const tableRows = auditResult.categories
    .sort((a, b) => b.score - a.score)
    .map(c => {
      const bar = '█'.repeat(Math.round(c.score / 10)) + '░'.repeat(10 - Math.round(c.score / 10))
      const status = c.score >= 70 ? '✅' : c.score >= 45 ? '⚠️' : '❌'
      return `| ${status} | ${c.name} | ${bar} | **${c.score}** | ${c.issues.length} issues |`
    })
  sections.push('| | Category | Score | Pts | Issues |\n|--|---|---|---|---|\n' + tableRows.join('\n'))
  sections.push('---')

  // 3. Top Issues
  sections.push('## 03 Top Issues')
  topIssues.slice(0, 6).forEach((issue, i) => {
    const impact = issue.impact.toUpperCase()
    sections.push(
      `### ${i + 1}. ${issue.title}\n` +
      `*${issue.priority} · ${impact} · ${effortBadge(issue.effort)}*\n\n` +
      `${issue.description}\n\n` +
      `> **Why it matters:** ${issue.whyItMatters}\n\n` +
      `> **Recommended fix:** ${issue.fix}`
    )
  })
  sections.push('---')

  // 4. Priority Fixes (quick-win first from categories)
  sections.push('## 04 Priority Fixes')
  const quickWins = auditResult.categories
    .flatMap(c => c.issues)
    .filter(i => i.effort === 'quick-win')
    .slice(0, 5)
  if (quickWins.length > 0) {
    quickWins.forEach((issue, i) => {
      sections.push(`### Quick Win ${i + 1}: ${issue.title}\n**Effort:** Quick Win | **Impact:** ${issue.impact}\n\n${issue.fix}`)
    })
  } else {
    sections.push('*No quick wins identified — all issues require medium or complex effort.*')
  }
  sections.push('---')

  // 5. Fix Assets
  sections.push('## 05 Auto-Generated Fix Assets')
  sections.push(`*${fixGroups.reduce((n, g) => n + g.fixes.length, 0)} ready-to-use assets generated across ${fixGroups.length} categories. Open the Fix Generator in the dashboard to copy individual assets.*\n`)
  fixGroups.forEach(g => {
    sections.push(`**${g.label}** — ${g.fixes.length} assets\n` + g.fixes.map(f => `  - ${f.label}`).join('\n'))
  })
  sections.push('---')

  // 6. Competitor Gap
  if (competitorGap) {
    sections.push('## 06 Competitor Gap Analysis')

    const compNames = competitorGap.competitors.map(c => c.name)
    const header = `| Dimension | ${profile.companyName} | ${compNames.join(' | ')} |`
    const sep    = `|---|${compNames.map(() => '---').join('|')}|---|`
    const rows   = DIMENSIONS.map(dim => {
      const brandScore = competitorGap.brand.scores[dim].score
      const compScores = competitorGap.competitors.map(c => {
        const s = c.scores[dim].score
        return s > brandScore ? `**${s}** ↑` : `${s}`
      })
      return `| ${DIMENSION_META[dim].label} | ${brandScore} | ${compScores.join(' | ')} |`
    })
    sections.push(header + '\n' + sep + '\n' + rows.join('\n'))

    sections.push('### Top Gaps to Close')
    competitorGap.opportunities.slice(0, 5).forEach((opp, i) => {
      sections.push(`**${i + 1}. ${opp.title}** *(${opp.maxGapPoints} pt gap · ${opp.priority} priority · ${effortBadge(opp.effort)})*\n\n${opp.description}`)
    })
    sections.push('---')
  }

  // 7. 30-day plan
  sections.push('## 07 30-Day Action Plan')
  for (let week = 1; week <= 4; week++) {
    const items = thirtyDayPlan.filter(a => a.week === week)
    sections.push(`### ${WEEK_LABELS[week]}`)
    items.forEach(item => {
      sections.push(`- [ ] **${item.title}** *(${effortBadge(item.effort)})*\n  ${item.description}`)
    })
  }
  sections.push('---')

  // 8. 90-day roadmap
  sections.push('## 08 90-Day GEO Roadmap')
  ninetyDayRoadmap.forEach(phase => {
    sections.push(`### Phase ${phase.phase}: ${phase.label} (${phase.timeframe})`)
    sections.push(`**Goal:** ${phase.goal}\n\n**Focus:** ${phase.focus}`)
    sections.push('**Actions:**\n' + phase.actions.map(a => `- ${a}`).join('\n'))
    sections.push('**KPIs:**\n' + phase.kpis.map(k => `- ${k}`).join('\n'))
  })
  sections.push('---')

  sections.push(`*Report generated by AI Visibility Engine · ${date}*`)

  return sections.join('\n\n')
}

// ─── HTML export ──────────────────────────────────────────────────────────────

export function generateHTML(report: ReportData): string {
  const { profile, auditResult, executiveSummary, topIssues, fixGroups, competitorGap, thirtyDayPlan, ninetyDayRoadmap } = report
  const date = new Date(report.generatedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  const scoreColor = scoreHex(auditResult.overallScore)

  function scoreBar(label: string, score: number): string {
    const color = scoreHex(score)
    return `
      <div class="score-row">
        <span class="score-label">${e(label)}</span>
        <div class="score-track"><div class="score-fill" style="width:${score}%;background:${color}"></div></div>
        <span class="score-num" style="color:${color}">${score}</span>
      </div>`
  }

  function issueCard(issue: { title: string; impact: string; priority: string; effort: string; description: string; fix: string }): string {
    const ic = impactHex(issue.impact)
    return `
      <div class="card mb-2">
        <div class="card-row">
          <span class="font-semibold">${e(issue.title)}</span>
          <div class="badges">
            <span class="badge" style="background:${ic}20;color:${ic};border-color:${ic}40">${e(issue.priority)}</span>
            <span class="badge" style="background:${ic}15;color:${ic};border-color:${ic}30">${e(issue.impact)}</span>
          </div>
        </div>
        <p class="muted mt-1">${e(issue.description)}</p>
        <div class="fix-block mt-2">
          <span class="fix-label">Recommended fix:</span> ${e(issue.fix)}
        </div>
      </div>`
  }

  function weekBlock(week: number, items: ActionItem[]): string {
    const catColors: Record<string, string> = {
      schema: '#6366f1', content: '#2563eb', authority: '#059669', ai: '#d97706', technical: '#64748b',
    }
    return `
      <div class="week-card">
        <div class="week-header">${e(WEEK_LABELS[week])}</div>
        ${items.map(item => `
          <div class="week-item">
            <div class="checkbox"></div>
            <div>
              <div class="font-semibold">${e(item.title)}
                <span class="badge ml-1" style="background:${catColors[item.category] ?? '#64748b'}18;color:${catColors[item.category] ?? '#64748b'};border-color:${catColors[item.category] ?? '#64748b'}30">${e(effortBadge(item.effort))}</span>
              </div>
              <div class="muted mt-1">${e(item.description)}</div>
            </div>
          </div>`).join('')}
      </div>`
  }

  const phaseGradients = [
    'linear-gradient(135deg,#0f172a,#1e40af)',
    'linear-gradient(135deg,#0f172a,#6d28d9)',
    'linear-gradient(135deg,#0f172a,#065f46)',
  ]

  const compGapSection = competitorGap ? (() => {
    const compNames = competitorGap.competitors.map(c => c.name)
    const headerCells = [`<th>Dimension</th>`, `<th style="color:#60a5fa">${e(profile.companyName)}</th>`, ...compNames.map(n => `<th>${e(n)}</th>`)]
    const rows = DIMENSIONS.map(dim => {
      const brandScore = competitorGap.brand.scores[dim].score
      const cells = competitorGap.competitors.map(comp => {
        const s = comp.scores[dim].score
        const ahead = s > brandScore
        return `<td style="color:${ahead ? '#ef4444' : '#64748b'};font-weight:${ahead ? '700' : '400'}">${s}${ahead ? ' ↑' : ''}</td>`
      })
      return `<tr><td>${e(DIMENSION_META[dim].label)}</td><td style="color:${scoreHex(brandScore)};font-weight:700">${brandScore}</td>${cells.join('')}</tr>`
    })
    const topOpps = competitorGap.opportunities.slice(0, 4).map(opp => `
      <div class="card mb-2">
        <div class="card-row">
          <span class="font-semibold">${e(opp.title)}</span>
          <span class="badge" style="background:#ef444420;color:#ef4444;border-color:#ef444440">${opp.maxGapPoints} pt gap</span>
        </div>
        <p class="muted mt-1">${e(opp.description)}</p>
      </div>`).join('')
    return `
      <div class="section">
        <div class="section-head"><span class="section-num">06</span><span class="section-title">Competitor Gap Analysis</span></div>
        <div class="section-body">
          <div class="overflow-x">
            <table class="comp-table">
              <thead><tr>${headerCells.join('')}</tr></thead>
              <tbody>${rows.join('')}</tbody>
            </table>
          </div>
          <h4 class="sub-heading mt-4">Top Gaps to Close</h4>
          ${topOpps}
        </div>
      </div>`
  })() : ''

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>AI Visibility Report — ${e(profile.companyName)}</title>
  <style>
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f1f5f9;color:#0f172a;font-size:14px;line-height:1.7}
    .page{max-width:860px;margin:0 auto;padding:32px 20px}

    /* Cover */
    .cover{background:linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%);color:#fff;padding:48px;border-radius:16px;margin-bottom:28px}
    .cover-badge{display:inline-block;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);padding:4px 14px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;margin-bottom:20px}
    .cover h1{font-size:30px;font-weight:800;margin-bottom:6px;letter-spacing:-.5px}
    .cover .meta{font-size:12px;opacity:.65;margin-bottom:24px}
    .score-chip{display:inline-flex;align-items:center;gap:16px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.15);border-radius:999px;padding:12px 24px}
    .score-chip .big{font-size:36px;font-weight:900;color:${e(scoreColor)};line-height:1}
    .score-chip .label{font-size:12px;opacity:.7;line-height:1.4}
    .score-chip .grade{font-size:22px;font-weight:800;color:${e(scoreColor)};line-height:1}

    /* Sections */
    .section{background:#fff;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:20px;overflow:hidden;break-inside:avoid}
    .section-head{display:flex;align-items:center;gap:12px;padding:18px 24px;border-bottom:1px solid #f1f5f9}
    .section-num{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8;min-width:24px}
    .section-title{font-size:17px;font-weight:700;color:#0f172a}
    .section-body{padding:24px}

    /* Text */
    .font-semibold{font-weight:600}
    .muted{font-size:12px;color:#64748b}
    .mt-1{margin-top:6px}
    .mt-2{margin-top:12px}
    .mt-4{margin-top:20px}
    .mb-2{margin-bottom:10px}
    .ml-1{margin-left:4px}
    p{margin-bottom:10px}

    /* Score bars */
    .score-row{display:flex;align-items:center;gap:12px;margin:7px 0}
    .score-label{font-size:12px;color:#475569;min-width:180px}
    .score-track{flex:1;height:6px;background:#f1f5f9;border-radius:3px;overflow:hidden}
    .score-fill{height:100%;border-radius:3px;transition:width .3s}
    .score-num{font-size:13px;font-weight:700;min-width:30px;text-align:right}

    /* Badges */
    .badge{display:inline-flex;align-items:center;border:1px solid;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:600}
    .badges{display:flex;gap:6px;flex-wrap:wrap}

    /* Cards */
    .card{border:1px solid #f1f5f9;border-radius:8px;padding:14px 16px}
    .card-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
    .fix-block{background:#f8fafc;border-left:3px solid #3b82f6;border-radius:0 6px 6px 0;padding:8px 12px;font-size:12px}
    .fix-label{font-weight:600;color:#1e40af}

    /* Strengths/gaps */
    .two-col{display:grid;grid-template-columns:1fr 1fr;gap:16px}
    .list-box{background:#f8fafc;border-radius:8px;padding:14px 16px}
    .list-box h4{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px}
    .list-box ul{list-style:none}
    .list-box ul li{font-size:12px;color:#475569;padding:4px 0;padding-left:14px;position:relative}
    .list-box ul li::before{position:absolute;left:0}
    .strength li::before{content:'✓';color:#10b981}
    .gap li::before{content:'△';color:#ef4444}

    /* Week cards */
    .week-card{border:1px solid #e2e8f0;border-radius:8px;margin-bottom:14px;overflow:hidden}
    .week-header{background:#f8fafc;padding:10px 16px;font-size:12px;font-weight:700;color:#475569;border-bottom:1px solid #e2e8f0}
    .week-item{display:flex;align-items:flex-start;gap:12px;padding:12px 16px;border-bottom:1px solid #f8fafc}
    .week-item:last-child{border-bottom:none}
    .checkbox{width:16px;height:16px;border:2px solid #cbd5e1;border-radius:4px;flex-shrink:0;margin-top:3px}

    /* Phase cards */
    .phase-card{border-radius:10px;margin-bottom:14px;overflow:hidden}
    .phase-head{padding:20px 24px;color:#fff}
    .phase-tag{font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;opacity:.7;margin-bottom:4px}
    .phase-title{font-size:20px;font-weight:800;margin-bottom:2px}
    .phase-time{font-size:12px;opacity:.75}
    .phase-body{background:#fff;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 10px 10px;padding:20px 24px}
    .phase-goal{font-size:13px;font-weight:600;color:#0f172a;margin-bottom:6px}
    .phase-focus{font-size:12px;color:#64748b;margin-bottom:14px}
    .sub-heading{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#94a3b8;margin-bottom:8px}
    .action-list,.kpi-list{list-style:none;margin-bottom:14px}
    .action-list li,.kpi-list li{font-size:12px;color:#475569;padding:3px 0 3px 16px;position:relative}
    .action-list li::before{content:'→';position:absolute;left:0;color:#94a3b8}
    .kpi-list li::before{content:'✓';position:absolute;left:0;color:#10b981;font-weight:700}
    .two-col-phase{display:grid;grid-template-columns:1fr 1fr;gap:16px}

    /* Competitor table */
    .overflow-x{overflow-x:auto}
    .comp-table{width:100%;border-collapse:collapse;font-size:13px}
    .comp-table th{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#94a3b8;padding:10px 12px;border-bottom:1px solid #f1f5f9;text-align:left}
    .comp-table td{padding:9px 12px;border-bottom:1px solid #f8fafc}
    .comp-table tr:last-child td{border-bottom:none}

    /* Footer */
    .footer{text-align:center;padding:24px;font-size:11px;color:#94a3b8}

    @media print{
      body{background:#fff}
      .page{max-width:100%;padding:0}
      .cover{border-radius:0}
      .section{box-shadow:none}
      .two-col,.two-col-phase{grid-template-columns:1fr 1fr}
    }
    @media(max-width:600px){
      .two-col,.two-col-phase{grid-template-columns:1fr}
      .cover{padding:28px}
      .cover h1{font-size:22px}
    }
  </style>
</head>
<body>
<div class="page">

  <!-- Cover -->
  <div class="cover">
    <div class="cover-badge">AI Visibility Report</div>
    <h1>${e(profile.companyName)}</h1>
    <div class="meta">${e(date)} &nbsp;·&nbsp; ${e(profile.website)} &nbsp;·&nbsp; ${e(profile.industry)}</div>
    <div class="score-chip">
      <div>
        <div class="big">${auditResult.overallScore}</div>
        <div class="label">out of 100</div>
      </div>
      <div style="width:1px;height:40px;background:rgba(255,255,255,.2)"></div>
      <div>
        <div class="grade">${e(auditResult.grade)}</div>
        <div class="label">AI Readiness<br>Grade</div>
      </div>
      <div style="width:1px;height:40px;background:rgba(255,255,255,.2)"></div>
      <div>
        <div style="font-size:20px;font-weight:800;color:#60a5fa">${auditResult.totalIssues}</div>
        <div class="label">Issues found<br>${auditResult.criticalIssues} critical</div>
      </div>
    </div>
  </div>

  <!-- 1. Executive Summary -->
  <div class="section">
    <div class="section-head"><span class="section-num">01</span><span class="section-title">Executive Summary</span></div>
    <div class="section-body">
      <p style="font-size:16px;font-weight:700;color:#0f172a;margin-bottom:12px">${e(executiveSummary.headline)}</p>
      <p>${e(executiveSummary.overview)}</p>
      <div class="two-col">
        <div class="list-box strength">
          <h4 style="color:#059669">Strengths</h4>
          <ul>${executiveSummary.strengths.map(s => `<li>${e(s)}</li>`).join('')}</ul>
        </div>
        <div class="list-box gap">
          <h4 style="color:#dc2626">Critical Gaps</h4>
          <ul>${executiveSummary.gaps.map(g => `<li>${e(g)}</li>`).join('')}</ul>
        </div>
      </div>
      <div class="fix-block mt-2">
        <span class="fix-label">Strategic Recommendation:</span> ${e(executiveSummary.recommendation)}
      </div>
    </div>
  </div>

  <!-- 2. Score -->
  <div class="section">
    <div class="section-head"><span class="section-num">02</span><span class="section-title">AI Recommendation Readiness Score</span></div>
    <div class="section-body">
      <div style="display:flex;align-items:center;gap:24px;margin-bottom:20px;flex-wrap:wrap">
        <div style="text-align:center">
          <div style="font-size:48px;font-weight:900;color:${e(scoreColor)};line-height:1">${auditResult.overallScore}</div>
          <div class="muted">Grade ${e(auditResult.grade)} · ${auditResult.potentialLift} pt lift potential</div>
        </div>
      </div>
      <div class="sub-heading">Category Breakdown</div>
      ${auditResult.categories.sort((a, b) => b.score - a.score).map(c => scoreBar(c.name, c.score)).join('')}
    </div>
  </div>

  <!-- 3. Top Issues -->
  <div class="section">
    <div class="section-head"><span class="section-num">03</span><span class="section-title">Top Issues</span></div>
    <div class="section-body">
      ${topIssues.slice(0, 6).map(i => issueCard(i)).join('')}
    </div>
  </div>

  <!-- 4. Priority Fixes -->
  <div class="section">
    <div class="section-head"><span class="section-num">04</span><span class="section-title">Priority Fixes</span></div>
    <div class="section-body">
      ${(() => {
        const qw = auditResult.categories.flatMap(c => c.issues).filter(i => i.effort === 'quick-win').slice(0, 5)
        if (!qw.length) return '<p class="muted">No quick-win fixes identified — all issues require medium or complex effort.</p>'
        return qw.map((issue, i) => `
          <div class="card mb-2">
            <div class="card-row">
              <span class="font-semibold">Quick Win ${i + 1}: ${e(issue.title)}</span>
              <span class="badge" style="background:#dcfce7;color:#16a34a;border-color:#bbf7d0">Quick Win</span>
            </div>
            <p class="muted mt-1">${e(issue.fix)}</p>
          </div>`).join('')
      })()}
    </div>
  </div>

  <!-- 5. Fix Assets -->
  <div class="section">
    <div class="section-head"><span class="section-num">05</span><span class="section-title">Auto-Generated Fix Assets</span></div>
    <div class="section-body">
      <p class="muted" style="margin-bottom:16px">${fixGroups.reduce((n, g) => n + g.fixes.length, 0)} ready-to-use assets across ${fixGroups.length} categories. Open the Fix Generator in the dashboard to copy individual assets.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px">
        ${fixGroups.map(g => `
          <div style="border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px">
            <div class="font-semibold" style="font-size:13px;margin-bottom:4px">${e(g.label)}</div>
            <div style="font-size:24px;font-weight:800;color:#2563eb">${g.fixes.length}</div>
            <div class="muted">assets ready</div>
            <ul style="list-style:none;margin-top:8px">${g.fixes.slice(0, 3).map(f => `<li style="font-size:11px;color:#94a3b8;padding:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">· ${e(f.label)}</li>`).join('')}${g.fixes.length > 3 ? `<li style="font-size:11px;color:#94a3b8;padding:2px 0">+ ${g.fixes.length - 3} more</li>` : ''}</ul>
          </div>`).join('')}
      </div>
    </div>
  </div>

  <!-- 6. Competitor Gap -->
  ${compGapSection}

  <!-- 7. 30-Day Plan -->
  <div class="section">
    <div class="section-head"><span class="section-num">${competitorGap ? '07' : '06'}</span><span class="section-title">30-Day Action Plan</span></div>
    <div class="section-body">
      ${[1, 2, 3, 4].map(w => weekBlock(w, thirtyDayPlan.filter(a => a.week === w))).join('')}
    </div>
  </div>

  <!-- 8. 90-Day Roadmap -->
  <div class="section">
    <div class="section-head"><span class="section-num">${competitorGap ? '08' : '07'}</span><span class="section-title">90-Day GEO Roadmap</span></div>
    <div class="section-body">
      ${ninetyDayRoadmap.map((phase, i) => `
        <div class="phase-card">
          <div class="phase-head" style="background:${phaseGradients[i]}">
            <div class="phase-tag">Phase ${phase.phase}</div>
            <div class="phase-title">${e(phase.label)}</div>
            <div class="phase-time">${e(phase.timeframe)}</div>
          </div>
          <div class="phase-body">
            <div class="phase-goal">${e(phase.goal)}</div>
            <div class="phase-focus">${e(phase.focus)}</div>
            <div class="two-col-phase">
              <div>
                <div class="sub-heading">Actions</div>
                <ul class="action-list">${phase.actions.map(a => `<li>${e(a)}</li>`).join('')}</ul>
              </div>
              <div>
                <div class="sub-heading">KPIs</div>
                <ul class="kpi-list">${phase.kpis.map(k => `<li>${e(k)}</li>`).join('')}</ul>
              </div>
            </div>
          </div>
        </div>`).join('')}
    </div>
  </div>

  <div class="footer">AI Visibility Report · ${e(profile.companyName)} · Generated ${e(date)}</div>
</div>
</body>
</html>`
}

export function printReport(report: ReportData): void {
  const html = generateHTML(report)
  const win  = window.open('', '_blank')
  if (!win) return
  win.document.write(html)
  win.document.close()
  win.focus()
  setTimeout(() => win.print(), 400)
}
