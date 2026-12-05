// Shared visual language for every rendered surface: colours, fonts, text fitting,
// the chili spice meter and the footer lockup. Browser-safe, pure functions.
import { CHARS, WIDTHS } from './metrics.js';
import { checkOf } from '../score.js';
import { SANS_WOFF2, MONO_WOFF2 } from './fonts.js';

export const TOOL = 'prdroast';
export const REPO = 'github.com/yashkkapilesh/prdroast';
export const FAMILY = 'Part of the PM tools family';

export const INK = '#111111';
export const INK2 = '#555555';
export const RULE = '#E4E4E4';
export const PAPER = '#FFFFFF';
export const NIGHT = '#121212';
/** The chili itself, used for filled peppers on the black band. */
export const CHILI = '#E4262F';
export const STEM = '#3E9B4F';

export const SANS = '"Schibsted Grotesk", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

/**
 * Label colours per spice. Mild orange is too light for small white type (3.2:1), so it uses ink.
 * @type {Record<string, {field: string, ink: string, soft: string, name: string}>}
 */
export const SPICE_COLORS = {
  mild: { field: '#E86A1A', ink: INK, soft: 'rgba(17,17,17,0.72)', name: 'Mild' },
  medium: { field: '#C8102E', ink: PAPER, soft: 'rgba(255,255,255,0.8)', name: 'Medium' },
  hot: { field: '#7A0A12', ink: PAPER, soft: 'rgba(255,255,255,0.78)', name: 'Hot' },
};

/**
 * Colours for a spice level (falls back to medium).
 * @param {string} spice
 */
export function spiceColors(spice) {
  return SPICE_COLORS[spice] ?? SPICE_COLORS.medium;
}

/**
 * Burn level shown on the chili meter: how much heat the document earned, 1 to 5.
 * Follows the verdict bands (Ship it ... Start over).
 * @param {number} score 0-100
 */
export function burnLevel(score) {
  if (score >= 90) return 1;
  if (score >= 75) return 2;
  if (score >= 60) return 3;
  if (score >= 40) return 4;
  return 5;
}

/**
 * The "ingredients" line of the label: the buzzwords the document is made of.
 * @param {import('../score.js').Analysis} r
 * @param {number} [max]
 * @returns {string}
 */
export function ingredients(r, max = 4) {
  const top = /** @type {{term: string, count: number}[]} */ (checkOf(r, 'slop.buzzwords')?.data?.top ?? []);
  if (!top.length) return 'Ingredients: no buzzwords detected.';
  return `Ingredients: ${top
    .slice(0, max)
    .map((t) => `${t.term} ×${t.count}`)
    .join(', ')}.`;
}

/**
 * Points still available, capped by the headroom to 100.
 * @param {{score: number, fixes: {impact: number}[]}} r
 */
export function recoverable(r) {
  const total = Math.round(r.fixes.reduce((a, f) => a + f.impact, 0));
  return Math.min(total, 100 - r.score);
}

const INDEX = new Map([...CHARS].map((ch, i) => [ch, i]));

/**
 * Approximate rendered width of a string in Schibsted Grotesk.
 * Uses the real advance widths for ASCII and common punctuation; other characters count as 0.6em.
 * @param {string} text
 * @param {number} size font size in px
 * @param {number} [weight] 400 | 700 | 800 | 900 (nearest is used)
 */
export function textWidth(text, size, weight = 400) {
  const w = [400, 700, 800, 900].reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a));
  const table = WIDTHS[w];
  let units = 0;
  for (const ch of String(text)) {
    const i = INDEX.get(ch);
    units += i === undefined ? 600 : Number(table.slice(i * 4, i * 4 + 4));
  }
  return (units / 1000) * size;
}

/**
 * Cut text to fit a width, adding an ellipsis when anything was removed.
 * @param {string} text
 * @param {number} maxWidth
 * @param {number} size
 * @param {number} [weight]
 */
