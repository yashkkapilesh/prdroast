import { enhanceHtml } from './presentation.js';
// Self-contained HTML report. No scripts, no external resources, strict CSP, embedded fonts.
// All user-derived text is escaped.
import { esc, truncate } from './escape.js';
import { renderCard, renderBattleCard, cardHeadline } from './card.js';
import {
  TOOL, REPO, FAMILY, spiceColors, burnLevel, ingredients, recoverable, chiliMeter, chiliMeterWidth, fontFaceCss, SANS, MONO,
} from './theme.js';

const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:";

const STYLE = `
:root{--bg:#fff;--ink:#111;--ink2:#555;--rule:#e4e4e4;--track:#ececec;--err:#c4211a;--warn:#8f5600;--ok:#1a7f47;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#121212;--ink:#f2f2f2;--ink2:#a8a8a8;--rule:#2e2e2e;--track:#2a2a2a;--err:#ff7b70;--warn:#f0b54a;--ok:#4cc38a;color-scheme:dark}}
:root[data-theme=dark]{--bg:#121212;--ink:#f2f2f2;--ink2:#a8a8a8;--rule:#2e2e2e;--track:#2a2a2a;--err:#ff7b70;--warn:#f0b54a;--ok:#4cc38a;color-scheme:dark}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 ${SANS};font-kerning:normal}
.wrap{width:min(1120px,calc(100% - 2 * max(5vw,16px)));margin-inline:auto}
.wrap>*,.grid>*{min-width:0}
code,.mono{font-family:${MONO};font-size:13px}
.band{background:var(--field);color:var(--on)}
.band .wrap{padding:28px 0 32px}
.top{display:flex;justify-content:space-between;align-items:baseline;gap:8px 24px;flex-wrap:wrap}
.mark{font-weight:900;font-size:24px;letter-spacing:-.02em}
.file{font-family:${MONO};font-size:13px;color:var(--on-soft);overflow-wrap:anywhere}
h1{font-size:clamp(32px,4.6vw,52px);font-weight:800;line-height:1.05;letter-spacing:-.02em;margin:28px 0 12px;max-width:21em;overflow-wrap:break-word}
.meta{font-size:13px;color:var(--on-soft)}
.lede{margin:0;max-width:70ch;color:var(--on-soft)}
.figures{display:flex;flex-wrap:wrap;align-items:flex-end;gap:24px 0;margin:24px 0 0;padding:0}
.fig{margin:0;padding:0 32px;border-left:1px solid var(--on-rule)}
.fig:first-child{padding-left:0;border-left:0}
.fig dd{margin:0;font-size:48px;font-weight:800;line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.fig.hero dd{font-size:clamp(72px,8vw,96px);font-weight:900;letter-spacing:-.04em}
.fig.hero dd small{font-size:24px;font-weight:700;letter-spacing:0;color:var(--on-soft);margin-left:4px}
.fig dt{font-size:13px;margin-top:8px;order:0;color:var(--on-soft)}
.fig{display:flex;flex-direction:column-reverse}
.strip{background:#111;color:#fff}
.strip .wrap{display:flex;align-items:center;flex-wrap:wrap;gap:12px 32px;padding:16px 0}
.strip svg{display:block;height:48px;width:auto;flex:none}
.variety{font-weight:800;font-size:24px;line-height:1.1}
.variety span{display:block;font-weight:400;font-size:13px;color:#b3b3b3;margin-top:4px}
.strip .ingr{color:#b3b3b3;font-size:16px;flex:1 1 280px}
main{padding:40px 0 16px}
h2{font-size:24px;font-weight:700;line-height:1.2;letter-spacing:-.01em;margin:0 0 16px}
section{margin:0 0 56px}
.grid{display:grid;grid-template-columns:minmax(0,11fr) minmax(0,9fr);gap:48px;align-items:start}
.facts{border:2px solid var(--ink);padding:12px 20px 16px}
.facts .fh{font-size:48px;font-weight:900;line-height:1;letter-spacing:-.03em;margin:0 0 8px}
.facts .serv{display:flex;justify-content:space-between;gap:16px;border-bottom:12px solid var(--ink);padding-bottom:8px}
.facts .amt{display:flex;justify-content:space-between;align-items:baseline;border-bottom:6px solid var(--ink);padding:8px 0}
.facts .amt b{font-size:24px;font-weight:800}
.facts table{width:100%;border-collapse:collapse}
.facts th{font-size:13px;font-weight:700;text-align:right;padding:6px 0;border-bottom:1px solid var(--ink)}
.facts th:first-child{text-align:left}
.facts td{padding:7px 0;border-bottom:1px solid var(--ink);vertical-align:middle}
.facts tr:last-child td{border-bottom:0}
.facts td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;padding-left:12px}
.facts td.d{font-weight:700;padding-right:12px}
.facts td.b{width:28%}
.meter{display:block;height:8px;background:var(--track)}
.meter i{display:block;height:8px;background:var(--ink)}
.note{font-size:13px;color:var(--ink2);margin:8px 0 0}
.notes ol,.notes ul{margin:0;padding:0;list-style:none}
.notes li{padding:12px 0;border-top:1px solid var(--rule)}
.notes li:first-child{border-top:0;padding-top:0}
.notes .closer{font-weight:700;border-top:1px solid var(--ink)}
.notes .gain{float:right;font-weight:700;font-variant-numeric:tabular-nums;margin-left:12px}
.intro{color:var(--ink2);margin:-8px 0 16px;max-width:70ch}
ol.fixes{list-style:none;margin:0;padding:0;counter-reset:fix}
ol.fixes>li{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:4px 16px;padding:16px 0;border-top:1px solid var(--rule)}
ol.fixes>li:last-child{border-bottom:1px solid var(--rule)}
.rank{font-weight:800;font-variant-numeric:tabular-nums;color:var(--ink2)}
.ft{font-weight:700}
.pts{font-weight:700;font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}
.fb{grid-column:2 / 4;max-width:70ch}
.fb p{margin:0 0 4px}
.rid{font-family:${MONO};font-size:13px;color:var(--ink2)}
.occ{list-style:none;margin:8px 0 0;padding:0}
.occ li{display:grid;grid-template-columns:48px minmax(0,1fr);gap:0 8px;padding:4px 0}
.ln{font-family:${MONO};font-size:13px;color:var(--ink2);white-space:nowrap;padding-top:2px}
.ev{overflow-wrap:anywhere}
.rw{display:block;color:var(--ok);overflow-wrap:anywhere}
.scroll{overflow-x:auto}
table.data{width:100%;border-collapse:collapse}
table.data th{font-size:13px;font-weight:700;text-align:left;color:var(--ink2);padding:8px 12px 8px 0;border-bottom:1px solid var(--ink)}
table.data td{padding:10px 12px 10px 0;border-bottom:1px solid var(--rule);vertical-align:top}
table.data .num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.sev{white-space:nowrap}
.sev::before{content:"";display:inline-block;width:8px;height:8px;margin-right:6px;vertical-align:1px;background:var(--ink2)}
.sev-error::before{background:var(--err)}.sev-warning::before{background:var(--warn)}
details{border-top:1px solid var(--rule)}
details:last-of-type{border-bottom:1px solid var(--rule)}
summary{cursor:pointer;padding:12px 0;font-weight:700;display:flex;justify-content:space-between;gap:16px;list-style:none}
summary::-webkit-details-marker{display:none}
summary::after{content:"+";font-weight:400;color:var(--ink2)}
details[open] summary::after{content:"\\2212"}
summary span{font-weight:400;color:var(--ink2);font-variant-numeric:tabular-nums;margin-left:auto}
details .scroll{padding:0 0 16px}
.card{border:1px solid var(--rule)}.card svg{display:block;width:100%;height:auto}
.badge{display:block;padding:12px 16px;border:1px solid var(--rule);overflow-x:auto;white-space:pre}
.labels{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:24px}
.label{background:var(--field);color:var(--on);display:flex;flex-direction:column;position:relative}
.label .in{padding:20px 20px 16px;flex:1}
.label h3{font-size:16px;font-weight:700;margin:0 0 8px;line-height:1.3;min-height:2.6em}
.label .sc{font-size:72px;font-weight:900;line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.label .sc small{font-size:24px;letter-spacing:0;font-weight:700;color:var(--on-soft);margin-left:4px}
.label .gv{margin:8px 0 0;color:var(--on-soft)}
.label .bandl{background:#111;color:#fff;padding:12px 20px 14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.label .bandl svg{height:32px;width:auto;display:block}
.label .bandl span{font-size:13px;color:#b3b3b3}
.label .win{position:absolute;top:-28px;left:0;background:var(--ink);color:var(--bg);font-size:13px;font-weight:800;padding:4px 12px;line-height:20px}
td.w{font-weight:800}
td.w::after{content:"";display:inline-block;width:6px;height:6px;background:currentColor;margin-left:6px;vertical-align:2px}
footer{border-top:1px solid var(--rule);margin-top:24px}
.lockup{display:flex;flex-wrap:wrap;gap:4px 16px;padding:20px 0 8px;font-size:13px;color:var(--ink2)}
.lockup b{color:var(--ink);font-weight:700}
.priv{font-size:13px;color:var(--ink2);margin:0;padding:0 0 32px}
@media (max-width:860px){.grid{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){
.band .wrap{padding:24px 0 32px}h1{margin-top:28px}
.fig,.fig:first-child{padding:0 28px 0 0;border:0}.fig dd{font-size:32px}.fig.hero{flex-basis:100%}.facts td.b{width:20%}
.facts{padding:12px 14px 14px}.facts .fh{font-size:44px}
ol.fixes>li{grid-template-columns:28px minmax(0,1fr) auto}
table.stack thead{display:none}
table.stack tr{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;padding:12px 0;border-bottom:1px solid var(--rule)}
table.stack td{border:0;padding:0}
table.stack td.wide{grid-column:1 / -1}
}
@media print{.band,.strip,.label{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
`;

