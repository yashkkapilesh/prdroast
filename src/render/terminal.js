// Terminal output. Pure string building; colour is opt-in via the `color` flag.
// Layout: 80 columns, two-space margin, aligned columns, one bold line for the finding.
import { burnLevel, recoverable, spiceColors } from './theme.js';
import { cardHeadline } from './card.js';

const WIDTH = 80;
const M = '  ';
const INNER = WIDTH - M.length * 2; // 76: keep two spaces free at the right edge

/**
 * @param {boolean} on
 */
export function palette(on) {
  const wrap = (open, close) => (/** @type {string} */ s) => (on ? `\u001b[${open}m${s}\u001b[${close}m` : String(s));
  return {
    bold: wrap(1, 22),
    dim: wrap(2, 22),
    italic: wrap(3, 23),
    red: wrap(31, 39),
    green: wrap(32, 39),
    yellow: wrap(33, 39),
    blue: wrap(34, 39),
    magenta: wrap(35, 39),
    cyan: wrap(36, 39),
    gray: wrap(90, 39),
    orange: wrap('38;5;208', 39),
    /** prdroast signature chili red */
    chili: wrap('38;5;160', 39),
    inverse: wrap(7, 27),
  };
}

/**
 * Remove terminal control sequences from user-derived text so a hostile
 * document cannot inject escape codes into the terminal.
 * @param {unknown} s
 */
export function clean(s) {
  // eslint-disable-next-line no-control-regex
  return String(s ?? '').replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g, '');
}

/**
 * Cut to a number of characters with an ellipsis.
 * @param {string} s
 * @param {number} n
 */
function cut(s, n) {
  const chars = [...s];
  return chars.length > n ? `${chars.slice(0, Math.max(0, n - 1)).join('').trimEnd()}…` : s;
}

/** @param {string} s */
const len = (s) => [...s].length;

/**
 * Word-wrap plain text to a width; returns lines (no indentation).
 * @param {string} text
 * @param {number} width
 * @returns {string[]}
 */
