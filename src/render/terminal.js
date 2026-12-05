// Pretty terminal output. Pure string building; colour is opt-in via the `color` flag.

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
 * @param {ReturnType<typeof palette>} c
 * @param {number} score 0-100
 */
function tone(c, score) {
  if (score >= 75) return c.green;
  if (score >= 60) return c.yellow;
  if (score >= 40) return c.orange;
  return c.red;
}

/**
 * Unicode bar.
 * @param {number} v 0-10
 * @param {number} width
 */
function bar(v, width = 10) {
  const full = Math.round((Math.max(0, Math.min(10, v)) / 10) * width);
  return '█'.repeat(full) + '░'.repeat(width - full);
}

/**
 * Render a report for the terminal.
 * @param {import('../index.js').Report} r
 * @param {{color?: boolean, maxFixes?: number}} [opts]
 * @returns {string}
 */
export function renderTerminal(r, opts = {}) {
  const c = palette(Boolean(opts.color));
  const t = tone(c, r.score);
  const out = [];
  out.push('');
  out.push(`  ${c.orange(c.bold('prdroast'))} ${c.gray('·')} ${c.bold(clean(r.title))} ${c.gray(`(${clean(r.file)})`)}`);
  out.push('');
  out.push(`  ${t(c.bold(`PRD score: ${r.score}/100`))}  ${t(c.inverse(` ${r.grade} `))}  ${c.bold(r.verdict)}   ${c.gray(`${r.stats.words} words · ${r.stats.readingMinutes} min read · ${r.findings.length} findings`)}`);
  out.push('');

  if (r.mode === 'roast') {
    out.push(`  ${c.orange(c.bold(`ROAST`))} ${c.gray(`(spice: ${r.roast.spice})`)}`);
    out.push(`  ${c.bold(c.italic(`“${clean(r.roast.headline)}”`))}`);
    for (const l of r.roast.lines) if (l !== r.roast.headline) out.push(`   ${c.orange('›')} ${clean(l)}`);
    out.push(`   ${c.orange('›')} ${c.bold(clean(r.roast.closer))}`);
    out.push('');
  }

  out.push(`  ${c.bold('SCORECARD')} ${c.gray('(dimension · score/10 · weight)')}`);
  for (const d of r.dimensions) {
    const dt = tone(c, d.score * 10);
    out.push(`   ${d.name.padEnd(34)} ${dt(bar(d.score))} ${dt(d.score.toFixed(1).padStart(4))}  ${c.gray(`×${d.weight}`)}`);
  }
  out.push('');

  const limit = r.mode === 'fix' ? (opts.maxFixes ?? 12) : (opts.maxFixes ?? 3);
  const fixes = r.fixes.slice(0, limit);
  if (fixes.length) {
    const total = Math.round(r.fixes.reduce((a, f) => a + f.impact, 0));
    out.push(`  ${c.bold(r.mode === 'fix' ? 'FIX LIST' : 'TOP FIXES')} ${c.gray(`(prioritised by points recoverable; up to +${Math.min(total, 100 - r.score)} available)`)}`);
    for (const f of fixes) {
      out.push(`   ${c.bold(`${f.rank}.`)} ${c.bold(f.title)} ${c.green(`+${f.impact}`)} ${c.gray(`[${f.ruleId}]`)}`);
      out.push(`      ${clean(f.why)}`);
      if (r.mode === 'fix') {
        out.push(`      ${c.cyan('Fix:')} ${f.fix}`);
        for (const o of f.occurrences.slice(0, 3)) {
          out.push(`      ${c.gray(`L${o.line}:`)} ${c.dim(`"${clean(o.evidence)}"`)}`);
          if (o.rewrite) out.push(`      ${c.green('  → ')}${clean(o.rewrite)}`);
        }
        if (!f.occurrences.length && f.example) out.push(`      ${c.green('e.g.')} ${f.example.split('\n').join(' / ')}`);
      }
    }
    if (r.fixes.length > fixes.length) out.push(`   ${c.gray(`… ${r.fixes.length - fixes.length} more. ${r.mode === 'fix' ? 'Use --format md or html for the full list.' : 'Run with --mode fix for rewrites.'}`)}`);
    out.push('');
  } else {
    out.push(`  ${c.green('Nothing to fix. Annoying, honestly.')}`);
    out.push('');
  }

  if (r.commentary) {
    out.push(`  ${c.bold('LLM COMMENTARY')} ${c.gray('(optional; does not affect the score)')}`);
    for (const line of clean(r.commentary).split('\n')) out.push(`   ${line}`);
    out.push('');
  }

  out.push(`  ${c.gray('Badge:')} ${r.badge.markdown}`);
  out.push(`  ${c.gray('Share: --card roast.svg · Report: --format html -o report.html · Rubric: prdroast rubric')}`);
  out.push('');
  return out.join('\n');
}

/**
 * Render a battle for the terminal.
 * @param {import('../battle.js').Battle} b
 * @param {{color?: boolean}} [opts]
 */
export function renderBattleTerminal(b, opts = {}) {
  const c = palette(Boolean(opts.color));
  const out = [''];
  out.push(`  ${c.orange(c.bold('prdroast battle'))} ${c.gray(`· ${b.contenders.length} contenders · 12 rounds`)}`);
  out.push('');
  const colW = 14;
  const names = b.contenders.map((x, j) => clean(`${String.fromCharCode(65 + j)}: ${x.title}`));
  names.forEach((nm) => out.push(`   ${c.bold(nm)}`));
  out.push('');
  out.push(`   ${'Dimension'.padEnd(34)}${b.contenders.map((_, j) => String.fromCharCode(65 + j).padStart(colW)).join('')}   Winner`);
  for (const row of b.rows) {
    const cells = row.scores.map((s, j) => {
      const txt = s.toFixed(1).padStart(colW);
      return row.winner === j ? c.green(c.bold(txt)) : txt;
    });
    out.push(`   ${row.name.padEnd(34)}${cells.join('')}   ${row.winner === null ? c.gray('tie') : c.bold(String.fromCharCode(65 + row.winner))}`);
  }
  out.push(`   ${c.bold('OVERALL'.padEnd(34))}${b.contenders.map((x, j) => (b.winner === j ? c.green(c.bold(String(x.score).padStart(colW))) : String(x.score).padStart(colW))).join('')}   ${b.winner === null ? 'tie' : c.bold(String.fromCharCode(65 + b.winner))}`);
  out.push('');
  out.push(`  ${c.orange('›')} ${c.bold(clean(b.summary))}`);
  out.push('');
  return out.join('\n');
}