/**
 * CSS custom properties for the label colours of a spice.
 * @param {string} spice
 */
function fieldVars(spice) {
  const c = spiceColors(spice);
  const dark = c.ink !== '#FFFFFF';
  return `--field:${c.field};--on:${c.ink};--on-soft:${c.soft};--on-rule:${dark ? 'rgba(17,17,17,.3)' : 'rgba(255,255,255,.35)'}`;
}

/**
 * The chili meter as a standalone inline SVG.
 * @param {number} level
 * @param {number} h
 */
function meterSvg(level, h) {
  const w = chiliMeterWidth(h);
  return `<svg viewBox="0 0 ${w.toFixed(1)} ${h}" width="${w.toFixed(0)}" height="${h}" role="img" aria-label="Burn level ${level} of 5">${chiliMeter(level, { h, empty: 'rgba(255,255,255,0.45)' })}</svg>`;
}

/** Footer lockup + privacy note, identical across the family. */
function footer() {
  return `<footer class="wrap"><div class="lockup"><b>${TOOL}</b><span>${FAMILY}</span><span>${REPO}</span></div>
<p class="priv">Generated locally by a deterministic critic: the same document always gets the same score. Nothing in this report was sent anywhere.</p></footer>`;
}

/**
 * Wrap content in a full HTML document.
 * @param {string} title
 * @param {string} body
 * @param {string} spice
 */
