import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { review, analyze, battle, grade, verdict, DIMENSIONS, allChecks, parseDocument, checkOf } from '../src/index.js';

const ex = (n) => readFileSync(new URL(`../examples/${n}-prd.md`, import.meta.url), 'utf8');

test('weights sum to 100 and every dimension has max 10 positive points', () => {
  assert.equal(DIMENSIONS.length, 12);
  assert.equal(DIMENSIONS.reduce((a, d) => a + d.weight, 0), 100);
  for (const d of DIMENSIONS) {
    const pos = d.checks.filter((c) => c.points > 0).reduce((a, c) => a + c.points, 0);
    assert.equal(pos, 10, `${d.id} positive points`);
  }
});

test('check ids are unique, namespaced, and documented', () => {
  const ids = allChecks().map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of DIMENSIONS) for (const c of d.checks) {
    assert.ok(c.id.startsWith(`${d.id}.`), c.id);
    assert.ok(c.rule.length > 10 && c.fix.length > 10, `${c.id} has rule and fix text`);
  }
});

test('examples rank slop < mediocre < strong with sensible bands', () => {
  const s = review(ex('slop')).score;
  const m = review(ex('mediocre')).score;
  const g = review(ex('strong')).score;
  assert.ok(s < 30, `slop ${s}`);
  assert.ok(m >= 40 && m < 70, `mediocre ${m}`);
  assert.ok(g >= 85, `strong ${g}`);
});

test('scoring is deterministic', () => {
  const a = JSON.stringify(review(ex('slop'), { spice: 'hot' }));
  const b = JSON.stringify(review(ex('slop'), { spice: 'hot' }));
  assert.equal(a, b);
});

test('spice and mode never change the score', () => {
  const t = ex('mediocre');
  const scores = ['mild', 'medium', 'hot'].flatMap((spice) => ['roast', 'fix'].map((mode) => review(t, { spice, mode }).score));
  assert.equal(new Set(scores).size, 1);
});

test('empty document scores low without throwing', () => {
  const r = review('');
  assert.ok(r.score < 20);
  assert.equal(r.grade, 'F');
});

test('grade and verdict bands', () => {
  assert.equal(grade(97), 'A+');
  assert.equal(grade(90), 'A-');
  assert.equal(grade(59), 'F');
  assert.equal(verdict(90), 'Ship it');
  assert.equal(verdict(39), 'Start over');
});

test('vanity metrics are penalised with line numbers and rewrites', () => {
  const r = review('# X\n\n## Success metrics\n\n- Users love it\n- Increase engagement\n');
  const v = r.findings.filter((f) => f.ruleId === 'metrics.vanity');
  assert.equal(v.length, 2);
  assert.equal(v[0].line, 5);
  assert.match(v[0].evidence, /Users love it/);
  assert.ok(v[0].rewrite);
  assert.equal(checkOf(r, 'metrics.vanity').earned, -2);
});

test('vanity phrase with a number is not penalised', () => {
  const r = analyze('## Goals\n- Increase engagement from 20% to 30% within 60 days\n');
  assert.equal(r.findings.filter((f) => f.ruleId === 'metrics.vanity').length, 0);
});

test('buzzword density counts terms and rewrites them', () => {
  const r = analyze('# Doc\n\nA seamless, seamless and seamless flow that will leverage synergy.\n');
  const top = checkOf(r, 'slop.buzzwords').data.top;
  assert.equal(top[0].term, 'seamless');
  assert.equal(top[0].count, 3);
  const lev = r.findings.find((f) => f.ruleId === 'slop.buzzwords' && f.term === 'leverage');
  assert.match(lev.rewrite, /will use synergy|use/);
});

test('em dashes are detected', () => {
  const r = analyze(`# Doc\n\n${'Fast — reliable — done. '.repeat(10)}\n`);
  assert.ok(checkOf(r, 'slop.em-dash').earned < 1);
});

test('Given/When/Then earns acceptance criteria points', () => {
  const sc = '- Given a user\n- When they click\n- Then it saves\n';
  const r = analyze(`# X\n\n## Requirements\n\n${sc}${sc}${sc}`);
  assert.equal(checkOf(r, 'testability.acceptance-criteria').earned, 3);
});

