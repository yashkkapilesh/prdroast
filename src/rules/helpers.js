// Shared helpers for rubric checks. Browser-safe.

/**
 * @typedef {import('../parse.js').Doc} Doc
 * @typedef {import('../parse.js').Line} Line
 * @typedef {import('../parse.js').Section} Section
 *
 * @typedef {Object} Finding
 * @property {string} ruleId      e.g. "metrics.vanity"
 * @property {string} [dimension] filled in by the scorer
 * @property {'error'|'warning'|'note'} [severity]
 * @property {string} message
 * @property {number|null} line   1-based line, null for document-level findings
 * @property {string|null} evidence quoted text from the document
 * @property {string} [rewrite]   concrete rewrite suggestion for this occurrence
 *
 * @typedef {Object} CheckResult
 * @property {number} earned          points earned (0..points, or points..0 for penalties)
 * @property {Finding[]} [findings]
 * @property {string} [detail]        short human explanation of the measurement
 * @property {Record<string, unknown>} [data] machine-readable measurement (counts, terms)
 *
 * @typedef {Object} CheckContext
 * @property {import('../lexicon.js').Term[]} buzzwords
 * @property {Record<string, unknown>} config
 *
 * @typedef {Object} Check
 * @property {string} id           globally unique, "<dimension>.<name>"
 * @property {string} label        short name
 * @property {number} points       max points (positive) or max penalty (negative)
 * @property {string} rule         the documented scoring rule
 * @property {string} fix          what to do when the check fails
 * @property {string} [example]    an example of good text
 * @property {(doc: Doc, ctx: CheckContext) => CheckResult} run
 *
 * @typedef {Object} Dimension
 * @property {string} id
 * @property {string} name
 * @property {string} short       label used on cards (<= 12 chars)
 * @property {number} weight      share of the 100-point total
 * @property {string} description
 * @property {Check[]} checks
 */

/**
 * Build a fresh global, case-insensitive, unicode regex.
 * @param {string|RegExp} src
 * @param {boolean} [words] wrap in word boundaries
 * @returns {RegExp}
 */
export function rx(src, words = false) {
  const s = typeof src === 'string' ? src : src.source;
  return new RegExp(words ? `(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])` : s, 'giu');
}

/**
 * Find every match of a pattern across lines.
 * @param {Line[]} lines
 * @param {string|RegExp} pattern
 * @param {boolean} [words]
 * @returns {{line: number, text: string, match: string, index: number}[]}
 */
export function matchLines(lines, pattern, words = false) {
  const out = [];
  for (const l of lines) {
    if (!l.text) continue;
    const r = rx(pattern, words);
    let m;
    while ((m = r.exec(l.text))) {
      out.push({ line: l.n, text: l.text, match: m[0], index: m.index });
      if (m[0] === '') r.lastIndex++;
    }
  }
  return out;
}

/**
 * True when any line matches.
 * @param {Line[]} lines
 * @param {string|RegExp} pattern
 * @param {boolean} [words]
 */
export function anyLine(lines, pattern, words = false) {
  return lines.some((l) => l.text && rx(pattern, words).test(l.text));
}

/**
 * Sections whose heading matches the pattern.
 * @param {Doc} doc
 * @param {string|RegExp} pattern
 * @returns {Section[]}
 */
export function findSections(doc, pattern) {
  return doc.sections.filter((s) => rx(pattern).test(s.title));
}

/**
 * Content lines inside the given sections (deduplicated, in order).
 * @param {Doc} doc
 * @param {Section[]} sections
 * @returns {Line[]}
 */
export function sectionLines(doc, sections) {
  const keep = new Set();
  for (const s of sections) for (let n = s.start; n <= s.end; n++) keep.add(n);
  return doc.content.filter((l) => keep.has(l.n));
}

/**
 * Word count of section bodies.
 * @param {Line[]} lines
 */
export function wordsIn(lines) {
  let w = 0;
  for (const l of lines) {
    const m = l.text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu);
    w += m ? m.length : 0;
  }
  return w;
}