function page(title, body, spice) {
  return `<!DOCTYPE html>
<html lang="en" style="${fieldVars(spice)}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta name="color-scheme" content="light dark">
<title>${esc(title)}</title>
<style>${fontFaceCss({ mono: true })}${STYLE}</style>
</head>
<body>
${body}
${footer()}
</body>
</html>
`;
}

/**
 * Inline a card SVG without its own font-face block (the page already embeds the font).
 * @param {string} svg
 */
function inlineCard(svg) {
  return svg.replace(/<style>[\s\S]*?<\/style>/, '');
}

/**
 * Weighted points a dimension lost (out of 100).
 * @param {{score: number, weight: number}} d
 * @param {number} totalWeight
 */
function pointsLost(d, totalWeight) {
  return ((10 - d.score) * d.weight * 10) / (totalWeight || 1);
}

/**
 * Render a full HTML report.
 * @param {import('../index.js').Report} r
 * @returns {string}
 */
function raw_renderHtml(r) {
  const c = spiceColors(r.roast.spice);
  const burn = burnLevel(r.score);
  const totalWeight = r.dimensions.reduce((a, d) => a + d.weight, 0);
  const rec = recoverable(r);

  const band = `<header class="band"><div class="wrap">
<div class="top"><span class="mark">${TOOL}</span><span class="file">${esc(r.file)}</span></div>
<h1>${esc(cardHeadline(r))}</h1>
<p class="lede">${esc(r.title)} scored ${r.score} out of 100. Verdict: ${esc(r.verdict.toLowerCase())}.</p>
<dl class="figures">
<div class="fig hero"><dt>PRD score</dt><dd>${r.score}<small>/100</small></dd></div>
<div class="fig"><dt>Grade</dt><dd>${esc(r.grade)}</dd></div>
<div class="fig"><dt>Findings</dt><dd>${r.findings.length}</dd></div>
<div class="fig"><dt>Words</dt><dd>${r.stats.words}</dd></div>
<div class="fig"><dt>Points to recover</dt><dd>+${rec}</dd></div>
</dl></div></header>
<div class="strip"><div class="wrap">${meterSvg(burn, 48)}<div class="variety">${esc(c.name)} roast<span>Burn level ${burn} of 5</span></div><div class="ingr">${esc(ingredients(r, 6))}</div></div></div>`;

  const factsRows = r.dimensions
    .map((d) => `<tr><td class="d">${esc(d.name)}</td><td class="b"><span class="meter"><i style="width:${(d.score * 10).toFixed(0)}%"></i></span></td><td class="n">${d.score.toFixed(1)}</td><td class="n">${pointsLost(d, totalWeight) > 0.05 ? `−${pointsLost(d, totalWeight).toFixed(1)}` : '0'}</td></tr>`)
    .join('\n');
  const facts = `<div class="facts" aria-label="Score by dimension">
<p class="fh">Roast facts</p>
<div class="serv"><span>Serving size 1 PRD (${r.stats.words} words)</span><span>${r.stats.readingMinutes} min read</span></div>
<div class="amt"><b>Score</b><b>${r.score}/100</b></div>
<table><thead><tr><th>Dimension</th><th></th><th>Of 10</th><th>Lost</th></tr></thead><tbody>
${factsRows}
</tbody></table></div>
<p class="note">Each dimension is the sum of explicit checks. Points lost are weighted out of 100.</p>`;

  const notes =
    r.mode === 'roast'
      ? `<div class="notes"><h2>Tasting notes</h2><ul>${r.roast.lines.filter((l) => l !== r.roast.headline).map((l) => `<li>${esc(l)}</li>`).join('')}<li class="closer">${esc(r.roast.closer)}</li></ul>
<p class="note">${esc(c.name)} spice. The roast is about the document, never the author.</p>
${r.fixes.length ? `<h2 style="margin-top:40px">What to fix first</h2><ol>${r.fixes.slice(0, 3).map((f) => `<li><span class="gain">+${f.impact}</span>${esc(f.title)}</li>`).join('')}</ol>` : ''}</div>`
      : `<div class="notes"><h2>What to fix first</h2><ol>${r.fixes.slice(0, 5).map((f) => `<li><span class="gain">+${f.impact}</span>${esc(f.title)}</li>`).join('')}</ol>
<p class="note">Constructive mode. Points are recoverable from the overall score.</p></div>`;

  const fixes = r.fixes
    .map(
      (f) => `<li><span class="rank">${f.rank}</span><span class="ft">${esc(f.title)}</span><span class="pts">+${f.impact}</span>
<div class="fb"><p>${esc(f.why)}</p><p><b>Fix:</b> ${esc(f.fix)}</p><span class="rid">${esc(f.ruleId)}</span>
${f.occurrences.length ? `<ul class="occ">${f.occurrences.map((o) => `<li><span class="ln">L${o.line}</span><span class="ev">“${esc(o.evidence)}”${o.rewrite ? `<span class="rw">→ ${esc(o.rewrite)}</span>` : ''}</span></li>`).join('')}</ul>` : f.example ? `<p class="note">Example: <code>${esc(f.example)}</code></p>` : ''}</div></li>`
    )
    .join('\n');

  const findings = r.findings
    .map(
      (f) => `<tr><td class="ln">${f.line === null ? 'doc' : `L${f.line}`}</td><td class="sev sev-${esc(f.severity)}">${esc(f.severity)}</td><td class="wide">${esc(f.message)}<br><span class="rid">${esc(f.ruleId)}</span></td><td class="wide">${f.evidence ? `<span class="ev">${esc(f.evidence)}</span>` : ''}${f.rewrite ? `<span class="rw">→ ${esc(f.rewrite)}</span>` : ''}</td></tr>`
    )
    .join('\n');

  const breakdown = r.dimensions
    .map(
      (d) => `<details><summary>${esc(d.name)}<span>${d.score.toFixed(1)} of 10</span></summary>
<div class="scroll"><table class="data"><thead><tr><th>Check</th><th class="num">Points</th><th>Measured</th></tr></thead><tbody>
${d.checks.map((ck) => `<tr><td>${esc(ck.label)}<br><span class="rid">${esc(ck.id)}</span></td><td class="num">${ck.earned}/${ck.points}${ck.ignored ? ' (ignored)' : ''}</td><td>${esc(ck.detail ?? '')}</td></tr>`).join('\n')}
</tbody></table></div></details>`
    )
    .join('\n');

  const body = `${band}
<main class="wrap">
<section class="grid">${`<div>${facts}</div>`}${notes}</section>
<section><h2>${r.mode === 'fix' ? 'Fix list, with rewrites' : 'Fix list'}</h2>
<p class="intro">Ordered by the points each fix can recover. Up to +${rec} points are available.</p>
${r.fixes.length ? `<ol class="fixes">${fixes}</ol>` : '<p>Nothing to fix.</p>'}</section>
<section><h2>All findings</h2>
<p class="intro">${r.findings.length} findings, each with its line and the rule that raised it.</p>
<div class="scroll"><table class="data stack"><thead><tr><th>Line</th><th>Severity</th><th>Finding</th><th>Evidence and rewrite</th></tr></thead><tbody>
${findings}
</tbody></table></div></section>
<section><h2>Check by check</h2>
${breakdown}</section>
${r.commentary ? `<section><h2>LLM commentary</h2><p class="intro">Optional. Written by a language model; it does not change the score.</p><p style="max-width:70ch">${esc(r.commentary).replace(/\n/g, '<br>')}</p></section>` : ''}
<section><h2>Share card</h2><div class="card">${inlineCard(renderCard(r))}</div></section>
<section><h2>README badge</h2><code class="badge">${esc(r.badge.markdown)}</code></section>
</main>`;
  return page(`${TOOL}: ${r.title} (${r.score}/100)`, body, r.roast.spice);
}

