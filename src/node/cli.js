// Command-line interface. Node-only.
import { writeFileSync } from 'node:fs';
import { dirname, resolve, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { review, battle, VERSION, DIMENSIONS, SPICES } from '../index.js';
import { renderTerminal, renderBattleTerminal } from '../render/terminal.js';
import { renderMarkdown, renderBattleMarkdown } from '../render/markdown.js';
import { renderHtml, renderBattleHtml } from '../render/html.js';
import { renderSarif } from '../render/sarif.js';
import { renderCard, renderBattleCard } from '../render/card.js';
import { badgeEndpoint } from '../render/badge.js';
import { readText, readStdin, loadConfig } from './files.js';
import { detectProvider, describeTarget, commentary, buildPrompt } from './llm.js';
import { runCi, DEFAULT_PATHS } from './ci.js';
import { serve } from './serve.js';

export const PKG_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const HELP = `prdroast ${VERSION}: roast my PRD. A deterministic critic for PRDs and specs.

Usage
  prdroast <file...> [options]          Score, roast and fix PRDs (use - for stdin)
  prdroast battle <a.md> <b.md> [c.md]  Head-to-head: per-dimension winner table + battle card
  prdroast demo [--spice hot]           Keyless demo on the bundled example PRDs
  prdroast rubric [--format md|json]    Print the 12-dimension scoring rubric
  prdroast web [--port 8787]            Serve the static web app on 127.0.0.1
  prdroast ci [options]                 GitHub Action mode (job summary, annotations, gate)

Options
  -m, --mode <roast|fix>         roast (default) or fix: prioritised fix list with rewrites
  -s, --spice <mild|medium|hot>  roast intensity (default: medium). Roasts the doc, never the person.
  -f, --format <fmt>             text (default) | json | md | html | sarif
  -o, --out <file>               write the report to a file instead of stdout
      --card <file.svg>          write a 1200x630 shareable roast card (SVG)
      --badge                    print a shields.io badge URL and Markdown snippet
      --badge-json <file>        write shields.io endpoint JSON
      --fail-under <n>           exit 1 if any document scores below n
      --config <file>            JSON config (default: ./.prdroastrc.json if present)
      --llm [provider]           add one paragraph of LLM commentary: anthropic | openai | ollama
                                 (sends the document text to that provider; never changes the score)
      --llm-model <name>         override the provider's default model
      --no-color                 disable colours (NO_COLOR is also respected)
  -q, --quiet                    print only "score grade file" lines
  -h, --help                     show this help
  -v, --version                  show version

CI options (prdroast ci)
      --files <a.md,b.md>        explicit files; otherwise discovered via --paths
      --paths <globs>            comma-separated globs (default: ${DEFAULT_PATHS.join(',')})
      --base <sha>               only score files changed since this ref
      --sarif <file>             also write SARIF for code scanning
      --no-annotations           do not emit ::warning annotations

Exit codes: 0 ok · 1 score under --fail-under · 2 usage or input error
Docs: https://github.com/yashkkapilesh/prdroast`;

const VALUE_FLAGS = new Map([
  ['-m', 'mode'], ['--mode', 'mode'], ['-s', 'spice'], ['--spice', 'spice'], ['-f', 'format'], ['--format', 'format'],
  ['-o', 'out'], ['--out', 'out'], ['--card', 'card'], ['--badge-json', 'badgeJson'], ['--fail-under', 'failUnder'],
  ['--config', 'config'], ['--llm-model', 'llmModel'], ['--port', 'port'], ['--files', 'files'], ['--paths', 'paths'],
  ['--base', 'base'], ['--sarif', 'sarif'],
]);
const BOOL_FLAGS = new Map([
  ['--badge', 'badge'], ['--no-color', 'noColor'], ['-q', 'quiet'], ['--quiet', 'quiet'], ['-h', 'help'], ['--help', 'help'],
  ['-v', 'version'], ['--version', 'version'], ['--no-annotations', 'noAnnotations'],
]);

/**
 * Parse argv into positionals and options.
 * @param {string[]} argv
 */
export function parseArgs(argv) {
  /** @type {Record<string, any>} */
  const opts = {};
  /** @type {string[]} */
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    let a = argv[i];
    let inline;
    if (a.startsWith('--') && a.includes('=')) {
      inline = a.slice(a.indexOf('=') + 1);
      a = a.slice(0, a.indexOf('='));
    }
    if (a === '--') {
      pos.push(...argv.slice(i + 1));
      break;
    }
    if (VALUE_FLAGS.has(a)) {
      const v = inline ?? argv[++i];
      if (v === undefined) throw new UsageError(`${a} needs a value`);
      opts[/** @type {string} */ (VALUE_FLAGS.get(a))] = v;
    } else if (BOOL_FLAGS.has(a)) {
      opts[/** @type {string} */ (BOOL_FLAGS.get(a))] = true;
    } else if (a === '--llm') {
      const next = inline ?? argv[i + 1];
      if (next !== undefined && ['anthropic', 'openai', 'ollama'].includes(next)) {
        opts.llm = next;
        if (inline === undefined) i++;
      } else opts.llm = true;
    } else if (a.startsWith('-') && a !== '-') {
      throw new UsageError(`Unknown option ${a}. See prdroast --help.`);
    } else pos.push(a);
  }
  return { opts, pos };
}

