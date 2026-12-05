import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { main, parseArgs } from '../src/node/cli.js';
import { runCi, escapeData, escapeProperty } from '../src/node/ci.js';
import { globToRegExp, matchesAny, loadConfig } from '../src/node/files.js';
import { detectProvider, buildPrompt, checkEndpoint, commentary } from '../src/node/llm.js';
import { createWebServer } from '../src/node/serve.js';
import { review } from '../src/index.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const slop = join(root, 'examples', 'slop-prd.md');
const strong = join(root, 'examples', 'strong-prd.md');

function io(env = {}) {
  const out = [];
  const err = [];
  return { out, err, io: { stdout: (s) => out.push(s), stderr: (s) => err.push(s), env, isTTY: false } };
}

test('parseArgs handles values, booleans, --llm optional value and =', () => {
  const { opts, pos } = parseArgs(['a.md', '--spice=hot', '-f', 'json', '--llm', 'ollama', '--badge']);
  assert.deepEqual(pos, ['a.md']);
  assert.equal(opts.spice, 'hot');
  assert.equal(opts.format, 'json');
  assert.equal(opts.llm, 'ollama');
  assert.equal(opts.badge, true);
  assert.equal(parseArgs(['--llm', 'x.md']).opts.llm, true);
  assert.throws(() => parseArgs(['--nope']));
});

test('cli json output and fail-under exit code', async () => {
  const t = io();
  const code = await main([slop, '-f', 'json', '--fail-under', '50'], t.io);
  assert.equal(code, 1);
  const r = JSON.parse(t.out.join('\n'));
  assert.equal(r.tool, 'prdroast');
  assert.ok(r.score < 50);
});

test('cli writes card, badge json and html', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'prdroast-'));
  const t = io();
  const code = await main([strong, '-f', 'html', '-o', join(dir, 'r.html'), '--card', join(dir, 'c.svg'), '--badge-json', join(dir, 'b.json')], t.io);
  assert.equal(code, 0);
  assert.match(readFileSync(join(dir, 'c.svg'), 'utf8'), /^<svg/);
  assert.match(readFileSync(join(dir, 'r.html'), 'utf8'), /^<!DOCTYPE html>/);
  assert.equal(JSON.parse(readFileSync(join(dir, 'b.json'), 'utf8')).schemaVersion, 1);
});

test('cli usage errors exit 2', async () => {
  assert.equal(await main([slop, '--spice', 'nuclear'], io().io), 2);
  assert.equal(await main(['missing-file.md'], io().io), 2);
  assert.equal(await main([], io().io), 2);
});

test('cli respects NO_COLOR and demo runs keyless', async () => {
  const t = io({ NO_COLOR: '1', FORCE_COLOR: '1' });
  assert.equal(await main(['demo'], t.io), 0);
  const text = t.out.join('\n');
  assert.doesNotMatch(text, /\u001b/);
  assert.match(text, /prdroast battle/);
});

test('battle and rubric commands', async () => {
  const t = io();
  assert.equal(await main(['battle', slop, strong, '-f', 'md'], t.io), 0);
  assert.match(t.out.join('\n'), /\| Dimension \| A \| B \| Winner \|/);
  const r = io();
  assert.equal(await main(['rubric', '-f', 'json'], r.io), 0);
  assert.equal(JSON.parse(r.out.join('')).length, 12);
});

test('glob matching', () => {
  assert.ok(globToRegExp('**/*prd*.md').test('docs/x/my-PRD.md'));
  assert.ok(globToRegExp('**/*prd*.md').test('prd.md'));
  assert.ok(!globToRegExp('docs/*.md').test('docs/a/b.md'));
  assert.ok(matchesAny('./specs/a.md', ['specs/*.md']));
});

test('config loader validates shape', () => {
  const dir = mkdtempSync(join(tmpdir(), 'prdroast-'));
  const p = join(dir, 'c.json');
  writeFileSync(p, JSON.stringify({ weights: { slop: 20, bad: 'x' }, ignore: ['a', 1], failUnder: 60 }));
  const c = loadConfig(p);
  assert.deepEqual(c.weights, { slop: 20 });
  assert.deepEqual(c.ignore, ['a']);
  assert.equal(c.failUnder, 60);
  writeFileSync(p, '[1]');
  assert.throws(() => loadConfig(p));
});

