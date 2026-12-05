import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { review, battle, badge } from '../src/index.js';
import { renderCard, renderBattleCard, renderHtml, renderBattleHtml, renderMarkdown, renderSarif, renderTerminal, esc, escMd, wrap } from '../src/render/index.js';
import { TEMPLATES } from '../src/roast.js';
import { textWidth, ellipsize, fitText, wrapMeasured, burnLevel, spiceColors, ingredients, chiliMeter } from '../src/render/theme.js';
import { wrapText } from '../src/render/terminal.js';
import { SANS_WOFF2, MONO_WOFF2 } from '../src/render/fonts.js';

const ex = (n) => readFileSync(new URL(`../examples/${n}-prd.md`, import.meta.url), 'utf8');
const EVIL = '# <script>alert(1)</script> "x" & \'y\'\n\n## Problem\n\nUsers love it <img src=x onerror=alert(1)>. \u001b[31mred\u001b[0m\n';

test('slop headline uses real counts and quotes', () => {
  const r = review(ex('slop'), { spice: 'hot' });
  assert.match(r.roast.headline, /^Your PRD uses 'seamless' 9 times and defines success as 'Users love it'\.$/);
});

test('spice levels produce different line counts', () => {
  const t = ex('slop');
  const n = (s) => review(t, { spice: s }).roast.lines.length;
  assert.ok(n('mild') < n('hot'));
});