export class UsageError extends Error {}

/**
 * @typedef {{stdout: (s: string) => void, stderr: (s: string) => void, env: Record<string, string|undefined>, isTTY: boolean}} IO
 */

/**
 * Decide whether to colour output.
 * @param {Record<string, any>} opts
 * @param {IO} io
 */
function useColor(opts, io) {
  if (opts.noColor || 'NO_COLOR' in io.env) return false;
  if (io.env.FORCE_COLOR && io.env.FORCE_COLOR !== '0') return true;
  return io.isTTY && !opts.out;
}

/**
 * Validate common options.
 * @param {Record<string, any>} opts
 * @param {ReturnType<typeof loadConfig>} cfg
 */
function normalise(opts, cfg) {
  const mode = opts.mode ?? cfg.mode ?? 'roast';
  if (!['roast', 'fix'].includes(mode)) throw new UsageError(`--mode must be roast or fix (got ${mode})`);
  const spice = opts.spice ?? cfg.spice ?? 'medium';
  if (!SPICES.includes(spice)) throw new UsageError(`--spice must be mild, medium or hot (got ${spice})`);
  const format = opts.format ?? 'text';
  if (!['text', 'json', 'md', 'markdown', 'html', 'sarif'].includes(format)) throw new UsageError(`--format must be text, json, md, html or sarif (got ${format})`);
  let failUnder = cfg.failUnder;
  if (opts.failUnder !== undefined) {
    failUnder = Number(opts.failUnder);
    if (!Number.isFinite(failUnder) || failUnder < 0 || failUnder > 100) throw new UsageError('--fail-under must be a number from 0 to 100');
  }
  return { mode, spice, format: format === 'markdown' ? 'md' : format, failUnder };
}

/**
 * Write output to a file or stdout.
 * @param {string} content
 * @param {string|undefined} out
 * @param {IO} io
 */
function emit(content, out, io) {
  if (out) {
    writeFileSync(out, content.endsWith('\n') ? content : `${content}\n`);
    io.stderr(`prdroast: wrote ${out}`);
  } else io.stdout(content);
}

/**
 * Print the rubric.
 * @param {string} format
 */