/**
 * Render a battle as HTML.
 * @param {import('../battle.js').Battle} b
 * @param {{spice?: string}} [opts]
 * @returns {string}
 */
function raw_renderBattleHtml(b, opts = {}) {
  const spice = opts.spice ?? 'medium';
  const letters = b.contenders.map((ct) => esc(truncate(ct.title, 18)));
  const sorted = [...b.contenders].sort((x, y) => y.score - x.score);
  const margin = sorted.length > 1 ? sorted[0].score - sorted[1].score : 0;
  const w = b.winner === null ? null : b.contenders[b.winner];

  const band = `<header class="band"><div class="wrap">
<div class="top"><span class="mark">${TOOL} battle</span><span class="meta">${b.contenders.length} contenders, ${b.rows.length} rounds</span></div>
<h1>${esc(b.summary)}</h1>
<p class="lede">Each round is one rubric dimension. The higher score takes the round; equal scores are a tie.</p>
<dl class="figures">
<div class="fig hero"><dt>${w ? 'Winning score' : 'Top score'}</dt><dd>${w ? w.score : sorted[0].score}<small>/100</small></dd></div>
<div class="fig"><dt>Rounds won</dt><dd>${w ? `${w.wins} of ${b.rows.length}` : 'Tie'}</dd></div>
<div class="fig"><dt>Margin over second</dt><dd>+${margin}</dd></div>
<div class="fig"><dt>Contenders</dt><dd>${b.contenders.length}</dd></div>
</dl></div></header>`;

  const labels = `<div class="labels">${b.contenders
    .map(
      (ct, j) => `<div class="label">${b.winner === j ? '<span class="win">Winner</span>' : ''}<div class="in"><h3>${esc(ct.title)}</h3>
<div class="sc">${ct.score}<small>/100</small></div><p class="gv">${esc(ct.grade)}, ${esc(ct.verdict.toLowerCase())}</p></div>
<div class="bandl">${meterSvg(burnLevel(ct.score), 32)}<span>Won ${ct.wins} of ${b.rows.length}</span></div></div>`
    )
    .join('')}</div>`;

  const rows = b.rows
    .map((row) => `<tr><td>${esc(row.name)}</td>${row.scores.map((s, j) => `<td class="num${row.winner === j ? ' w' : ''}">${s.toFixed(1)}</td>`).join('')}<td>${row.winner === null ? 'Tie' : letters[row.winner]}</td></tr>`)
    .join('\n');

  const body = `${band}
<main class="wrap">
<section style="padding-top:28px">${labels}</section>
<section><h2>Round by round</h2>
<div class="scroll"><table class="data"><thead><tr><th>Dimension</th>${letters.map((l) => `<th class="num">${l}</th>`).join('')}<th>Winner</th></tr></thead><tbody>
${rows}
<tr><td><b>Overall</b></td>${b.contenders.map((ct, j) => `<td class="num${b.winner === j ? ' w' : ''}">${ct.score}</td>`).join('')}<td><b>${b.winner === null ? 'Tie' : letters[b.winner]}</b></td></tr>
</tbody></table></div></section>
<section><h2>Contenders</h2>
<div class="scroll"><table class="data"><thead><tr><th>Document</th><th>File</th><th class="num">Score</th><th>Grade</th></tr></thead><tbody>
${b.contenders.map((ct, j) => `<tr><td>${esc(ct.title)}</td><td class="mono" style="overflow-wrap:anywhere">${esc(ct.file)}</td><td class="num">${ct.score}</td><td>${esc(ct.grade)}</td></tr>`).join('\n')}
</tbody></table></div></section>
<section><h2>Battle card</h2><div class="card">${inlineCard(renderBattleCard(b, { spice }))}</div></section>
</main>`;
  return page(`${TOOL} battle: ${b.summary}`, body, spice);
}

export function renderHtml(...args) { return enhanceHtml(raw_renderHtml(...args)); }

export function renderBattleHtml(...args) { return enhanceHtml(raw_renderBattleHtml(...args)); }
