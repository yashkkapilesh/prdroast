// Shareable 1200x630 SVG cards: the roast card (a hot-sauce label) and the battle card
// (labels side by side). Self-contained: embedded font, no external resources, no scripts.
// Every user-derived string is escaped and measured/truncated to fit.
import { esc, truncate } from './escape.js';
import {
  INK, INK2, PAPER, SANS, TOOL, REPO, FAMILY,
  spiceColors, burnLevel, ingredients, chiliMeter, chiliMeterWidth,
  textWidth, ellipsize, fitText, fontFaceCss,
} from './theme.js';

const W = 1200;
const H = 630;
const M = 64;
const BAND_INK = '#111111';
const BAND_SOFT = '#B3B3B3';

/**
 * Colour for a 0-100 score (semantic, used for small data marks only).
 * @param {number} score
 */
export function scoreColor(score) {
  if (score >= 75) return '#1F9D55';
  if (score >= 60) return '#B26A00';
  return '#D7261E';
}

/**
 * Greedy word wrap by approximate character budget (kept for API compatibility;
 * the cards themselves use measured wrapping from theme.js).
 * @param {string} text
 * @param {number} maxChars
 * @param {number} maxLines
 * @returns {string[]}
 */
export function wrap(text, maxChars, maxLines) {
  const words = String(text).replace(/\s+/g, ' ').trim().split(' ');
  /** @type {string[]} */
  const lines = [];
  let cur = '';
  for (const w of words) {
    const word = w.length > maxChars ? `${w.slice(0, maxChars - 1)}…` : w;
    if (!cur) cur = word;
    else if ((cur + ' ' + word).length <= maxChars) cur += ' ' + word;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = truncate(`${kept[maxLines - 1]} ${lines[maxLines]}`, maxChars);
    if (!kept[maxLines - 1].endsWith('…')) kept[maxLines - 1] = truncate(kept[maxLines - 1], maxChars - 1) + '…';
    return kept;
  }
  return lines;
}

/**
 * The footer lockup, identical across the family: tool name in 700, family line, repo.
 * @param {number} x
 * @param {number} y baseline
 * @param {string} color
 * @param {string} strong colour for the tool name
 */
function lockup(x, y, color, strong) {
  const gap = 18;
  const a = textWidth(TOOL, 20, 700);
  const b = textWidth(FAMILY, 20, 400);
  return `<text x="${x}" y="${y}" font-size="20" fill="${color}"><tspan font-weight="700" fill="${strong}">${TOOL}</tspan><tspan x="${(x + a + gap).toFixed(1)}">${FAMILY}</tspan><tspan x="${(x + a + b + gap * 2).toFixed(1)}">${REPO}</tspan></text>`;
}