export function rubric(format) {
  if (format === 'json') {
    return JSON.stringify(DIMENSIONS.map((d) => ({ id: d.id, name: d.name, weight: d.weight, description: d.description, checks: d.checks.map((c) => ({ id: c.id, label: c.label, points: c.points, rule: c.rule })) })), null, 2);
  }
  const out = ['| # | Dimension | Weight | Checks (points) |', '| ---: | --- | ---: | --- |'];
  DIMENSIONS.forEach((d, i) => out.push(`| ${i + 1} | **${d.name}**: ${d.description} | ${d.weight} | ${d.checks.map((c) => `${c.label} (${c.points > 0 ? '+' : ''}${c.points})`).join('; ')} |`));
  out.push('', 'Each dimension is the sum of its checks, clamped to 0-10. Overall = sum(score x weight) / 10, rounded.', '');
  for (const d of DIMENSIONS) {
    out.push(`### ${d.name} (weight ${d.weight})`, '', d.description, '', '| Check | Points | Rule |', '| --- | ---: | --- |');
    for (const c of d.checks) out.push(`| \`${c.id}\` | ${c.points > 0 ? '+' : ''}${c.points} | ${c.rule.replace(/\|/g, '\\|')} |`);
    out.push('');
  }
  return out.join('\n');
}

/**
 * Run the CLI.
 * @param {string[]} argv arguments after the executable and script
 * @param {IO} io
 * @returns {Promise<number>} exit code
 */
