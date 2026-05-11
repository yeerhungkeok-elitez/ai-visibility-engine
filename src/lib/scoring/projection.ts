import type { DetailedAuditResult, CategoryResult, ScoringIssue } from '@/types'

// ─── Config ───────────────────────────────────────────────────────────────────

// Points added to a category's primary score when the issue is fixed
const BASE_LIFT: Record<string, number> = {
  critical: 11,
  high:     8,
  medium:   5,
  low:      2,
}

// When issues in category A are fixed, a fraction of that lift carries over
// to related categories (cross-category spillover)
const SPILLOVER: Record<string, Record<string, number>> = {
  'schema-readiness':      { 'entity-clarity': 0.50, 'technical-seo': 0.30 },
  'entity-clarity':        { 'geo-authority-signals': 0.45, 'aeo-content-structure': 0.30 },
  'aeo-content-structure': { 'content-depth': 0.40, 'geo-authority-signals': 0.20 },
  'trust-and-proof':       { 'geo-authority-signals': 0.50, 'conversion-readiness': 0.30 },
  'content-depth':         { 'aeo-content-structure': 0.35, 'geo-authority-signals': 0.20 },
  'technical-seo':         { 'schema-readiness': 0.25, 'content-depth': 0.15 },
  'geo-authority-signals': { 'trust-and-proof': 0.30, 'entity-clarity': 0.20 },
  'off-site-visibility':   { 'geo-authority-signals': 0.45, 'trust-and-proof': 0.35 },
  'conversion-readiness':  { 'aeo-content-structure': 0.20, 'content-depth': 0.15 },
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface IssueLift {
  issueId:      string
  issueTitle:   string
  categoryId:   string
  effort:       string
  affectedUrl?: string
  pageType?:    string
  /** Weighted contribution to the overall score (used for ranking) */
  overallLift: number
}

export interface CategoryProjection {
  id:             string
  name:           string
  weight:         number
  currentScore:   number
  afterQuickWins: number
  afterAllFixes:  number
  afterFixPack:   number
  liftQuickWins:  number
  liftAllFixes:   number
  liftFixPack:    number
}

export interface ScoreProjection {
  currentOverall:    number
  afterQuickWins:    number
  afterMediumFixes:  number  // quick-wins + medium-effort (for week-2 milestone)
  afterAllFixes:     number
  afterFixPack:      number  // equals afterQuickWins when pack is empty
  fixPackActive:     boolean
  categoryProjections: CategoryProjection[]
  topMovers:       IssueLift[]  // top 6 by overall lift, all fixes
  quickWinMovers:  IssueLift[]  // top 5, quick-win subset
  fixPackMovers:   IssueLift[]  // top 5 for current pack (or quick wins)
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Computes raw (pre-cap) lift for a set of issues using diminishing returns.
// Issues are sorted highest-impact-first; each successive issue contributes
// 72% of the prior factor, reflecting real-world overlap between fixes.
function rawLift(issues: ScoringIssue[]): number {
  if (!issues.length) return 0
  const impOrd: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 }
  const sorted = [...issues].sort((a, b) => (impOrd[a.impact] ?? 2) - (impOrd[b.impact] ?? 2))
  let total = 0
  let factor = 1.0
  for (const iss of sorted) {
    total += (BASE_LIFT[iss.impact] ?? 2) * factor
    factor *= 0.72
  }
  return total
}

// Computes projected per-category scores for a given set of active issue IDs.
function projectScores(
  categories: CategoryResult[],
  activeIds: Set<string>,
): Record<string, number> {
  // Step 1 — primary raw lift per category from its own active issues
  const pRaw: Record<string, number> = {}
  for (const c of categories) {
    pRaw[c.id] = rawLift(c.issues.filter(i => activeIds.has(i.id)))
  }

  // Step 2 — spillover lift received from other categories
  const spillIn: Record<string, number> = {}
  for (const c of categories) {
    if (!pRaw[c.id]) continue
    for (const [target, factor] of Object.entries(SPILLOVER[c.id] ?? {})) {
      spillIn[target] = (spillIn[target] ?? 0) + pRaw[c.id] * factor
    }
  }

  // Step 3 — apply caps and compute final scores
  const out: Record<string, number> = {}
  for (const c of categories) {
    const headroom = Math.max(0, 100 - c.score)
    const primary  = Math.min(pRaw[c.id],        headroom * 0.85)
    const spill    = Math.min(spillIn[c.id] ?? 0, Math.max(0, headroom - primary) * 0.40)
    out[c.id] = Math.min(100, Math.round(c.score + primary + spill))
  }
  return out
}

function weightedTotal(scores: Record<string, number>, cats: CategoryResult[]): number {
  return Math.min(100, Math.round(
    cats.reduce((sum, c) => sum + (scores[c.id] ?? c.score) * c.weight, 0),
  ))
}

// Ranks issues by their weighted contribution to the overall score.
function buildMovers(cats: CategoryResult[], active: Set<string>): IssueLift[] {
  const wt = Object.fromEntries(cats.map(c => [c.id, c.weight]))
  const out: IssueLift[] = []

  for (const cat of cats) {
    for (const iss of cat.issues) {
      if (!active.has(iss.id)) continue
      const base = BASE_LIFT[iss.impact] ?? 2
      // overall lift = primary weighted contribution + cross-category spillover contributions
      let lift = base * (wt[cat.id] ?? 0.1)
      for (const [tid, f] of Object.entries(SPILLOVER[cat.id] ?? {})) {
        lift += base * f * (wt[tid] ?? 0.1)
      }
      out.push({
        issueId:     iss.id,
        issueTitle:  iss.title,
        categoryId:  cat.id,
        effort:      iss.effort,
        affectedUrl: iss.affectedUrl,
        pageType:    iss.pageType,
        overallLift: Math.round(lift * 10) / 10,
      })
    }
  }
  return out.sort((a, b) => b.overallLift - a.overallLift)
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Computes a score projection for a DetailedAuditResult.
 *
 * @param result        The detailed audit result.
 * @param fixPackIds    Issue IDs currently in the Fix Pack (ScoringIssue.id values).
 *                      If empty, Fix Pack scenario falls back to quick wins.
 */
export function computeProjection(
  result: DetailedAuditResult,
  fixPackIds: string[] = [],
): ScoreProjection {
  const { categories, overallScore } = result

  const allIds = new Set(categories.flatMap(c => c.issues.map(i => i.id)))
  const qwIds  = new Set(categories.flatMap(c =>
    c.issues.filter(i => i.effort === 'quick-win').map(i => i.id),
  ))
  const medIds = new Set(categories.flatMap(c =>
    c.issues.filter(i => i.effort !== 'complex').map(i => i.id),
  ))

  const fpActive = fixPackIds.length > 0
  const fpIds    = fpActive ? new Set(fixPackIds) : qwIds

  const qwScores  = projectScores(categories, qwIds)
  const medScores = projectScores(categories, medIds)
  const allScores = projectScores(categories, allIds)
  const fpScores  = fpActive ? projectScores(categories, fpIds) : qwScores

  const afterQuickWins   = weightedTotal(qwScores,  categories)
  const afterMediumFixes = weightedTotal(medScores, categories)
  const afterAllFixes    = weightedTotal(allScores, categories)
  const afterFixPack     = fpActive ? weightedTotal(fpScores, categories) : afterQuickWins

  return {
    currentOverall: overallScore,
    afterQuickWins,
    afterMediumFixes,
    afterAllFixes,
    afterFixPack,
    fixPackActive: fpActive,

    categoryProjections: categories.map(c => ({
      id:             c.id,
      name:           c.name,
      weight:         c.weight,
      currentScore:   c.score,
      afterQuickWins: qwScores[c.id]  ?? c.score,
      afterAllFixes:  allScores[c.id] ?? c.score,
      afterFixPack:   fpScores[c.id]  ?? c.score,
      liftQuickWins:  (qwScores[c.id]  ?? c.score) - c.score,
      liftAllFixes:   (allScores[c.id] ?? c.score) - c.score,
      liftFixPack:    (fpScores[c.id]  ?? c.score) - c.score,
    })),

    topMovers:      buildMovers(categories, allIds).slice(0, 6),
    quickWinMovers: buildMovers(categories, qwIds).slice(0, 5),
    fixPackMovers:  buildMovers(categories, fpIds).slice(0, 5),
  }
}