export function ellipsize(text, maxWidth, size, weight = 400) {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (textWidth(t, size, weight) <= maxWidth) return t;
  const chars = [...t];
  let lo = 0;
  let hi = chars.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (textWidth(`${chars.slice(0, mid).join('').trimEnd()}…`, size, weight) <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return `${chars.slice(0, lo).join('').trimEnd()}…`;
}

/**
 * Greedy word wrap by measured width. Overlong words are ellipsized; overflow past
 * maxLines is folded into the last line and ellipsized.
 * @param {string} text
 * @param {number} maxWidth
 * @param {number} size
 * @param {number} weight
 * @param {number} maxLines
 * @returns {{lines: string[], overflow: boolean}}
 */
export function wrapMeasured(text, maxWidth, size, weight, maxLines) {
  const words = String(text ?? '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  /** @type {string[]} */
  const lines = [];
  let cur = '';
  for (const raw of words) {
    const word = textWidth(raw, size, weight) > maxWidth ? ellipsize(raw, maxWidth, size, weight) : raw;
    const next = cur ? `${cur} ${word}` : word;
    if (!cur || textWidth(next, size, weight) <= maxWidth) cur = next;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length <= maxLines) return { lines, overflow: false };
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = ellipsize(`${kept[maxLines - 1]} ${lines.slice(maxLines).join(' ')}`, maxWidth, size, weight);
  if (!kept[maxLines - 1].endsWith('…')) kept[maxLines - 1] = ellipsize(`${kept[maxLines - 1]}…`, maxWidth, size, weight);
  return { lines: kept, overflow: true };
}

/**
 * Fit a headline into a box: try sizes from max down to min, keep the first that fits
 * in maxLines without truncation; at min size, truncate with an ellipsis.
 * @param {string} text
 * @param {{maxWidth: number, maxSize: number, minSize: number, weight?: number, maxLines: number, step?: number}} o
 * @returns {{size: number, lines: string[], truncated: boolean}}
 */
export function fitText(text, o) {
  const weight = o.weight ?? 800;
  const step = o.step ?? 2;
  for (let size = o.maxSize; size >= o.minSize; size -= step) {
    const { lines, overflow } = wrapMeasured(text, o.maxWidth, size, weight, o.maxLines);
    if (!overflow) return { size, lines, truncated: false };
  }
  const { lines } = wrapMeasured(text, o.maxWidth, o.minSize, weight, o.maxLines);
  return { size: o.minSize, lines, truncated: true };
}

/** Chili pepper outline in a 48x96 box, stem up, tip curling right. */
export const CHILI_BODY = 'M10 30C3 44 4 64 13 78C18 86 27 93 38 94C31 87 29 79 31 68C33 55 38 42 36 31C30 25 16 24 10 30Z';
export const CHILI_CAP = 'M8 31C11 23 18 20 23 21C28 20 35 23 38 31C32 28 27 28 23 30C19 28 13 28 8 31Z';
export const CHILI_STEM = 'M23 22C23 14 26 8 33 4';

/**
 * Five chili peppers, the first `level` filled. Pure SVG markup (also valid inline in HTML).
 * @param {number} level 0-5
 * @param {{x?: number, y?: number, h?: number, gap?: number, empty?: string, fill?: string, stem?: string}} [o]
 * @returns {string}
 */
export function chiliMeter(level, o = {}) {
  const h = o.h ?? 64;
  const s = h / 96;
  const w = 48 * s;
  const gap = o.gap ?? Math.round(h * 0.18);
  const x0 = o.x ?? 0;
  const y0 = o.y ?? 0;
  const empty = o.empty ?? 'rgba(255,255,255,0.4)';
  const fill = o.fill ?? CHILI;
  const stem = o.stem ?? STEM;
  const out = [];
  for (let i = 0; i < 5; i++) {
    const on = i < level;
    const tx = (x0 + i * (w + gap)).toFixed(1);
    const sw = (2.5 / s).toFixed(2);
    out.push(
      `<g transform="translate(${tx} ${y0}) scale(${s.toFixed(4)})">` +
        (on
          ? `<path d="${CHILI_BODY}" fill="${fill}"/><path d="${CHILI_CAP}" fill="${stem}"/><path d="${CHILI_STEM}" fill="none" stroke="${stem}" stroke-width="5" stroke-linecap="round"/>`
          : `<path d="${CHILI_BODY}" fill="none" stroke="${empty}" stroke-width="${sw}"/><path d="${CHILI_CAP}" fill="none" stroke="${empty}" stroke-width="${sw}" stroke-linejoin="round"/><path d="${CHILI_STEM}" fill="none" stroke="${empty}" stroke-width="${sw}" stroke-linecap="round"/>`) +
        '</g>'
    );
  }
  return out.join('');
}

/** Width of a chili meter for a given height (for layout). */
export function chiliMeterWidth(h = 64, gap = Math.round(h * 0.18)) {
  return 5 * ((48 * h) / 96) + 4 * gap;
}

/**
 * @font-face rules with the bundled fonts as data URIs (for standalone HTML and SVG).
 * @param {{mono?: boolean}} [o]
 */
export function fontFaceCss(o = {}) {
  const sans = `@font-face{font-family:"Schibsted Grotesk";src:url(data:font/woff2;base64,${SANS_WOFF2}) format("woff2");font-weight:400 900;font-style:normal;font-display:block}`;
  if (!o.mono) return sans;
  return `${sans}@font-face{font-family:"JetBrains Mono";src:url(data:font/woff2;base64,${MONO_WOFF2}) format("woff2");font-weight:400 700;font-style:normal;font-display:block}`;
}
