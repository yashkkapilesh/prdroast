// prdroast web app. Imports the exact same engine modules as the CLI.
// Security: no network calls, no HTML-string injection; every piece of user text goes through textContent.
import { review, battle } from '../src/index.js';
import { renderCard, renderBattleCard, renderHtml, renderBattleHtml, scoreColor } from '../src/render/index.js';
import { EXAMPLES } from './examples.js';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));

/**
 * Create an element with text children only.
 * @param {string} tag
 * @param {Record<string, string>} [attrs]
 * @param {...(Node|string|null|undefined|false)} children
 */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else node.setAttribute(k, v);
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    node.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
}

/** @param {number} v 0-10 */
function bar(v) {
  const i = document.createElement('i');
  i.style.width = `${Math.round(v * 10)}%`;
  i.style.background = scoreColor(v * 10);
  return el('div', { class: 'bar' }, i);
}

/** @type {string[]} */
let blobUrls = [];
function freeBlobs() {
  for (const u of blobUrls) URL.revokeObjectURL(u);
  blobUrls = [];
}

/**
 * @param {string} content
 * @param {string} type
 */
function blobUrl(content, type) {
  const u = URL.createObjectURL(new Blob([content], { type }));
  blobUrls.push(u);
  return u;
}

/**
 * Trigger a download of a Blob.
 * @param {Blob} blob
 * @param {string} name
 */
function download(blob, name) {
  const u = URL.createObjectURL(blob);
  const a = el('a', { href: u, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}

/**
 * Rasterise an SVG string to PNG via canvas (no network).
 * @param {string} svg
 * @param {string} name
 */
function downloadPng(svg, name) {
  const img = new Image();
  const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200 * 2;
    canvas.height = 630 * 2;
    const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    ctx.scale(2, 2);
    ctx.drawImage(img, 0, 0, 1200, 630);
    URL.revokeObjectURL(u);
    canvas.toBlob((b) => b && download(b, name), 'image/png');
  };
  img.onerror = () => URL.revokeObjectURL(u);
  img.src = u;
}

/** @param {string} msg */
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  setTimeout(() => {
    if (t.textContent === msg) t.textContent = '';
  }, 2500);
}

