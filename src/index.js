// Public API. Browser-safe: the web app imports this exact module.
import { analyze, grade, verdict, checkOf, hash } from './score.js';
import { roast, extractFacts, SPICES } from './roast.js';
import { buildFixes } from './fixes.js';
import { battle } from './battle.js';
import { badge, badgeEndpoint, badgeColor } from './render/badge.js';
import { DIMENSIONS, allChecks } from './rules/index.js';
import { parseDocument, MAX_INPUT_CHARS } from './parse.js';

export const VERSION = '0.1.0';

/**
 * @typedef {import('./score.js').Analysis & {
 *   tool: string,
 *   version: string,
 *   mode: 'roast'|'fix',
 *   roast: ReturnType<typeof roast>,
 *   fixes: import('./fixes.js').Fix[],
 *   badge: ReturnType<typeof badge>,
 *   commentary?: string
 * }} Report
 */

/**
 * Review a PRD: deterministic analysis + roast + fix list + badge, in one object.
 * @param {string} text
 * @param {{name?: string, spice?: import('./roast.js').Spice, mode?: 'roast'|'fix', config?: import('./score.js').Config}} [opts]
 * @returns {Report}
 */
export function review(text, opts = {}) {
  const a = analyze(text, { name: opts.name, config: opts.config });
  return {
    tool: 'prdroast',
    version: VERSION,
    mode: opts.mode === 'fix' ? 'fix' : 'roast',
    ...a,
    roast: roast(a, opts.spice ?? 'medium'),
    fixes: buildFixes(a),
    badge: badge(a.score),
  };
}

export {
  analyze,
  roast,
  extractFacts,
  buildFixes,
  battle,
  badge,
  badgeEndpoint,
  badgeColor,
  grade,
  verdict,
  checkOf,
  hash,
  parseDocument,
  DIMENSIONS,
  allChecks,
  SPICES,
  MAX_INPUT_CHARS,
};
