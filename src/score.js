// Scoring engine: runs every check, rolls up dimension scores, overall score and grade.
// Browser-safe and deterministic: same input + same config => same output.
import { parseDocument } from './parse.js';
import { DIMENSIONS } from './rules/index.js';
import { BUZZWORDS } from './lexicon.js';
import { round1 } from './rules/helpers.js';

/**
 * @typedef {Object} Config
 * @property {Record<string, number>} [weights]      override dimension weights by id
 * @property {string[]} [ignore]                     check ids to skip (earn full credit, no findings)
 * @property {string[]} [extraBuzzwords]             additional slop words (plain words, matched on word boundaries)
 *
 * @typedef {Object} CheckOutcome
 * @property {string} id
 * @property {string} label
 * @property {number} points
 * @property {number} earned
 * @property {string} [detail]
 * @property {boolean} [ignored]
 * @property {Record<string, unknown>} [data]
 *
 * @typedef {Object} DimensionResult
 * @property {string} id
 * @property {string} name
 * @property {string} short
 * @property {number} weight
 * @property {number} score   0-10
 * @property {CheckOutcome[]} checks
 *
 * @typedef {Object} Analysis
 * @property {string} file
 * @property {string} title
 * @property {number} score   0-100
 * @property {string} grade
 * @property {string} verdict
 * @property {{words: number, sentences: number, avgSentenceWords: number, headings: number, readingMinutes: number, lines: number, truncated: boolean}} stats
 * @property {DimensionResult[]} dimensions
 * @property {import('./rules/helpers.js').Finding[]} findings
 * @property {string} textHash
 */

/**
 * Letter grade for a 0-100 score.
 * @param {number} score
 */
export function grade(score) {
  const bands = [
    [97, 'A+'], [93, 'A'], [90, 'A-'], [87, 'B+'], [83, 'B'], [80, 'B-'],
    [77, 'C+'], [73, 'C'], [70, 'C-'], [67, 'D+'], [63, 'D'], [60, 'D-'],
  ];
  for (const [min, g] of bands) if (score >= min) return /** @type {string} */ (g);
  return 'F';
}

/**
 * One-phrase verdict for a 0-100 score.
 * @param {number} score
 */
export function verdict(score) {
  if (score >= 90) return 'Ship it';
  if (score >= 75) return 'Solid';
  if (score >= 60) return 'Needs a pass';
  if (score >= 40) return 'Rework';
  return 'Start over';
}

/**
 * Stable 32-bit FNV-1a hash, hex encoded.
 * @param {string} s
 */
export function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Severity from points lost on a check.
 * @param {number} lost
 * @returns {'error'|'warning'|'note'}
 */
function severity(lost) {
  if (lost >= 3) return 'error';
  if (lost >= 1) return 'warning';
  return 'note';
}

/**
 * Escape a user-provided word for use inside a RegExp.
 * @param {string} s
 */
function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Analyse a PRD and return the full deterministic scorecard.
 * @param {string} text
 * @param {{name?: string, config?: Config}} [opts]
 * @returns {Analysis}
 */
export function analyze(text, opts = {}) {
  const config = opts.config ?? {};
  const doc = parseDocument(text, opts.name ?? 'document');
  const ignore = new Set(config.ignore ?? []);
  const extra = (config.extraBuzzwords ?? [])
    .filter((w) => typeof w === 'string' && w.trim() && w.length <= 60)
    .slice(0, 200)
    .map((w) => ({ term: w.trim().toLowerCase(), pattern: escapeRegExp(w.trim()), replace: '[be specific]', hint: 'Listed in your config.' }));
  const ctx = { buzzwords: [...BUZZWORDS, ...extra], config };

  /** @type {DimensionResult[]} */
  const dimensions = [];
  /** @type {import('./rules/helpers.js').Finding[]} */
  const findings = [];

  for (const dim of DIMENSIONS) {
    let total = 0;
    /** @type {CheckOutcome[]} */
    const checks = [];
    for (const check of dim.checks) {
      if (ignore.has(check.id)) {
        const earned = check.points > 0 ? check.points : 0;
        total += earned;
        checks.push({ id: check.id, label: check.label, points: check.points, earned, ignored: true });
        continue;
      }
      const res = check.run(doc, ctx);
      const earned = check.points > 0 ? Math.max(0, Math.min(check.points, res.earned)) : Math.max(check.points, Math.min(0, res.earned));
      total += earned;
      const lost = check.points > 0 ? check.points - earned : -earned;
      checks.push({ id: check.id, label: check.label, points: check.points, earned: round1(earned) || 0, detail: res.detail, data: res.data });
      for (const f of res.findings ?? []) {
        findings.push({ ...f, ruleId: f.ruleId || check.id, dimension: dim.id, severity: severity(lost) });
      }
    }
    const weight = typeof config.weights?.[dim.id] === 'number' && config.weights[dim.id] >= 0 ? config.weights[dim.id] : dim.weight;
    dimensions.push({ id: dim.id, name: dim.name, short: dim.short, weight, score: round1(Math.max(0, Math.min(10, total))), checks });
  }

  const wsum = dimensions.reduce((a, d) => a + d.weight, 0) || 1;
  const score = Math.round((dimensions.reduce((a, d) => a + d.score * d.weight, 0) / wsum) * 10);

  findings.sort((a, b) => (a.line ?? 0) - (b.line ?? 0) || a.ruleId.localeCompare(b.ruleId));

  const units = doc.sentences.filter((s) => s.words >= 3);
  return {
    file: doc.name,
    title: doc.title,
    score,
    grade: grade(score),
    verdict: verdict(score),
    stats: {
      words: doc.words,
      sentences: units.length,
      avgSentenceWords: units.length ? round1(units.reduce((a, s) => a + s.words, 0) / units.length) : 0,
      headings: doc.sections.length,
      readingMinutes: Math.max(1, Math.round(doc.words / 230)),
      lines: doc.lines.length,
      truncated: doc.truncated,
    },
    dimensions,
    findings,
    textHash: hash(doc.text),
  };
}

/**
 * Look up a check outcome by id.
 * @param {Analysis} a
 * @param {string} id
 * @returns {CheckOutcome|undefined}
 */
export function checkOf(a, id) {
  for (const d of a.dimensions) for (const c of d.checks) if (c.id === id) return c;
  return undefined;
}