test('ci mode writes summary, outputs, badge and sarif, and gates', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'prdroast-'));
  const summary = join(dir, 'summary.md');
  const output = join(dir, 'out.txt');
  const logs = [];
  const code = await runCi(
    { files: [slop, strong], failUnder: 60, badgeJson: join(dir, 'b.json'), sarif: join(dir, 's.sarif'), summaryPath: summary, outputPath: output },
    { log: (s) => logs.push(s), env: {} }
  );
  assert.equal(code, 1);
  assert.match(readFileSync(summary, 'utf8'), /prdroast: PRD scores/);
  assert.match(readFileSync(output, 'utf8'), /failed=1/);
  assert.ok(existsSync(join(dir, 's.sarif')));
  assert.ok(logs.some((l) => l.startsWith('::')));
});

test('workflow command escaping', () => {
  assert.equal(escapeData('a%b\nc'), 'a%25b%0Ac');
  assert.equal(escapeProperty('a:b,c'), 'a%3Ab%2Cc');
});

test('llm: provider detection, prompt content, https enforcement, no score change', async () => {
  assert.equal(detectProvider({}, true), null);
  assert.equal(detectProvider({ OPENAI_API_KEY: 'k' }, true), 'openai');
  assert.equal(detectProvider({ OPENAI_API_KEY: 'k' }, 'ollama'), 'ollama');
  assert.throws(() => checkEndpoint('http://example.com/v1'));
  assert.ok(checkEndpoint('http://localhost:11434/api/chat'));
  const r = review(readFileSync(slop, 'utf8'));
  const prompt = buildPrompt(r, 'DOC');
  assert.match(prompt, /<document>\nDOC\n<\/document>/);
  let sent;
  const fakeFetch = async (url, init) => {
    sent = { url: String(url), init };
    return { ok: true, json: async () => ({ content: [{ type: 'text', text: 'Commentary.' }] }) };
  };
  const before = r.score;
  const text = await commentary(r, 'DOC', { provider: 'anthropic', env: { ANTHROPIC_API_KEY: 'test' }, fetchImpl: /** @type {any} */ (fakeFetch) });
  assert.equal(text, 'Commentary.');
  assert.equal(sent.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(sent.init.headers['x-api-key'], 'test');
  assert.equal(r.score, before);
});

test('web server serves only web/ and src/, blocks traversal', async () => {
  const server = createWebServer(root);
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const { port } = /** @type {any} */ (server.address());
  const get = (p) => fetch(`http://127.0.0.1:${port}${p}`, { redirect: 'manual' });
  try {
    assert.equal((await get('/web/')).status, 200);
    assert.equal((await get('/src/index.js')).status, 200);
    assert.equal((await get('/package.json')).status, 404);
    assert.equal((await get('/web/%2e%2e/package.json')).status, 404);
    assert.equal((await get('/src/..%2fpackage.json')).status, 404);
    assert.equal((await get('/web/..%2fsrc%2findex.js')).status, 404);
    assert.match((await get('/web/')).headers.get('content-security-policy'), /script-src 'self'/);
  } finally {
    server.close();
  }
});

test('engine and web modules are browser-safe (no node: imports, no innerHTML/eval)', () => {
  const files = [
    ...readdirSync(join(root, 'src')).filter((f) => f.endsWith('.js')).map((f) => join(root, 'src', f)),
    ...readdirSync(join(root, 'src', 'rules')).map((f) => join(root, 'src', 'rules', f)),
    ...readdirSync(join(root, 'src', 'render')).map((f) => join(root, 'src', 'render', f)),
    join(root, 'web', 'app.js'),
  ];
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    assert.doesNotMatch(src, /from ['"]node:/, f);
    assert.doesNotMatch(src, /\binnerHTML\b|\beval\(|new Function\(|\bfetch\(/, f);
  }
});