/** @param {string} s */
function slug(s) {
  return (s || 'prd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'prd';
}

/** @type {import('../src/index.js').Report|null} */
let current = null;
/** @type {{svg: string, html: string}|null} */
let currentBattle = null;

function options() {
  return {
    mode: /** @type {'roast'|'fix'} */ (/** @type {HTMLSelectElement} */ ($('mode')).value),
    spice: /** @type {'mild'|'medium'|'hot'} */ (/** @type {HTMLSelectElement} */ ($('spice')).value),
  };
}

/** Render a single-document report. */
function renderSingle() {
  const text = /** @type {HTMLTextAreaElement} */ ($('text')).value;
  $('battle').hidden = true;
  if (!text.trim()) {
    $('result').hidden = true;
    $('empty').hidden = false;
    current = null;
    return;
  }
  const { mode, spice } = options();
  const r = review(text, { name: currentName, mode, spice });
  current = r;
  freeBlobs();
  $('empty').hidden = true;
  $('result').hidden = false;

  /** @type {HTMLImageElement} */ ($('card')).src = blobUrl(renderCard(r), 'image/svg+xml');
  /** @type {HTMLImageElement} */ ($('card')).alt = `Roast card: ${r.score}/100, ${r.grade}. ${r.roast.headline}`;

  $('roastTitle').textContent = mode === 'roast' ? `Roast (spice: ${r.roast.spice})` : 'Verdict';
  $('headline').textContent = mode === 'roast' ? `“${r.roast.headline}”` : `${r.score}/100 · ${r.grade} · ${r.verdict}`;
  const lines = $('roastLines');
  lines.replaceChildren();
  if (mode === 'roast') {
    for (const l of r.roast.lines) if (l !== r.roast.headline) lines.append(el('li', {}, l));
    lines.append(el('li', { class: 'closer' }, r.roast.closer));
  } else {
    lines.append(el('li', {}, `${r.fixes.length} fixes, ${r.findings.length} findings. Fixes are ordered by the points they can recover.`));
  }

  const dims = $('dims');
  dims.replaceChildren(
    ...r.dimensions.map((d) => el('tr', {}, el('td', {}, d.name), el('td', {}, bar(d.score)), el('td', { class: 'num' }, d.score.toFixed(1)), el('td', { class: 'num muted' }, `×${d.weight}`))),
    el('tr', {}, el('td', {}, el('strong', {}, 'Overall')), el('td', {}), el('td', { class: 'num' }, el('strong', {}, `${r.score}/100`)), el('td', { class: 'num muted' }, r.grade))
  );

  $('fixTitle').textContent = mode === 'fix' ? 'Fix list (prioritised, with rewrites)' : 'Top fixes';
  const fixes = $('fixes');
  const shown = mode === 'fix' ? r.fixes : r.fixes.slice(0, 5);
  fixes.replaceChildren(
    ...shown.map((f) => {
      const occ = mode === 'fix' ? f.occurrences.slice(0, 4) : f.occurrences.slice(0, 1);
      return el(
        'li',
        {},
        el('strong', {}, f.title), ' ', el('span', { class: 'gain' }, `+${f.impact}`), ' ', el('span', { class: 'rule' }, f.ruleId),
        el('div', {}, f.why),
        el('div', { class: 'muted' }, `Fix: ${f.fix}`),
        occ.length
          ? el('ul', {}, ...occ.map((o) => el('li', {}, el('span', { class: 'ln' }, `L${o.line}`), ' ', el('span', { class: 'ev' }, `“${o.evidence ?? ''}”`), o.rewrite ? el('div', { class: 'rw' }, `→ ${o.rewrite}`) : null)))
          : mode === 'fix' && f.example
            ? el('div', { class: 'rw' }, `e.g. ${f.example.replace(/\n/g, ' / ')}`)
            : null
      );
    })
  );
  if (!shown.length) fixes.replaceChildren(el('li', {}, 'Nothing to fix. Annoying, honestly.'));

  $('findCount').textContent = `(${r.findings.length})`;
  $('findings').replaceChildren(
    ...r.findings.slice(0, 300).map((f) =>
      el('tr', {}, el('td', { class: 'ln' }, f.line === null ? 'doc' : `L${f.line}`), el('td', {}, f.message, el('div', { class: 'rule' }, f.ruleId)), el('td', {}, el('span', { class: 'ev' }, f.evidence ?? ''), f.rewrite ? el('div', { class: 'rw' }, `→ ${f.rewrite}`) : null))
    )
  );
}

/**
 * Render a battle between several documents.
 * @param {{name: string, text: string}[]} docs
 */
function renderBattle(docs) {
  const { mode, spice } = options();
  const reports = docs.map((d) => review(d.text, { name: d.name, mode, spice }));
  const b = battle(reports);
  freeBlobs();
  const svg = renderBattleCard(b);
  currentBattle = { svg, html: renderBattleHtml(b) };
  $('empty').hidden = true;
  $('result').hidden = true;
  $('battle').hidden = false;
  /** @type {HTMLImageElement} */ ($('battleCard')).src = blobUrl(svg, 'image/svg+xml');
  $('battleSummary').textContent = b.summary;
  const letters = b.contenders.map((_, j) => String.fromCharCode(65 + j));
  $('battleHead').replaceChildren(el('tr', {}, el('th', {}, 'Dimension'), ...b.contenders.map((c, j) => el('th', { class: 'num' }, `${letters[j]}: ${c.title.slice(0, 28)}`)), el('th', {}, 'Winner')));
  $('battleRows').replaceChildren(
    ...b.rows.map((row) => el('tr', {}, el('td', {}, row.name), ...row.scores.map((s, j) => el('td', { class: `num${row.winner === j ? ' win' : ''}` }, s.toFixed(1))), el('td', {}, row.winner === null ? 'tie' : letters[row.winner]))),
    el('tr', {}, el('td', {}, el('strong', {}, 'Overall')), ...b.contenders.map((c, j) => el('td', { class: `num${b.winner === j ? ' win' : ''}` }, String(c.score))), el('td', {}, b.winner === null ? 'tie' : letters[b.winner]))
  );
}

let currentName = 'pasted.md';
/** @type {{name: string, text: string}[]|null} */
let lastBattle = null;
let timer = 0;
function schedule() {
  clearTimeout(timer);
  timer = window.setTimeout(renderSingle, 200);
}

/**
 * Read dropped / selected files (text only, size-capped).
 * @param {FileList|File[]} list
 */
async function loadFiles(list) {
  const files = [...list].filter((f) => f.size <= MAX_FILE_BYTES).slice(0, 6);
  if (!files.length) return;
  const docs = await Promise.all(files.map(async (f) => ({ name: f.name, text: await f.text() })));
  if (docs.length === 1) {
    currentName = docs[0].name;
    /** @type {HTMLTextAreaElement} */ ($('text')).value = docs[0].text;
    renderSingle();
  } else {
    lastBattle = docs;
    renderBattle(docs);
  }
}

// Wiring
$('text').addEventListener('input', () => {
  currentName = 'pasted.md';
  schedule();
});
for (const id of ['mode', 'spice']) $(id).addEventListener('change', () => (!$('battle').hidden && lastBattle ? renderBattle(lastBattle) : renderSingle()));

document.querySelectorAll('[data-example]').forEach((b) =>
  b.addEventListener('click', () => {
    const key = /** @type {keyof typeof EXAMPLES} */ (/** @type {HTMLElement} */ (b).dataset.example);
    currentName = `examples/${key}-prd.md`;
    /** @type {HTMLTextAreaElement} */ ($('text')).value = EXAMPLES[key];
    renderSingle();
  })
);
$('battleExamples').addEventListener('click', () => {
  lastBattle = [
    { name: 'examples/slop-prd.md', text: EXAMPLES.slop },
    { name: 'examples/mediocre-prd.md', text: EXAMPLES.mediocre },
    { name: 'examples/strong-prd.md', text: EXAMPLES.strong },
  ];
  renderBattle(lastBattle);
});
$('exitBattle').addEventListener('click', () => {
  lastBattle = null;
  renderSingle();
});
$('file').addEventListener('change', (e) => {
  const input = /** @type {HTMLInputElement} */ (e.target);
  if (input.files) loadFiles(input.files).then(() => (input.value = ''));
});

const drop = $('drop');
drop.addEventListener('dragover', (e) => {
  e.preventDefault();
  drop.classList.add('over');
});
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('over');
  const files = e.dataTransfer?.files;
  if (files && files.length) loadFiles(files);
});

