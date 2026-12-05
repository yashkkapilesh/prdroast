// prdroast web app. Imports the exact same engine modules as the CLI.
// Security: no network calls, no HTML-string injection; every piece of user text goes through textContent.
import { review, battle } from '../src/index.js';
import { renderCard, renderBattleCard, renderHtml, renderBattleHtml } from '../src/render/index.js';
import { spiceColors, recoverable } from '../src/render/theme.js';
import { EXAMPLES } from './examples.js';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 6;
const LABELS = { slop: 'AI slop PRD', mediocre: 'Mediocre PRD', strong: 'Strong PRD' };
const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const textArea = /** @type {HTMLTextAreaElement} */ ($('text'));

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
function meter(v) {
  const i = document.createElement('i');
  i.style.width = `${Math.round(v * 10)}%`;
  return el('span', { class: 'meter', 'aria-hidden': 'true' }, i);
}

/** @type {Record<string, string>} */
const blobUrls = {};
/**
 * Point an image at fresh SVG markup, freeing the previous object URL for that slot.
 * @param {string} slot
 * @param {HTMLImageElement} img
 * @param {string} svg
 */
function setSvg(slot, img, svg) {
  if (blobUrls[slot]) URL.revokeObjectURL(blobUrls[slot]);
  blobUrls[slot] = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  img.src = blobUrls[slot];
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
  toast(`Saved ${name}.`);
}

/**
 * Rasterise an SVG string to a 2400x1260 PNG via canvas (no network).
 * @param {string} svg
 * @param {string} name
 */
function downloadPng(svg, name) {
  const img = new Image();
  const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 2400;
    canvas.height = 1260;
    const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
    ctx.scale(2, 2);
    ctx.drawImage(img, 0, 0, 1200, 630);
    URL.revokeObjectURL(u);
    canvas.toBlob((b) => (b ? download(b, name) : toast('This browser could not make a PNG. Try the SVG instead.')), 'image/png');
  };
  img.onerror = () => {
    URL.revokeObjectURL(u);
    toast('This browser could not make a PNG. Try the SVG instead.');
  };
  img.src = u;
}

let toastTimer = 0;
/** @param {string} msg */
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (t.textContent = ''), 4000);
}

