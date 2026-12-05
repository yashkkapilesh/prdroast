// Constructive mode: a prioritised fix list with concrete rewrites per finding.
import { DIMENSIONS } from './rules/index.js';
import { round1 } from './rules/helpers.js';

/**
 * @typedef {Object} Fix
 * @property {number} rank
 * @property {string} ruleId
 * @property {string} dimension
 * @property {string} dimensionName
 * @property {string} title
 * @property {number} impact        overall points this fix can recover (upper bound)
 * @property {string} why           what was measured
 * @property {string} fix           what to do
 * @property {string} [example]     example of good text
 * @property {{line: number|null, evidence: string|null, rewrite?: string}[]} occurrences
 */

/**
 * Build the prioritised fix list. Sorted by recoverable points, then rubric order.
 * @param {import('./score.js').Analysis} a
 * @param {{limit?: number}} [opts]
 * @returns {Fix[]}
 */
export function buildFixes(a, opts = {}) {
  /** @type {Map<string, import('./rules/helpers.js').Check>} */
  const defs = new Map();
  for (const d of DIMENSIONS) for (const c of d.checks) defs.set(c.id, c);
  /** @type {Omit<Fix, 'rank'>[]} */
  const out = [];
  let order = 0;
  const orderOf = new Map();
  for (const d of a.dimensions) {
    for (const c of d.checks) {
      orderOf.set(c.id, order++);
      if (c.ignored) continue;
      const lost = c.points > 0 ? c.points - c.earned : -c.earned;
      if (lost <= 0) continue;
      // A penalty cannot push a dimension below zero, so cap recoverable points at what the dimension actually lost.
      const dimLost = 10 - d.score;
      const effective = Math.min(lost, dimLost);
      if (effective <= 0) continue;
      const def = defs.get(c.id);
      const fs = a.findings.filter((f) => f.ruleId === c.id);
      out.push({
        ruleId: c.id,
        dimension: d.id,
        dimensionName: d.name,
        title: c.label,
        impact: round1((effective * d.weight) / 10),
        why: fs[0]?.message ?? c.detail ?? def?.rule ?? '',
        fix: def?.fix ?? '',
        example: def?.example,
        occurrences: fs.filter((f) => f.line !== null).slice(0, 6).map((f) => ({ line: f.line, evidence: f.evidence, rewrite: f.rewrite })),
      });
    }
  }
  out.sort((x, y) => y.impact - x.impact || orderOf.get(x.ruleId) - orderOf.get(y.ruleId));
  const limited = opts.limit ? out.slice(0, opts.limit) : out;
  return limited.map((f, i) => ({ rank: i + 1, ...f }));
}