/** Opening tag, title and the embedded font. */
function open(label, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
<title>${esc(title)}</title>
<style>${fontFaceCss()}text{font-family:${SANS.replace(/"/g, "'")}}</style>`;
}

/**
 * The finding shown as a card headline for a report.
 * @param {import('../index.js').Report} r
 */
export function cardHeadline(r) {
  if (r.mode === 'fix') {
    const top = r.fixes[0];
    return top ? `${r.fixes.length} fixes. Start with ${top.title.toLowerCase()} (+${top.impact} points).` : 'Nothing to fix. Ship it.';
  }
  return r.roast.headline;
}

/**
 * Roast card for a single report: a hot-sauce label. The field colour follows the spice,
 * the chili meter shows the burn the document earned (from its score).
 * @param {import('../index.js').Report} r
 * @returns {string} SVG markup
 */
export function renderCard(r) {
  const c = spiceColors(r.roast.spice);
  const burn = burnLevel(r.score);
  const bandTop = 318;

  // Top row: wordmark left, document title right.
  const markW = textWidth(TOOL, 30, 900);
  const titleMax = W - M * 2 - markW - 48;
  const title = ellipsize(r.title, titleMax, 22, 700);

  // Headline: the finding, two lines max, 56 down to 38px.
  const fit = fitText(cardHeadline(r), { maxWidth: W - M * 2, maxSize: 56, minSize: 38, maxLines: 2, weight: 800 });
  const lh = Math.round(fit.size * 1.08);
  const headTop = 134;
  const headLines = fit.lines
    .map((l, i) => `<text x="${M}" y="${headTop + fit.size * 0.78 + i * lh}" font-size="${fit.size}" font-weight="800" letter-spacing="-0.01em" fill="${c.ink}">${esc(l)}</text>`)
    .join('\n');
  const ingr = ellipsize(ingredients(r), W - M * 2, 20, 400);

  // Band: score, chili meter, grade seal.
  const scoreTxt = String(r.score);
  const scoreW = textWidth(scoreTxt, 160, 900);
  const outOfW = textWidth('/100', 40, 700);
  const scoreBase = 494;
  const leftEnd = M + scoreW + outOfW;
  const sealR = 62;
  const sealCx = W - M - sealR;
  const verdictW = textWidth(r.verdict, 22, 700);
  const sealLeft = Math.min(sealCx - sealR, sealCx - verdictW / 2);
  const meterH = 84;
  const meterW = chiliMeterWidth(meterH);
  const midX = Math.round((leftEnd + sealLeft) / 2 - meterW / 2);
  const variety = `${c.name} roast`;

  return `${open(`PRD score ${r.score} of 100, grade ${r.grade}, burn level ${burn} of 5. ${cardHeadline(r)}`, `${TOOL}: ${r.title} scored ${r.score}/100 (${r.grade})`)}
<rect width="${W}" height="${H}" fill="${c.field}"/>
<text x="${M}" y="100" font-size="30" font-weight="900" letter-spacing="-0.02em" fill="${c.ink}">${TOOL}</text>
<text x="${W - M}" y="99" text-anchor="end" font-size="22" font-weight="700" fill="${c.ink}">${esc(title)}</text>
${headLines}
<text x="${M}" y="${bandTop - 26}" font-size="20" fill="${c.soft}">${esc(ingr)}</text>
<rect x="0" y="${bandTop}" width="${W}" height="${H - bandTop}" fill="${BAND_INK}"/>
<text x="${M - 6}" y="${scoreBase}" font-size="160" font-weight="900" letter-spacing="-0.03em" fill="${PAPER}">${scoreTxt}</text>
<text x="${(M - 6 + scoreW - 160 * 0.03 * scoreTxt.length + 8).toFixed(1)}" y="${scoreBase}" font-size="40" font-weight="700" fill="${BAND_SOFT}">/100</text>
<text x="${midX}" y="${bandTop + 62}" font-size="24" font-weight="800" fill="${PAPER}">${esc(variety)}</text>
${chiliMeter(burn, { x: midX, y: bandTop + 82, h: meterH, empty: 'rgba(255,255,255,0.42)' })}
<text x="${midX}" y="${bandTop + 82 + meterH + 36}" font-size="20" fill="${BAND_SOFT}">Burn level ${burn} of 5</text>
<circle cx="${sealCx}" cy="${bandTop + 108}" r="${sealR}" fill="none" stroke="${PAPER}" stroke-width="3"/>
<circle cx="${sealCx}" cy="${bandTop + 108}" r="${sealR - 9}" fill="none" stroke="${PAPER}" stroke-opacity="0.45" stroke-width="1.5"/>
<text x="${sealCx}" y="${bandTop + 108 + 22}" text-anchor="middle" font-size="${r.grade.length > 1 ? 54 : 64}" font-weight="900" fill="${PAPER}">${esc(r.grade)}</text>
<text x="${sealCx}" y="${bandTop + 108 + sealR + 36}" text-anchor="middle" font-size="22" font-weight="700" fill="${PAPER}">${esc(r.verdict)}</text>
${lockup(M, H - M + 2, BAND_SOFT, PAPER)}
</svg>
`;
}

/**
 * Battle card: one label per contender (up to 4), side by side on black, winner tabbed.
 * @param {import('../battle.js').Battle} b
 * @param {{spice?: string}} [opts]
 * @returns {string} SVG markup
 */
export function renderBattleCard(b, opts = {}) {
  const c = spiceColors(opts.spice ?? 'medium');
  const shown = b.contenders.slice(0, 4);
  const n = shown.length;
  const gap = 24;
  const top = 214;
  const bottom = 534;
  const lw = (W - M * 2 - gap * (n - 1)) / n;
  const lhgt = bottom - top;
  const bandH = 104;
  const fit = fitText(b.summary, { maxWidth: W - M * 2, maxSize: 52, minSize: 36, maxLines: 2, weight: 800 });
  const lh = Math.round(fit.size * 1.08);
  const head = fit.lines
    .map((l, i) => `<text x="${M}" y="${72 + fit.size * 0.78 + i * lh}" font-size="${fit.size}" font-weight="800" letter-spacing="-0.01em" fill="${INK}">${esc(l)}</text>`)
    .join('\n');
  const rounds = b.rows.length;

  const labels = shown
    .map((ct, j) => {
      const x = M + j * (lw + gap);
      const pad = n >= 4 ? 18 : 24;
      const inner = lw - pad * 2;
      const letter = String.fromCharCode(65 + j);
      const t = fitText(ct.title, { maxWidth: inner, maxSize: 22, minSize: 18, maxLines: 2, weight: 700 });
      const titleLines = t.lines.map((l, i) => `<text x="${(x + pad).toFixed(1)}" y="${top + 38 + i * Math.round(t.size * 1.2)}" font-size="${t.size}" font-weight="700" fill="${c.ink}">${esc(l)}</text>`).join('');
      const scoreSize = n >= 4 ? 88 : 104;
      const sw = textWidth(String(ct.score), scoreSize, 900);
      const burn = burnLevel(ct.score);
      const meterH = n >= 4 ? 34 : 40;
      const bandY = bottom - bandH;
      const won = b.rows.map((row) => row.winner === j);
      const tickW = Math.min(10, (inner - 96 - 11 * 3) / 12);
      const ticks = won
        .map((w, i) => `<rect x="${(x + pad + i * (tickW + 3)).toFixed(1)}" y="${bandY + bandH - 30}" width="${tickW.toFixed(1)}" height="12" fill="${w ? PAPER : 'none'}" stroke="${PAPER}" stroke-opacity="${w ? 1 : 0.4}" stroke-width="1.2"/>`)
        .join('');
      const winner = b.winner === j;
      return `<rect x="${x.toFixed(1)}" y="${top}" width="${lw.toFixed(1)}" height="${lhgt}" fill="${c.field}"/>
${winner ? `<rect x="${x.toFixed(1)}" y="${top - 34}" width="96" height="34" fill="${INK}"/><text x="${(x + 48).toFixed(1)}" y="${top - 11}" text-anchor="middle" font-size="18" font-weight="800" fill="${PAPER}">Winner</text>` : ''}
<text x="${(x + lw - pad).toFixed(1)}" y="${top + 38}" text-anchor="end" font-size="18" font-weight="700" fill="${c.soft}">${letter}</text>
${titleLines}
<text x="${(x + pad - 4).toFixed(1)}" y="${top + 82 + scoreSize * 0.74}" font-size="${scoreSize}" font-weight="900" letter-spacing="-0.03em" fill="${c.ink}">${ct.score}</text>
<text x="${(x + pad - 4 + sw - scoreSize * 0.03 * String(ct.score).length + 6).toFixed(1)}" y="${top + 82 + scoreSize * 0.74}" font-size="24" font-weight="700" fill="${c.soft}">/100</text>
<rect x="${x.toFixed(1)}" y="${bandY}" width="${lw.toFixed(1)}" height="${bandH}" fill="${INK}"/>
${chiliMeter(burn, { x: x + pad, y: bandY + 14, h: meterH, empty: 'rgba(255,255,255,0.42)' })}
<text x="${(x + lw - pad).toFixed(1)}" y="${bandY + 44}" text-anchor="end" font-size="18" font-weight="700" fill="${PAPER}">${esc(ct.grade)}</text>
${ticks}
<text x="${(x + lw - pad).toFixed(1)}" y="${bandY + bandH - 19}" text-anchor="end" font-size="16" fill="${BAND_SOFT}">won ${ct.wins} of ${rounds}</text>`;
    })
    .join('\n');

  return `${open(`PRD battle: ${b.summary}`, `${TOOL} battle: ${b.summary}`)}
<rect width="${W}" height="${H}" fill="${PAPER}"/>
<text x="${M}" y="66" font-size="20" font-weight="700" fill="${INK2}">${TOOL} battle, ${n} contenders, ${rounds} rounds${b.contenders.length > n ? ` (first ${n} shown)` : ''}</text>
${head}
${labels}
${lockup(M, H - M + 30, INK2, INK)}
</svg>
`;
}
