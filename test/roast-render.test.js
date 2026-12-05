import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { review, battle, badge } from '../src/index.js';
import { renderCard, renderBattleCard, renderHtml, renderMarkdown, renderSarif, renderTerminal, esc, escMd, wrap } from '../src/render/index.js';
import { TEMPLATES } from '../src/roast.js';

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
  assert.match(svg, /PRD BATTLE/);
});

test('HTML report has strict CSP, no scripts, escaped content', () => {
  const html = renderHtml(review(EVIL));
  assert.match(html, /Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:"/);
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
