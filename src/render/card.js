// Shareable 1200x630 SVG cards (roast card and battle card).
// Self-contained: no external fonts, images or scripts. All text is escaped.
import { esc, truncate } from './escape.js';

const W = 1200;
const H = 630;
const FONT = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

/**
 * Colour for a 0-100 score.
 * @param {number} score
 */
export function scoreColor(score) {
  if (score >= 90) return '#22c55e';
  if (score >= 75) return '#84cc16';
  if (score >= 60) return '#eab308';
  if (score >= 40) return '#f97316';
  return '#ef4444';
}

/**
 * Greedy word wrap by approximate character budget.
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

/** Shared background, gradients and frame. */
function frame(accent) {
  return `<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#1c0f0a"/>
    <stop offset="0.6" stop-color="#140c0a"/>
    <stop offset="1" stop-color="#2a0f06"/>
  </linearGradient>
  <linearGradient id="flame" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0" stop-color="#ef4444"/>
    <stop offset="0.5" stop-color="#f97316"/>
    <stop offset="1" stop-color="#facc15"/>
  </linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<rect x="0" y="0" width="${W}" height="8" fill="url(#flame)"/>
<rect x="24" y="32" width="${W - 48}" height="${H - 64}" rx="28" fill="none" stroke="${accent}" stroke-opacity="0.25" stroke-width="2"/>`;
}

