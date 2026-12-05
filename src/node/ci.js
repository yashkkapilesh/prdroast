// GitHub Action entry point: score PRDs changed in a PR, write a job summary,
// emit annotations, write badge JSON / SARIF, and gate on a threshold.
import { execFileSync } from 'node:child_process';
import { appendFileSync, writeFileSync, existsSync } from 'node:fs';
import { review } from '../index.js';
import { renderMarkdown } from '../render/markdown.js';
import { renderSarif } from '../render/sarif.js';
import { badgeEndpoint } from '../render/badge.js';
import { readText, findFiles, matchesAny } from './files.js';

export const DEFAULT_PATHS = ['**/*prd*.md', '**/*spec*.md', '**/prds/**/*.md', '**/specs/**/*.md', '**/rfcs/**/*.md'];

/**
 * Escape data for a GitHub workflow command.
 * @param {string} s
 */
export function escapeData(s) {
  return String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
}

/**
 * Escape a property value for a GitHub workflow command.
 * @param {string} s
 */
export function escapeProperty(s) {
  return escapeData(s).replace(/:/g, '%3A').replace(/,/g, '%2C');
}

/**
 * Files changed between base and HEAD (added, copied, modified, renamed).
 * @param {string} base
 * @param {string} cwd
 * @returns {string[]|null} null when git is unavailable or the ref is unknown
 */
export function changedFiles(base, cwd) {
  if (!/^[\w./~^-]{1,200}$/.test(base) || base.startsWith('-')) throw new Error(`Invalid base ref: ${base}`);
  for (const range of [`${base}...HEAD`, base]) {
    try {
      const out = execFileSync('git', ['diff', '--name-only', '--diff-filter=ACMR', range, '--'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 10 * 1024 * 1024 });
      return out.split('\n').map((s) => s.trim()).filter(Boolean);
    } catch {
      /* try next form */
    }
  }
  return null;
}

/**
 * @typedef {Object} CiOptions
 * @property {string[]} [files]      explicit files (skip discovery)
 * @property {string[]} [paths]      globs used to pick PRDs
 * @property {string} [base]         base ref/SHA to diff against
 * @property {number} [failUnder]
 * @property {'mild'|'medium'|'hot'} [spice]
 * @property {'roast'|'fix'} [mode]
 * @property {string} [summaryPath]  defaults to $GITHUB_STEP_SUMMARY
 * @property {string} [outputPath]   defaults to $GITHUB_OUTPUT
 * @property {string} [badgeJson]
 * @property {string} [sarif]
 * @property {boolean} [annotations]
 * @property {string} [cwd]
 * @property {import('../score.js').Config} [config]
 */

/**
 * Run the CI flow.
 * @param {CiOptions} opts
 * @param {{log: (s: string) => void, env: Record<string, string|undefined>}} io
 * @returns {Promise<number>} exit code
 */
export async function runCi(opts, io) {
  const cwd = opts.cwd ?? process.cwd();
  const globs = opts.paths?.length ? opts.paths : DEFAULT_PATHS;
  /** @type {string[]} */
  let files = [];
  if (opts.files?.length) {
    files = opts.files;
  } else if (opts.base) {
    const changed = changedFiles(opts.base, cwd);
    if (changed === null) {
      io.log(`prdroast: could not diff against ${opts.base} (is fetch-depth: 0 set?). Scanning the repository instead.`);
      files = findFiles(cwd, globs);
    } else {
      files = changed.filter((f) => f.toLowerCase().endsWith('.md') && matchesAny(f, globs));
    }
  } else {
    files = findFiles(cwd, globs);
  }
  files = files.filter((f) => existsSync(f.startsWith('/') ? f : `${cwd}/${f}`)).slice(0, 200);

  const threshold = opts.failUnder ?? 0;
  const summaryPath = opts.summaryPath ?? io.env.GITHUB_STEP_SUMMARY;
  const outputPath = opts.outputPath ?? io.env.GITHUB_OUTPUT;

  if (!files.length) {
    io.log(`prdroast: no PRD files matched (${globs.join(', ')}). Nothing to score.`);
    if (summaryPath) appendFileSync(summaryPath, `## prdroast\n\nNo PRD files matched \`${globs.join('`, `')}\`.\n`);
    if (outputPath) appendFileSync(outputPath, 'score=\nfiles=0\nfailed=0\n');
    return 0;
  }

  const reports = files.map((f) => review(readText(f.startsWith('/') ? f : `${cwd}/${f}`), { name: f, spice: opts.spice, mode: opts.mode, config: opts.config }));
  const failed = reports.filter((r) => r.score < threshold);
  const min = Math.min(...reports.map((r) => r.score));
  const avg = Math.round(reports.reduce((a, r) => a + r.score, 0) / reports.length);

  for (const r of reports) {
    io.log(`${r.score < threshold ? 'FAIL' : 'ok  '} ${String(r.score).padStart(3)}/100 ${r.grade.padEnd(2)} ${r.file}  ${r.roast.headline}`);
    if (opts.annotations !== false) {
      const level = r.score < threshold ? 'error' : 'warning';
      for (const f of r.findings.filter((x) => x.line !== null && x.severity !== 'note').slice(0, 20)) {
        io.log(`::${level === 'error' && f.severity === 'error' ? 'error' : 'warning'} file=${escapeProperty(r.file)},line=${f.line},title=${escapeProperty(`prdroast ${f.ruleId}`)}::${escapeData(f.message + (f.rewrite ? ` Suggested: ${f.rewrite}` : ''))}`);
      }
    }
  }

  if (summaryPath) {
    const lines = ['## prdroast: PRD scores', '', `Threshold: **${threshold}** · Files: **${reports.length}** · Lowest: **${min}** · Average: **${avg}**`, '', '| File | Score | Grade | Verdict | Status |', '| --- | ---: | :---: | --- | :---: |'];
    for (const r of reports) lines.push(`| \`${r.file.replace(/[|`]/g, '')}\` | ${r.score} | ${r.grade} | ${r.verdict} | ${r.score < threshold ? 'FAIL' : 'pass'} |`);
    lines.push('');
    for (const r of reports) {
      lines.push(`<details><summary><strong>${r.file.replace(/[<>&]/g, '')}</strong>: ${r.score}/100</summary>`, '', renderMarkdown(r, { heading: 3 }), '</details>', '');
    }
    appendFileSync(summaryPath, lines.join('\n'));
  }
  if (opts.badgeJson) writeFileSync(opts.badgeJson, `${JSON.stringify(badgeEndpoint(min), null, 2)}\n`);
  if (opts.sarif) writeFileSync(opts.sarif, `${JSON.stringify(renderSarif(reports), null, 2)}\n`);
  if (outputPath) appendFileSync(outputPath, `score=${min}\naverage=${avg}\nfiles=${reports.length}\nfailed=${failed.length}\n`);

  if (failed.length) {
    io.log(`prdroast: ${failed.length} PRD${failed.length === 1 ? '' : 's'} scored under ${threshold}.`);
    return 1;
  }
  return 0;
}