export function wrapText(text, width) {
  const words = clean(text).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  /** @type {string[]} */
  const lines = [];
  let cur = '';
  for (const raw of words) {
    const w = len(raw) > width ? cut(raw, width) : raw;
    if (!cur) cur = w;
    else if (len(cur) + 1 + len(w) <= width) cur += ` ${w}`;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

/**
 * Indent wrapped text.
 * @param {string} text
 * @param {number} indent
 * @param {(s: string) => string} [style]
 */
function para(text, indent, style = (s) => s) {
  const pad = ' '.repeat(indent);
  return wrapText(text, WIDTH - 2 - indent).map((l) => pad + style(l));
}

/**
 * Left text and right text on one line, right edge at column 78.
 * @param {string} left plain left part (already indented)
 * @param {string} right plain right part
 * @param {(s: string) => string} [ls]
 * @param {(s: string) => string} [rs]
 */
function spread(left, right, ls = (s) => s, rs = (s) => s) {
  const room = WIDTH - 2 - len(right) - 2;
  const l = cut(left, room);
  return ls(l) + ' '.repeat(Math.max(2, WIDTH - 2 - len(l) - len(right))) + rs(right);
}

/**
 * Horizontal bar, two cells per point (half-point resolution).
 * @param {number} v 0-10
 */
function bar(v) {
  const cells = 20;
  const full = Math.round((Math.max(0, Math.min(10, v)) / 10) * cells);
  return { on: '█'.repeat(full), off: '░'.repeat(cells - full) };
}

/**
 * Render a report for the terminal.
 * @param {import('../index.js').Report} r
 * @param {{color?: boolean, maxFixes?: number}} [opts]
 * @returns {string}
 */
export function renderTerminal(r, opts = {}) {
  const c = palette(Boolean(opts.color));
  const out = [''];
  const burn = burnLevel(r.score);
  const spice = spiceColors(r.roast.spice).name.toLowerCase();

  // Masthead: tool, document, one meta line.
  out.push(`${M}${c.bold(c.chili('prdroast'))}  ${c.bold(cut(clean(r.title), INNER - 10))}`);
  out.push(`${M}          ${c.gray(cut(`${clean(r.file)}, ${r.stats.words} words, ${r.stats.readingMinutes} min read`, INNER - 10))}`);
  out.push('');

  // Verdict line + the finding in bold.
  const meter = `${'■'.repeat(burn)}${'□'.repeat(5 - burn)}`;
  const left = `${M}${r.score}/100  ${r.grade}  ${r.verdict}`;
  const right = `burn ${meter} ${burn} of 5`;
  const gap = ' '.repeat(Math.max(2, WIDTH - 2 - len(left) - len(right)));
  out.push(`${M}${c.bold(c.chili(`${r.score}/100`))}  ${c.bold(r.grade)}  ${r.verdict}${gap}${c.gray('burn ')}${c.chili(meter.slice(0, burn))}${c.gray(meter.slice(burn))}${c.gray(` ${burn} of 5`)}`);
  out.push(...para(cardHeadline(r), 2, c.bold));
  out.push('');

  if (r.mode === 'roast') {
    out.push(`${M}${c.bold('Roast')} ${c.gray(`(${spice})`)}`);
    for (const l of r.roast.lines) if (l !== r.roast.headline) out.push(...para(l, 4));
    out.push(...para(r.roast.closer, 4, c.bold));
    out.push('');
  }

  // Scorecard: aligned columns.
  const NAME = 34;
  out.push(`${M}${c.bold('Dimension'.padEnd(NAME))}${' '.repeat(20)}${c.gray('/10'.padStart(6))}${c.gray('Weight'.padStart(8))}${c.gray('Lost'.padStart(6))}`);
  const totalWeight = r.dimensions.reduce((a, d) => a + d.weight, 0) || 1;
  for (const d of r.dimensions) {
    const b = bar(d.score);
    const lost = ((10 - d.score) * d.weight * 10) / totalWeight;
    out.push(`${M}${cut(d.name, NAME - 1).padEnd(NAME)}${b.on}${c.gray(b.off)}${d.score.toFixed(1).padStart(6)}${String(d.weight).padStart(8)}${(lost > 0.05 ? lost.toFixed(1) : '0').padStart(6)}`);
  }
  out.push('');

  const limit = r.mode === 'fix' ? (opts.maxFixes ?? 12) : (opts.maxFixes ?? 3);
  const fixes = r.fixes.slice(0, limit);
  if (fixes.length) {
    out.push(spread(`${M}${r.mode === 'fix' ? 'Fix list' : 'Top fixes'}`, `up to +${recoverable(r)} points`, c.bold, c.gray));
    for (const f of fixes) {
      out.push(spread(`${M}${String(f.rank).padStart(2)}  ${f.title}`, `+${f.impact}`, (s) => s.slice(0, 6) + c.bold(s.slice(6)), c.bold));
      out.push(...para(f.why, 6));
      if (r.mode === 'fix') {
        out.push(...para(`Fix: ${f.fix}`, 6));
        for (const o of f.occurrences.slice(0, 3)) {
          const ref = `L${o.line}`.padEnd(6);
          const ev = wrapText(`"${o.evidence ?? ''}"`, WIDTH - 2 - 12);
          ev.forEach((l, i) => out.push(`      ${i === 0 ? c.gray(ref) : '      '}${c.dim(l)}`));
          if (o.rewrite) wrapText(o.rewrite, WIDTH - 2 - 14).forEach((l, i) => out.push(`            ${i === 0 ? '→ ' : '  '}${l}`));
        }
        if (!f.occurrences.length && f.example) out.push(...para(`e.g. ${f.example.split('\n').join(' / ')}`, 6, c.dim));
      }
      out.push(`      ${c.gray(f.ruleId)}`);
    }
    if (r.fixes.length > fixes.length) {
      out.push('');
      out.push(`${M}${c.gray(`${r.fixes.length - fixes.length} more. ${r.mode === 'fix' ? 'Use --format md or html for the full list.' : 'Run with --mode fix for rewrites.'}`)}`);
    }
    out.push('');
  } else {
    out.push(`${M}Nothing to fix. Annoying, honestly.`);
    out.push('');
  }

  if (r.commentary) {
    out.push(`${M}${c.bold('LLM commentary')} ${c.gray('(optional; does not affect the score)')}`);
    for (const line of clean(r.commentary).split('\n')) out.push(...para(line, 4));
    out.push('');
  }

  out.push(`${M}${c.gray('Share it   --card roast.svg   --format html -o report.html   --badge')}`);
  out.push('');
  return out.map((l) => l.replace(/\s+$/, '')).join('\n');
}

/**
 * Render a battle for the terminal.
 * @param {import('../battle.js').Battle} b
 * @param {{color?: boolean}} [opts]
 */
export function renderBattleTerminal(b, opts = {}) {
  const c = palette(Boolean(opts.color));
  const n = b.contenders.length;
  const letters = b.contenders.map((_, j) => String.fromCharCode(65 + j));
  const out = [''];
  out.push(`${M}${c.bold(c.chili('prdroast battle'))}  ${c.gray(`${n} contenders, ${b.rows.length} rounds`)}`);
  out.push('');
  out.push(...para(b.summary, 2, c.bold));
  out.push('');

  // Contenders: letter, title, file, score, grade.
  for (const [j, ct] of b.contenders.entries()) {
    const right = `${String(ct.score).padStart(3)}  ${ct.grade.padEnd(2)}`;
    const titleW = 30;
    const left = `${M}${letters[j]}  ${cut(clean(ct.title), titleW - 1).padEnd(titleW)}${cut(clean(ct.file), WIDTH - 2 - 5 - titleW - len(right) - 2)}`;
    out.push(spread(left, right, (s) => s, (s) => (b.winner === j ? c.bold(c.chili(s)) : s)));
  }
  out.push('');

  const NAME = 34;
  const col = Math.max(5, Math.min(8, Math.floor((WIDTH - 2 - 2 - NAME - 8) / Math.max(1, n))));
  out.push(`${M}${c.bold('Dimension'.padEnd(NAME))}${letters.map((l) => c.gray(l.padStart(col))).join('')}${c.gray('  Winner')}`);
  for (const row of b.rows) {
    const cells = row.scores.map((s, j) => {
      const txt = s.toFixed(1).padStart(col);
      return row.winner === j ? c.bold(txt) : c.gray(txt);
    });
    out.push(`${M}${cut(row.name, NAME - 1).padEnd(NAME)}${cells.join('')}  ${row.winner === null ? c.gray('tie') : c.bold(letters[row.winner])}`);
  }
  out.push(
    `${M}${c.bold('Overall'.padEnd(NAME))}${b.contenders.map((x, j) => (b.winner === j ? c.bold(c.chili(String(x.score).padStart(col))) : String(x.score).padStart(col))).join('')}  ${b.winner === null ? 'tie' : c.bold(letters[b.winner])}`
  );
  out.push('');
  return out.map((l) => l.replace(/\s+$/, '')).join('\n');
}