/** Small flame glyph drawn with paths (no emoji fonts needed). */
function flame(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M14 0C16 8 26 12 26 24C26 32 20 38 13 38C6 38 0 32 0 25C0 18 5 14 7 9C8 14 10 16 12 16C12 10 11 5 14 0Z" fill="url(#flame)"/></g>`;
}

/**
 * Roast card for a single report.
 * @param {import('../index.js').Report} r
 * @returns {string} SVG markup
 */
export function renderCard(r) {
  const color = scoreColor(r.score);
  const cx = 250;
  const cy = 300;
  const rad = 140;
  const circ = 2 * Math.PI * rad;
  const dash = ((Math.max(0, Math.min(100, r.score)) / 100) * circ).toFixed(1);
  const title = wrap(r.title, 38, 2);
  const headline = wrap(`“${r.roast.headline}”`, 40, 4);
  const spice = r.roast.spice;
  const headY = 92 + title.length * 38 + 30;
  // Fill the space under the headline with more roast lines while they fit above the bars.
  let y = headY + (headline.length - 1) * 40 + 44;
  const extraLines = [];
  for (const line of [...r.roast.lines.filter((l) => l !== r.roast.headline), r.roast.closer]) {
    const wrapped = wrap(line, 62, 2);
    if (y + (wrapped.length - 1) * 26 > 362) break;
    wrapped.forEach((w, i) => extraLines.push(`<text x="${i === 0 ? 540 : 562}" y="${y + i * 26}" font-size="20" fill="#d6c7bd">${i === 0 ? '<tspan fill="#f97316" font-weight="800">›</tspan> ' : ''}${esc(w)}</text>`));
    y += wrapped.length * 26 + 10;
  }
  const extras = extraLines.join('\n');
  const fileLabel = r.file.replace(/\\/g, '/').split('/').slice(-2).join('/');

  const bars = r.dimensions
    .map((d, i) => {
      const col = i < 6 ? 0 : 1;
      const row = i % 6;
      const x = 540 + col * 310;
      const y = 400 + row * 31;
      const bw = 150;
      const fillW = Math.round((d.score / 10) * bw);
      return `<text x="${x}" y="${y + 12}" font-size="15" fill="#d6c7bd">${esc(d.short)}</text>
<rect x="${x + 100}" y="${y}" width="${bw}" height="14" rx="7" fill="#ffffff" fill-opacity="0.08"/>
<rect x="${x + 100}" y="${y}" width="${fillW}" height="14" rx="7" fill="${scoreColor(d.score * 10)}"/>
<text x="${x + 262}" y="${y + 12}" font-size="15" fill="#f5ede6" font-family="${MONO}">${d.score.toFixed(1)}</text>`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`PRD score ${r.score} of 100, grade ${r.grade}. ${r.roast.headline}`)}">
<title>${esc(`prdroast: ${r.title} scored ${r.score}/100 (${r.grade})`)}</title>
${frame(color)}
<g font-family="${FONT}">
${flame(64, 62, 0.8)}
<text x="98" y="88" font-size="22" font-weight="800" letter-spacing="4" fill="#f97316">PRD ROAST</text>
<text x="98" y="112" font-size="15" fill="#a8968b" letter-spacing="1">spice: ${esc(spice)}</text>
<circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="22"/>
<circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="${color}" stroke-width="22" stroke-linecap="round" stroke-dasharray="${dash} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>
<text x="${cx}" y="${cy + 30}" text-anchor="middle" font-size="112" font-weight="900" fill="#fff7ed">${r.score}</text>
<text x="${cx}" y="${cy + 72}" text-anchor="middle" font-size="22" fill="#a8968b">/ 100</text>
<rect x="${cx - 120}" y="482" width="240" height="56" rx="28" fill="${color}"/>
<text x="${cx}" y="519" text-anchor="middle" font-size="26" font-weight="800" fill="#1c0f0a">${esc(r.grade)} · ${esc(r.verdict)}</text>
${title.map((t, i) => `<text x="540" y="${92 + i * 38}" font-size="32" font-weight="800" fill="#fff7ed">${esc(t)}</text>`).join('\n')}
${headline.map((t, i) => `<text x="540" y="${headY + i * 40}" font-size="30" font-style="italic" fill="#fdba74">${esc(t)}</text>`).join('\n')}
${extras}
${bars}
<text x="64" y="588" font-size="15" fill="#7c6a60" font-family="${MONO}">${esc(truncate(fileLabel, 48))}</text>
<text x="${W - 64}" y="588" text-anchor="end" font-size="15" fill="#7c6a60">prdroast · deterministic PRD critic · github.com/yashkkapilesh/prdroast</text>
</g>
</svg>
`;
}

/**
 * Battle card comparing 2-4 contenders.
 * @param {import('../battle.js').Battle} b
 * @returns {string} SVG markup
 */
export function renderBattleCard(b) {
  const shown = b.contenders.slice(0, 4);
  const n = shown.length;
  const labelW = 230;
  const colW = (W - 120 - labelW) / n;
  const x0 = 60 + labelW;
  const winnerColor = '#facc15';

  const heads = shown
    .map((c, j) => {
      const cx = x0 + colW * j + colW / 2;
      const isW = b.winner === j;
      const t = wrap(c.title, Math.max(12, Math.floor(colW / 12)), 2);
      return `${isW ? `<rect x="${(x0 + colW * j + 8).toFixed(1)}" y="64" width="${(colW - 16).toFixed(1)}" height="148" rx="18" fill="${winnerColor}" fill-opacity="0.10" stroke="${winnerColor}" stroke-opacity="0.6"/>` : ''}
<text x="${cx.toFixed(1)}" y="138" text-anchor="middle" font-size="64" font-weight="900" fill="${scoreColor(c.score)}">${c.score}</text>
<text x="${cx.toFixed(1)}" y="164" text-anchor="middle" font-size="18" font-weight="700" fill="#d6c7bd">${esc(c.grade)} · ${c.wins} win${c.wins === 1 ? '' : 's'}${isW ? ' · WINNER' : ''}</text>
${t.map((line, i) => `<text x="${cx.toFixed(1)}" y="${186 + i * 20}" text-anchor="middle" font-size="16" fill="#fff7ed">${esc(line)}</text>`).join('\n')}`;
    })
    .join('\n');

  const rows = b.rows
    .map((row, i) => {
      const y = 240 + i * 28;
      const cells = shown
        .map((c, j) => {
          const cx = x0 + colW * j + colW / 2;
          const s = row.scores[j];
          const win = row.winner === j;
          return `${win ? `<rect x="${(cx - 34).toFixed(1)}" y="${y - 17}" width="68" height="23" rx="11" fill="${winnerColor}" fill-opacity="0.18"/>` : ''}<text x="${cx.toFixed(1)}" y="${y}" text-anchor="middle" font-size="17" font-family="${MONO}" font-weight="${win ? 800 : 400}" fill="${win ? winnerColor : '#d6c7bd'}">${s.toFixed(1)}</text>`;
        })
        .join('');
      return `<text x="64" y="${y}" font-size="17" fill="#d6c7bd">${esc(row.name)}</text>${cells}`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`PRD battle: ${b.summary}`)}">
<title>${esc(`prdroast battle: ${b.summary}`)}</title>
${frame('#f97316')}
<g font-family="${FONT}">
${flame(64, 62, 0.8)}
<text x="98" y="88" font-size="22" font-weight="800" letter-spacing="4" fill="#f97316">PRD BATTLE</text>
<text x="98" y="114" font-size="15" fill="#a8968b">${n} contenders · 12 rounds</text>
${heads}
<line x1="60" y1="218" x2="${W - 60}" y2="218" stroke="#ffffff" stroke-opacity="0.12"/>
${rows}
<text x="64" y="${H - 42}" font-size="16" font-weight="700" fill="#fdba74">${esc(truncate(b.summary, 110))}</text>
<text x="${W - 64}" y="${H - 42}" text-anchor="end" font-size="14" fill="#7c6a60">prdroast battle</text>
</g>
</svg>
`;
}