test('requirement IDs do not count as measurable numbers', () => {
  const r = analyze('# X\n\n## Requirements\n\n- R1: The page should be intuitive.\n');
  assert.ok(r.findings.some((f) => f.ruleId === 'testability.vague-adjectives'));
  assert.ok(r.findings.some((f) => f.ruleId === 'testability.weak-modals'));
});

test('"all users" as target is flagged', () => {
  const r = analyze('# X\n\n## Target users\n\nAll users, everyone.\n');
  assert.equal(checkOf(r, 'persona.not-everyone').earned, 0);
});

test('non-goals section with items earns full credit', () => {
  const r = analyze('# X\n\n## Non-goals\n\n- No PDF\n- No sync\n');
  assert.equal(checkOf(r, 'scope.non-goals').earned, 4);
});

test('dangling TBD outside open questions is penalised, inside is not', () => {
  const a = analyze('# X\n\nLaunch: TBD\n');
  assert.equal(checkOf(a, 'questions.dangling-tbd').earned, -1);
  const b = analyze('# X\n\n## Open questions\n\n- Launch date TBD?\n');
  assert.equal(checkOf(b, 'questions.dangling-tbd').earned, 0);
});

test('long sentences get findings with split rewrites', () => {
  const long = `${'word '.repeat(20)}and ${'more '.repeat(20)}end.`;
  const r = analyze(`# X\n\n${long}\n`);
  const f = r.findings.find((x) => x.ruleId === 'readability.sentence-length');
  assert.ok(f);
  assert.equal(f.line, 3);
  assert.ok(f.rewrite.includes('.'));
});

test('config: ignore, weights and extra buzzwords', () => {
  const t = '# X\n\nOur bespokeware platform.\n';
  const base = analyze(t);
  const ign = analyze(t, { config: { ignore: ['problem.section'] } });
  assert.ok(ign.score > base.score);
  const extra = analyze(t, { config: { extraBuzzwords: ['bespokeware'] } });
  assert.ok(extra.findings.some((f) => f.term === 'bespokeware'));
  const w = analyze(t, { config: { weights: { readability: 100 } } });
  assert.notEqual(w.score, base.score);
});

test('parser handles frontmatter, fences, setext and bold pseudo-headings', () => {
  const d = parseDocument('---\ntitle: x\n---\nTitle\n=====\n\n```\n# not a heading\n```\n\n**Problem**\n\nText here.\n');
  assert.equal(d.title, 'Title');
  assert.deepEqual(d.sections.map((s) => s.title), ['Title', 'Problem']);
  assert.ok(d.lines.find((l) => l.n === 8).kind === 'code');
});

test('input is truncated beyond the cap', () => {
  const d = parseDocument('a '.repeat(600_000));
  assert.equal(d.truncated, true);
});

test('battle picks per-dimension winners and an overall winner', () => {
  const b = battle([review(ex('slop'), { name: 'a' }), review(ex('strong'), { name: 'b' })]);
  assert.equal(b.winner, 1);
  assert.equal(b.rows.length, 12);
  assert.ok(b.contenders[1].wins >= 8);
  assert.throws(() => battle([review('x')]));
});

test('fix list is sorted by impact and carries rewrites', () => {
  const r = review(ex('slop'), { mode: 'fix' });
  for (let i = 1; i < r.fixes.length; i++) assert.ok(r.fixes[i - 1].impact >= r.fixes[i].impact);
  assert.ok(r.fixes.some((f) => f.occurrences.some((o) => o.rewrite)));
  assert.equal(r.fixes[0].rank, 1);
});

test('rewrites keep verb inflection and clean punctuation', async () => {
  const { rewriteTerm, inflect } = await import('../src/rules/helpers.js');
  assert.equal(inflect('fostering', 'encourage'), 'encouraging');
  assert.equal(inflect('leverages', 'use'), 'uses');
  assert.equal(rewriteTerm('Fostering synergy, arguably, works.', 'arguably', ''), 'Fostering synergy, works.');
  assert.equal(rewriteTerm('We leveraged it.', 'leverag(?:e|es|ed|ing)', 'use'), 'We used it.');
});