export async function main(argv, io) {
  let parsed;
  try {
    parsed = parseArgs(argv);
  } catch (e) {
    io.stderr(`prdroast: ${/** @type {Error} */ (e).message}`);
    return 2;
  }
  const { opts, pos } = parsed;
  if (opts.version) {
    io.stdout(VERSION);
    return 0;
  }
  if (opts.help || (!pos.length && !opts.version)) {
    io.stdout(HELP);
    return pos.length || opts.help ? 0 : 2;
  }

  try {
    const cfg = loadConfig(opts.config);
    const { mode, spice, format, failUnder } = normalise(opts, cfg);
    const color = useColor(opts, io);
    const config = { weights: cfg.weights, ignore: cfg.ignore, extraBuzzwords: cfg.extraBuzzwords };
    const cmd = pos[0];

    if (cmd === 'rubric') {
      emit(rubric(format === 'json' ? 'json' : 'md'), opts.out, io);
      return 0;
    }

    if (cmd === 'web') {
      const port = opts.port !== undefined ? Number(opts.port) : 8787;
      if (!Number.isInteger(port) || port < 0 || port > 65535) throw new UsageError('--port must be 0-65535');
      const { url } = await serve(PKG_ROOT, port);
      io.stderr(`prdroast web app: ${url}  (local only, no network calls; Ctrl+C to stop)`);
      await new Promise(() => {});
      return 0;
    }

    if (cmd === 'ci') {
      const list = (/** @type {string|undefined} */ v) => (v ? v.split(/[,\n]/).map((s) => s.trim()).filter(Boolean) : undefined);
      return await runCi(
        { files: list(opts.files) ?? pos.slice(1), paths: list(opts.paths), base: opts.base || undefined, failUnder: failUnder ?? 0, spice, mode, badgeJson: opts.badgeJson, sarif: opts.sarif, annotations: !opts.noAnnotations, config },
        { log: io.stdout, env: io.env }
      );
    }

    if (cmd === 'battle' || cmd === 'demo') {
      const files = cmd === 'demo' ? ['slop-prd.md', 'mediocre-prd.md', 'strong-prd.md'].map((f) => join(PKG_ROOT, 'examples', f)) : pos.slice(1);
      if (files.length < 2) throw new UsageError('battle needs at least 2 files: prdroast battle a.md b.md');
      const reports = files.map((f) => review(readText(f), { name: cmd === 'demo' ? `examples/${basename(f)}` : f, spice, mode, config }));
      const b = battle(reports);
      if (cmd === 'demo') {
        io.stdout(renderTerminal(reports[0], { color }));
        io.stdout(renderBattleTerminal(b, { color }));
        io.stdout(`  Try it on your own PRD:  npx prdroast your-prd.md --spice hot\n`);
      } else if (format === 'json') emit(JSON.stringify({ battle: b, reports }, null, 2), opts.out, io);
      else if (format === 'md') emit(renderBattleMarkdown(b), opts.out, io);
      else if (format === 'html') emit(renderBattleHtml(b, { spice }), opts.out, io);
      else if (format === 'sarif') emit(JSON.stringify(renderSarif(reports), null, 2), opts.out, io);
      else emit(renderBattleTerminal(b, { color }), opts.out, io);
      if (opts.card) {
        writeFileSync(opts.card, renderBattleCard(b, { spice }));
        io.stderr(`prdroast: wrote battle card ${opts.card}`);
      }
      return failUnder !== undefined && reports.some((r) => r.score < failUnder) ? 1 : 0;
    }

    // Default: score each file.
    /** @type {import('../index.js').Report[]} */
    const reports = [];
    /** @type {Map<string, string>} */
    const texts = new Map();
    for (const f of pos) {
      const text = f === '-' ? await readStdin() : readText(f);
      const name = f === '-' ? 'stdin' : f;
      texts.set(name, text);
      reports.push(review(text, { name, spice, mode, config }));
    }

    if (opts.llm) {
      const provider = detectProvider(io.env, opts.llm);
      if (!provider) {
        io.stderr('prdroast: --llm needs ANTHROPIC_API_KEY, OPENAI_API_KEY (+ OPENAI_BASE_URL) or OLLAMA_HOST. Skipping commentary.');
      } else {
        for (const r of reports) {
          const text = texts.get(r.file) ?? '';
          const target = describeTarget(provider, io.env, opts.llmModel);
          io.stderr(`prdroast: sending ${buildPrompt(r, text).length} characters (${r.file} + the deterministic summary) to ${provider} at ${target.host} (model ${target.model}). The score is not affected.`);
          try {
            r.commentary = await commentary(r, text, { provider, model: opts.llmModel, env: io.env });
          } catch (e) {
            io.stderr(`prdroast: LLM commentary failed: ${/** @type {Error} */ (e).message}`);
          }
        }
      }
    }

    if (opts.quiet) {
      io.stdout(reports.map((r) => `${r.score} ${r.grade} ${r.file}`).join('\n'));
    } else if (format === 'json') {
      emit(JSON.stringify(reports.length === 1 ? reports[0] : reports, null, 2), opts.out, io);
    } else if (format === 'sarif') {
      emit(JSON.stringify(renderSarif(reports), null, 2), opts.out, io);
    } else if (format === 'md') {
      emit(reports.map((r) => renderMarkdown(r)).join('\n---\n\n'), opts.out, io);
    } else if (format === 'html') {
      if (reports.length > 1 && opts.out) throw new UsageError('--format html with -o accepts one file at a time');
      emit(reports.map((r) => renderHtml(r)).join('\n'), opts.out, io);
    } else {
      emit(reports.map((r) => renderTerminal(r, { color })).join('\n'), opts.out, io);
    }

    if (opts.card) {
      writeFileSync(opts.card, renderCard(reports[0]));
      io.stderr(`prdroast: wrote roast card ${opts.card}${reports.length > 1 ? ' (first file only)' : ''}`);
    }
    if (opts.badge) {
      for (const r of reports) io.stderr(`${r.file}\n  URL:      ${r.badge.url}\n  Markdown: ${r.badge.markdown}`);
    }
    if (opts.badgeJson) {
      const min = Math.min(...reports.map((r) => r.score));
      writeFileSync(opts.badgeJson, `${JSON.stringify(badgeEndpoint(min), null, 2)}\n`);
      io.stderr(`prdroast: wrote badge endpoint JSON ${opts.badgeJson}`);
    }
    if (failUnder !== undefined) {
      const low = reports.filter((r) => r.score < failUnder);
      if (low.length) {
        io.stderr(`prdroast: ${low.map((r) => `${r.file} scored ${r.score}`).join(', ')}; threshold is ${failUnder}.`);
        return 1;
      }
    }
    return 0;
  } catch (e) {
    const err = /** @type {NodeJS.ErrnoException} */ (e);
    if (err instanceof UsageError) io.stderr(`prdroast: ${err.message}`);
    else if (err.code === 'ENOENT') io.stderr(`prdroast: file not found: ${err.path ?? ''}`);
    else io.stderr(`prdroast: ${err.message}`);
    return 2;
  }
}