/**
 * Quote a line for evidence, centring on the match when the line is long.
 * @param {string} text
 * @param {number} [index]
 * @param {number} [max]
 */
export function excerpt(text, index = 0, max = 140) {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const start = Math.max(0, Math.min(index - Math.floor(max / 3), t.length - max));
  return (start > 0 ? '…' : '') + t.slice(start, start + max).trim() + (start + max < t.length ? '…' : '');
}

/**
 * Step function: returns points for the first threshold the value reaches.
 * @param {number} value
 * @param {[number, number][]} steps  [[minValue, points], ...] in descending order of minValue
 */
export function tier(value, steps) {
  for (const [min, pts] of steps) if (value >= min) return pts;
  return 0;
}

/**
 * Inverse step function for "lower is better" measurements.
 * @param {number} value
 * @param {[number, number][]} steps [[maxValue, points], ...] ascending maxValue
 */
export function tierMax(value, steps) {
  for (const [max, pts] of steps) if (value <= max) return pts;
  return 0;
}

/** Lines with a digit. */
export const HAS_DIGIT = /\d/;

const REQ_ID = /\b(?:R|FR|NFR|REQ|US|AC|UR|SR)-?\d{1,3}\b:?/g;

/**
 * True when the text contains a number other than a requirement ID (R1, FR-2, NFR3).
 * @param {string} text
 */
export function hasNumber(text) {
  return /\d/.test(text.replace(REQ_ID, ''));
}

/** A link, footnote, or explicit citation on a line. */
export const CITATION = /https?:\/\/|\[\d+\]|\[\^[^\]]+\]|\bsource:|\bsee (?:appendix|link|doc|dashboard)|\bper (?:the )?(?:\w+ )?(?:report|survey|dashboard|study|analysis)\b/i;

/**
 * The sentence of a line that contains the character at `index`.
 * @param {string} text
 * @param {number} index
 */
export function sentenceAt(text, index) {
  const rx = /[.!?]+["')\]]*\s+(?=["'(\[]?[\p{Lu}\p{N}])/gu;
  let start = 0;
  let m;
  while ((m = rx.exec(text))) {
    const end = m.index + m[0].length;
    if (end > index) return text.slice(start, end).trim();
    start = end;
  }
  return text.slice(start).trim();
}

/**
 * Carry a verb suffix (-ing, -ed, -s) from the matched word over to a one-word replacement.
 * @param {string} match
 * @param {string} rep
 */
export function inflect(match, rep) {
  if (!/^[a-z]+$/.test(rep) || /\s/.test(match)) return rep;
  const m = match.toLowerCase();
  const stem = rep.replace(/e$/, '');
  if (m.endsWith('ing')) return `${stem}ing`;
  if (m.endsWith('ed')) return `${stem}ed`;
  if (m.endsWith('es') || (m.endsWith('s') && !m.endsWith('ss'))) return rep.endsWith('e') ? `${rep}s` : `${rep}s`;
  return rep;
}

/**
 * Replace a term in a sentence with a replacement, keeping capitalisation.
 * @param {string} text
 * @param {string} pattern
 * @param {string} replacement
 */
export function rewriteTerm(text, pattern, replacement) {
  const r = rx(pattern, true);
  return text
    .replace(r, (m) => {
      if (!replacement) return '';
      const rep = inflect(m, replacement);
      return m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase() ? rep[0].toUpperCase() + rep.slice(1) : rep;
    })
    .replace(/,\s*,/g, ',')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:])/g, '$1')
    .replace(/^[,;:\s]+/, '')
    .trim();
}

/**
 * Doc-level "missing" finding.
 * @param {string} ruleId
 * @param {string} message
 * @returns {Finding}
 */
export function missing(ruleId, message) {
  return { ruleId, message, line: null, evidence: null };
}

/**
 * Round to one decimal.
 * @param {number} x
 */
export function round1(x) {
  return Math.round(x * 10) / 10;
}