test('every template exists for every spice, and none target the author', () => {
  for (const [id, bySpice] of Object.entries(TEMPLATES)) {
    for (const s of ['mild', 'medium', 'hot']) {
      assert.ok(bySpice[s]?.length, `${id}.${s}`);
      for (const line of bySpice[s]) assert.doesNotMatch(line, /\b(?:you are|you're|author is|PM is|stupid|idiot|lazy)\b/i, line);
    }
  }
});

test('strong PRD gets praise, not just burns', () => {
  const r = review(ex('strong'));
  assert.ok(r.roast.lines.some((l) => /Credit where due|homework|Refreshing|Respect/.test(l)));
});

test('SVG card is 1200x630, self-contained and escapes user text', () => {
  const svg = renderCard(review(EVIL, { name: '<evil>.md' }));
  assert.match(svg, /width="1200" height="630"/);
  assert.doesNotMatch(svg, /<script|<img|<foreignObject|@import|xlink:href|\shref=/i);
  assert.match(svg, /&quot;x&quot; &amp; &#39;y&#39;/);
  assert.match(renderCard(review("# a < b", { name: "x" })), /a &lt; b/);
  assert.doesNotMatch(svg, /\u001b/);
});

test('battle card escapes titles', () => {
  const b = battle([review(EVIL, { name: 'a' }), review(ex('strong'), { name: 'b' })]);
  const svg = renderBattleCard(b);
  assert.doesNotMatch(svg, /<script/);
  assert.match(svg, /prdroast battle/);
  assert.match(svg, /width="1200" height="630"/);
});

test('HTML report has strict CSP, no scripts, escaped content', () => {
  const html = renderHtml(review(EVIL));
  assert.match(html, /Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:"/);
  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /<img src=x/);
});

test('markdown escapes HTML and table pipes', () => {
  assert.equal(escMd('<b>|x|</b>'), '&lt;b&gt;\\|x\\|&lt;/b&gt;');
  const md = renderMarkdown(review(EVIL));
  assert.doesNotMatch(md, /<script>/);
});

test('esc strips XML-invalid control characters', () => {
  assert.equal(esc('a\u0000b<'), 'ab&lt;');
});

test('terminal output strips escape sequences and honours color flag', () => {
  const r = review(EVIL);
  const plain = renderTerminal(r, { color: false });
  assert.doesNotMatch(plain, /\u001b/);
  assert.match(renderTerminal(r, { color: true }), /\u001b\[/);
});

test('SARIF is valid 2.1.0 shape with rule indexes', () => {
  const s = renderSarif([review(ex('slop'), { name: 'examples/slop-prd.md' })]);
  assert.equal(s.version, '2.1.0');
  const run = s.runs[0];
  assert.ok(run.tool.driver.rules.length > 40);
  for (const res of run.results) {
    assert.equal(run.tool.driver.rules[res.ruleIndex].id, res.ruleId);
    assert.ok(res.locations[0].physicalLocation.region.startLine >= 1);
  }
});

test('badge URL escapes label and picks colour', () => {
  const b = badge(82);
  assert.equal(b.url, 'https://img.shields.io/badge/PRD%20score-82-green');
  assert.match(b.markdown, /^\[!\[PRD score: 82\]/);
  assert.equal(badge(19).color, 'red');
});

test('wrap respects width and line limits', () => {
  const lines = wrap('one two three four five six seven eight nine ten', 10, 2);
  assert.equal(lines.length, 2);
  assert.ok(lines.every((l) => l.length <= 10));
});

test('text measurement matches the bundled font metrics', () => {
  assert.ok(Math.abs(textWidth('Your PRD uses seamless 9 times and', 56, 800) - 1008) < 12);
  assert.ok(textWidth('WWW', 20) > textWidth('iii', 20));
  assert.ok(textWidth('abc', 40, 900) > textWidth('abc', 40, 400));
});

test('ellipsize and fitText never exceed the box', () => {
  const long = 'Supercalifragilistic '.repeat(30);
  const e = ellipsize(long, 300, 20, 700);
  assert.ok(e.endsWith('…'));
  assert.ok(textWidth(e, 20, 700) <= 300);
  assert.equal(ellipsize('short', 300, 20), 'short');
  const fit = fitText(long, { maxWidth: 1072, maxSize: 56, minSize: 38, maxLines: 2 });
  assert.equal(fit.lines.length, 2);
  assert.equal(fit.size, 38);
  assert.ok(fit.truncated);
  assert.ok(fit.lines.every((l) => textWidth(l, fit.size, 800) <= 1072));
  const short = fitText('A short finding.', { maxWidth: 1072, maxSize: 56, minSize: 38, maxLines: 2 });
  assert.deepEqual(short, { size: 56, lines: ['A short finding.'], truncated: false });
  const word = wrapMeasured('x'.repeat(400), 200, 20, 400, 3);
  assert.equal(word.lines.length, 1);
  assert.ok(textWidth(word.lines[0], 20) <= 200);
});

test('card headline lines fit the card for every example and a hostile title', () => {
  const docs = [ex('slop'), ex('mediocre'), ex('strong'), `# ${'Very long title '.repeat(20)}\n\n## Problem\n\n${'seamless '.repeat(50)}`];
  for (const t of docs) {
    for (const spice of ['mild', 'medium', 'hot']) {
      const svg = renderCard(review(t, { spice }));
      for (const m of svg.matchAll(/<text x="64" y="[\d.]+" font-size="(\d+)" font-weight="800"[^>]*>([^<]*)<\/text>/g)) {
        const text = m[2].replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
        assert.ok(textWidth(text, Number(m[1]), 800) <= 1072 + 0.5, text);
      }
    }
  }
});

test('spice changes the label colour; burn level follows the score bands', () => {
  const t = ex('slop');
  assert.match(renderCard(review(t, { spice: 'mild' })), /fill="#E86A1A"/);
  assert.match(renderCard(review(t, { spice: 'medium' })), /fill="#C8102E"/);
  assert.match(renderCard(review(t, { spice: 'hot' })), /fill="#7A0A12"/);
  assert.equal(spiceColors('nope').field, '#C8102E');
  assert.deepEqual([95, 80, 65, 45, 10].map(burnLevel), [1, 2, 3, 4, 5]);
  const filled = (svg) => (svg.match(/fill="#E4262F"/g) ?? []).length;
  assert.equal(filled(chiliMeter(3)), 3);
  assert.equal(filled(chiliMeter(0)), 0);
});

test('ingredients list buzzwords with counts', () => {
  assert.match(ingredients(review(ex('slop'))), /^Ingredients: seamless ×9/);
  assert.equal(ingredients(review('# Clean\n\nNothing fancy here.')), 'Ingredients: no buzzwords detected.');
});

test('cards and report embed the bundled fonts as data URIs', () => {
  const r = review(ex('strong'));
  assert.match(renderCard(r), /@font-face\{font-family:"Schibsted Grotesk";src:url\(data:font\/woff2;base64,/);
  const html = renderHtml(r);
  assert.ok(html.includes(SANS_WOFF2) && html.includes(MONO_WOFF2));
  assert.ok(SANS_WOFF2.length > 1000);
  const file = readFileSync(new URL('../src/assets/fonts/schibsted-grotesk.woff2', import.meta.url)).toString('base64');
  assert.equal(SANS_WOFF2, file, 'run node scripts/build-fonts.js');
});

test('HTML report leads with the finding and has the family footer', () => {
  const r = review(ex('slop'), { spice: 'hot' });
  const html = renderHtml(r);
  assert.match(html, /<h1>Your PRD uses &#39;seamless&#39; 9 times/);
  assert.match(html, /<b>prdroast<\/b><span>Part of the PM tools family<\/span><span>github.com\/yashkkapilesh\/prdroast<\/span>/);
  assert.match(html, /prefers-color-scheme:dark/);
  assert.match(html, /data-theme=dark/);
  const bh = renderBattleHtml(battle([review(EVIL, { name: '<a>' }), r]));
  assert.doesNotMatch(bh, /<script|<a>/);
});

test('terminal output fits 80 columns', () => {
  const lines = [
    ...renderTerminal(review(ex('slop'), { spice: 'hot' })).split('\n'),
    ...renderTerminal(review(ex('strong'), { mode: 'fix' }), { maxFixes: 99 }).split('\n'),
    ...renderTerminal(review(`# ${'x'.repeat(200)}\n\n${'word '.repeat(300)}`, { name: 'y'.repeat(200) })).split('\n'),
  ];
  for (const l of lines) assert.ok([...l].length <= 78, `${[...l].length}: ${l}`);
  assert.deepEqual(wrapText('aaa bbb ccc', 7), ['aaa bbb', 'ccc']);
});