$('dlSvg').addEventListener('click', () => current && download(new Blob([renderCard(current)], { type: 'image/svg+xml' }), `prdroast-${slug(current.title)}.svg`));
$('dlPng').addEventListener('click', () => current && downloadPng(renderCard(current), `prdroast-${slug(current.title)}.png`));
$('dlHtml').addEventListener('click', () => current && download(new Blob([renderHtml(current)], { type: 'text/html' }), `prdroast-${slug(current.title)}.html`));
$('dlJson').addEventListener('click', () => current && download(new Blob([JSON.stringify(current, null, 2)], { type: 'application/json' }), `prdroast-${slug(current.title)}.json`));
$('copyBadge').addEventListener('click', async () => {
  if (!current) return;
  try {
    await navigator.clipboard.writeText(current.badge.markdown);
    toast('Badge Markdown copied.');
  } catch {
    toast(current.badge.markdown);
  }
});
$('dlBattleSvg').addEventListener('click', () => currentBattle && download(new Blob([currentBattle.svg], { type: 'image/svg+xml' }), 'prdroast-battle.svg'));
$('dlBattlePng').addEventListener('click', () => currentBattle && downloadPng(currentBattle.svg, 'prdroast-battle.png'));
$('dlBattleHtml').addEventListener('click', () => currentBattle && download(new Blob([currentBattle.html], { type: 'text/html' }), 'prdroast-battle.html'));

// Deep links: #example=slop|mediocre|strong|battle (bundled text, no network).
const deep = /^#example=(slop|mediocre|strong|battle)$/.exec(location.hash);
if (deep) {
  if (deep[1] === 'battle') /** @type {HTMLButtonElement} */ ($('battleExamples')).click();
  else /** @type {HTMLButtonElement} */ (document.querySelector(`[data-example="${deep[1]}"]`)).click();
}