/** @param {string} s */
function slug(s) {
  return (s || 'prd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'prd';
}

/** @param {string} name */
function radio(name) {
  return /** @type {HTMLInputElement|null} */ (document.querySelector(`input[name="${name}"]:checked`))?.value ?? '';
}

function options() {
  return {
    mode: /** @type {'roast'|'fix'} */ (radio('mode') === 'fix' ? 'fix' : 'roast'),
    spice: /** @type {'mild'|'medium'|'hot'} */ (['mild', 'medium', 'hot'].includes(radio('spice')) ? radio('spice') : 'medium'),
  };
}

/** Recolour the band to the current spice. */
function paintSpice() {
  const c = spiceColors(options().spice);
  const root = document.documentElement.style;
  root.setProperty('--field', c.field);
  root.setProperty('--on', c.ink);
  root.setProperty('--on-soft', c.soft);
}

/** @type {import('../src/index.js').Report|null} */
let current = null;
/** @type {{svg: string, html: string}|null} */
let currentBattle = null;
/** @type {{name: string, text: string}[]|null} */
let lastBattle = null;
/** @type {{kind: 'example'|'file'|'pasted', name: string, key?: string}} */
let source = { kind: 'pasted', name: 'pasted.md' };

/** Describe where the text came from, in one small line. */
function showSource() {
  const s = $('source');
  s.replaceChildren();
  if (lastBattle) s.append(el('b', {}, 'Battle: '), `${lastBattle.length} documents. Edit the text to go back to one.`);
  else if (source.kind === 'example') s.append(el('b', {}, 'Example: '), `${LABELS[/** @type {keyof typeof LABELS} */ (source.key)] ?? source.name}. Paste or drop your own to replace it.`);
  else if (source.kind === 'file') s.append(el('b', {}, 'File: '), source.name);
  else s.append(textArea.value.trim() ? 'Your text. Scored as you type.' : '');
  document.querySelectorAll('[data-example]').forEach((b) => b.setAttribute('aria-pressed', String(!lastBattle && source.kind === 'example' && /** @type {HTMLElement} */ (b).dataset.example === source.key)));
  $('battleExamples').setAttribute('aria-pressed', String(Boolean(lastBattle)));
}

/**
 * Show one of the preview states.
 * @param {'empty'|'label'|'battle'} which
 */
function view(which) {
  $('empty').hidden = which !== 'empty';
  $('labelView').hidden = which !== 'label';
  $('battleView').hidden = which !== 'battle';
  $('result').hidden = which !== 'label';
  $('battle').hidden = which !== 'battle';
}

/**
 * @param {{score: number, weight: number}} d
 * @param {number} total
 */
function lost(d, total) {
  return ((10 - d.score) * d.weight * 10) / (total || 1);
}

/** Render a single-document report. */
function renderSingle() {
  paintSpice();
  lastBattle = null;
  showSource();
  const text = textArea.value;
  if (!text.trim()) {
    current = null;
    view('empty');
    return;
  }
  const { mode, spice } = options();
  const r = review(text, { name: source.name, mode, spice });
  current = r;
  view('label');

  const card = /** @type {HTMLImageElement} */ ($('card'));
  setSvg('card', card, renderCard(r));
  card.alt = `Roast label: ${r.score} out of 100, grade ${r.grade}, ${r.verdict}. ${mode === 'roast' ? r.roast.headline : ''}`;

  // Roast facts: one expandable row per dimension.
  const total = r.dimensions.reduce((a, d) => a + d.weight, 0);
  $('serving').textContent = `Serving size 1 PRD (${r.stats.words} words)`;
  $('reading').textContent = `${r.stats.readingMinutes} min read`;
  $('scoreLine').textContent = `${r.score}/100`;
  $('dims').replaceChildren(
    ...r.dimensions.map((d) => {
      const l = lost(d, total);
      return el(
        'details',
        { class: 'dim' },
        el('summary', {}, el('span', { class: 'dn' }, d.name), meter(d.score), el('span', { class: 'num' }, d.score.toFixed(1)), el('span', { class: 'num' }, l > 0.05 ? `−${l.toFixed(1)}` : '0')),
        el('ul', { class: 'checks' }, ...d.checks.map((c) => el('li', {}, el('span', {}, c.label), el('span', { class: 'num' }, `${c.earned}/${c.points}${c.ignored ? ' ignored' : ''}`), c.detail ? el('span', { class: 'cd' }, c.detail) : null)))
      );
    })
  );

  // Tasting notes (roast) or the verdict line (fix).
  $('notesBlock').hidden = mode !== 'roast';
  $('notes').replaceChildren(...r.roast.lines.filter((l) => l !== r.roast.headline).map((l) => el('li', {}, l)), el('li', { class: 'closer' }, r.roast.closer));

  const rec = recoverable(r);
  $('fixTitle').textContent = mode === 'fix' ? 'Fix list, with rewrites' : 'Top fixes';
  $('fixIntro').textContent = r.fixes.length ? `Ordered by the points each fix can recover. Up to +${rec} points are available.` : '';
  const shown = mode === 'fix' ? r.fixes : r.fixes.slice(0, 6);
  $('fixes').replaceChildren(
    ...shown.map((f) => {
      const occ = mode === 'fix' ? f.occurrences.slice(0, 4) : f.occurrences.slice(0, 1);
      return el(
        'li',
        {},
        el('span', { class: 'rank' }, String(f.rank)),
        el('span', { class: 'ft' }, f.title),
        el('span', { class: 'pts' }, `+${f.impact}`),
        el(
          'div',
          { class: 'fb' },
          el('p', {}, f.why),
          el('p', {}, el('b', {}, 'Fix: '), f.fix),
          el('span', { class: 'rid' }, f.ruleId),
          occ.length
            ? el('ul', { class: 'occ' }, ...occ.map((o) => el('li', {}, el('span', { class: 'ln' }, `L${o.line}`), el('span', { class: 'ev' }, `“${o.evidence ?? ''}”`, o.rewrite ? el('span', { class: 'rw' }, `→ ${o.rewrite}`) : null))))
            : mode === 'fix' && f.example
              ? el('p', { class: 'note' }, `Example: ${f.example.replace(/\n/g, ' / ')}`)
              : null
        )
      );
    })
  );
  if (!shown.length) $('fixes').replaceChildren(el('li', {}, el('span', {}), el('span', { class: 'ft' }, 'Nothing to fix. Annoying, honestly.'), el('span', {})));
  $('moreFixes').textContent = r.fixes.length > shown.length ? `${r.fixes.length - shown.length} more in Fix mode, with rewrites for each line.` : '';

  $('findCount').textContent = String(r.findings.length);
  $('findings').replaceChildren(
    ...r.findings.slice(0, 300).map((f) =>
      el(
        'tr',
        {},
        el('td', { class: 'ln' }, f.line === null ? 'doc' : `L${f.line}`),
        el('td', { class: `sev sev-${f.severity}` }, f.severity),
        el('td', { class: 'wide' }, f.message, el('br'), el('span', { class: 'rid' }, f.ruleId)),
        el('td', { class: 'wide' }, f.evidence ? el('span', { class: 'ev' }, f.evidence) : null, f.rewrite ? el('span', { class: 'rw' }, `→ ${f.rewrite}`) : null)
      )
    )
  );
}

/**
 * Render a battle between several documents.
 * @param {{name: string, text: string}[]} docs
 */
function renderBattle(docs) {
  paintSpice();
  const { mode, spice } = options();
  const reports = docs.map((d) => review(d.text, { name: d.name, mode, spice }));
  const b = battle(reports);
  lastBattle = docs;
  showSource();
  const svg = renderBattleCard(b, { spice });
  currentBattle = { svg, html: renderBattleHtml(b, { spice }) };
  view('battle');
  const img = /** @type {HTMLImageElement} */ ($('battleCard'));
  setSvg('battle', img, svg);
  img.alt = `Battle label: ${b.summary}`;
  $('battleSummary').textContent = b.summary;
  const letters = b.contenders.map((c) => (c.title.length > 18 ? `${c.title.slice(0, 17).trimEnd()}…` : c.title));
  $('battleHead').replaceChildren(el('tr', {}, el('th', {}, 'Dimension'), ...b.contenders.map((c, j) => el('th', { class: 'num', title: c.title }, letters[j])), el('th', {}, 'Winner')));
  $('battleRows').replaceChildren(
    ...b.rows.map((row) => el('tr', {}, el('td', {}, row.name), ...row.scores.map((s, j) => el('td', { class: `num${row.winner === j ? ' w' : ''}` }, s.toFixed(1))), el('td', {}, row.winner === null ? 'Tie' : letters[row.winner]))),
    el('tr', {}, el('td', {}, el('b', {}, 'Overall')), ...b.contenders.map((c, j) => el('td', { class: `num${b.winner === j ? ' w' : ''}` }, String(c.score))), el('td', {}, el('b', {}, b.winner === null ? 'Tie' : letters[b.winner]))),
    ...b.contenders.map((c, j) => el('tr', {}, el('td', { colspan: String(b.contenders.length + 2), class: 'rid' }, `${c.title}: ${c.file}`)))
  );
}

let timer = 0;
function schedule() {
  clearTimeout(timer);
  timer = window.setTimeout(renderSingle, 150);
}

/**
 * Read dropped / selected files (text only, size-capped).
 * @param {FileList|File[]} list
 */
async function loadFiles(list) {
  const all = [...list];
  const tooBig = all.filter((f) => f.size > MAX_FILE_BYTES);
  const files = all.filter((f) => f.size <= MAX_FILE_BYTES && (/\.(md|markdown|txt)$/i.test(f.name) || /^text\//.test(f.type))).slice(0, MAX_FILES);
  if (!files.length) {
    toastOrSource(tooBig.length ? 'That file is over 5 MB. Try a smaller PRD.' : 'Only Markdown and plain-text files can be roasted.');
    return;
  }
  const docs = await Promise.all(files.map(async (f) => ({ name: f.name, text: await f.text() })));
  if (docs.length === 1) {
    source = { kind: 'file', name: docs[0].name };
    textArea.value = docs[0].text;
    renderSingle();
  } else {
    textArea.value = docs[0].text;
    source = { kind: 'file', name: docs[0].name };
    renderBattle(docs);
  }
  if (tooBig.length || all.length > files.length) toastOrSource(`Skipped ${all.length - files.length} file(s): too large, not text, or more than ${MAX_FILES}.`);
}

/** @param {string} msg */
function toastOrSource(msg) {
  const s = $('source');
  s.replaceChildren(el('b', {}, 'Note: '), msg);
}

/** @param {keyof typeof EXAMPLES} key */
function loadExample(key) {
  source = { kind: 'example', name: `examples/${key}-prd.md`, key };
  textArea.value = EXAMPLES[key];
  renderSingle();
}

function battleExamples() {
  textArea.value = EXAMPLES.slop;
  source = { kind: 'example', name: 'examples/slop-prd.md', key: 'slop' };
  renderBattle([
    { name: 'examples/slop-prd.md', text: EXAMPLES.slop },
    { name: 'examples/mediocre-prd.md', text: EXAMPLES.mediocre },
    { name: 'examples/strong-prd.md', text: EXAMPLES.strong },
  ]);
}

// Wiring
textArea.addEventListener('input', () => {
  source = { kind: 'pasted', name: 'pasted.md' };
  schedule();
});
document.querySelectorAll('input[name="mode"], input[name="spice"]').forEach((i) => i.addEventListener('change', () => (lastBattle ? renderBattle(lastBattle) : renderSingle())));
document.querySelectorAll('[data-example]').forEach((b) => b.addEventListener('click', () => loadExample(/** @type {keyof typeof EXAMPLES} */ (/** @type {HTMLElement} */ (b).dataset.example))));
$('battleExamples').addEventListener('click', battleExamples);
$('exitBattle').addEventListener('click', renderSingle);
$('clear').addEventListener('click', () => {
  textArea.value = '';
  source = { kind: 'pasted', name: 'pasted.md' };
  renderSingle();
  textArea.focus();
});
$('file').addEventListener('change', (e) => {
  const input = /** @type {HTMLInputElement} */ (e.target);
  if (input.files) loadFiles(input.files).then(() => (input.value = ''));
});

const drop = $('drop');
let depth = 0;
drop.addEventListener('dragenter', (e) => {
  e.preventDefault();
  depth++;
  drop.classList.add('over');
});
drop.addEventListener('dragover', (e) => e.preventDefault());
drop.addEventListener('dragleave', () => {
  depth = Math.max(0, depth - 1);
  if (!depth) drop.classList.remove('over');
});
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  depth = 0;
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
    toast('Badge Markdown copied. Paste it into your README.');
  } catch {
    toast(current.badge.markdown);
  }
});
$('dlBattleSvg').addEventListener('click', () => currentBattle && download(new Blob([currentBattle.svg], { type: 'image/svg+xml' }), 'prdroast-battle.svg'));
$('dlBattlePng').addEventListener('click', () => currentBattle && downloadPng(currentBattle.svg, 'prdroast-battle.png'));
$('dlBattleHtml').addEventListener('click', () => currentBattle && download(new Blob([currentBattle.html], { type: 'text/html' }), 'prdroast-battle.html'));

// Start in a working state: an example is loaded (and marked as one).
// Deep links: #example=slop|mediocre|strong|battle (bundled text, no network).
const deep = /^#example=(slop|mediocre|strong|battle)$/.exec(location.hash);
const start = deep ? deep[1] : 'slop';
if (start === 'battle') battleExamples();
else loadExample(/** @type {keyof typeof EXAMPLES} */ (start));
