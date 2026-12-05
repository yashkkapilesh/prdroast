// File helpers for the CLI and Action: safe reads, config loading, glob matching.
import { readFileSync, statSync, readdirSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** Refuse files larger than this (bytes). The parser also truncates at 1M characters. */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

/**
 * Read a UTF-8 text file with a size cap.
 * @param {string} path
 */
export function readText(path) {
  const st = statSync(path);
  if (!st.isFile()) throw new Error(`${path} is not a file`);
  if (st.size > MAX_FILE_BYTES) throw new Error(`${path} is ${st.size} bytes; the limit is ${MAX_FILE_BYTES}`);
  return readFileSync(path, 'utf8');
}

/**
 * Read stdin fully with a size cap.
 * @returns {Promise<string>}
 */
export async function readStdin() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > MAX_FILE_BYTES) throw new Error(`stdin exceeds ${MAX_FILE_BYTES} bytes`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/**
 * Load and validate a JSON config. Unknown keys are ignored.
 * @param {string|undefined} path explicit path, or undefined to look for .prdroastrc.json in cwd
 * @returns {import('../score.js').Config & {failUnder?: number, spice?: string, mode?: string}}
 */
export function loadConfig(path) {
  const p = path ?? (existsSync('.prdroastrc.json') ? '.prdroastrc.json' : undefined);
  if (!p) return {};
  let raw;
  try {
    raw = JSON.parse(readText(p));
  } catch (e) {
    throw new Error(`Could not read config ${p}: ${/** @type {Error} */ (e).message}`);
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error(`Config ${p} must be a JSON object`);
  /** @type {any} */
  const cfg = {};
  if (raw.weights && typeof raw.weights === 'object') {
    cfg.weights = {};
    for (const [k, v] of Object.entries(raw.weights)) if (typeof v === 'number' && v >= 0 && v <= 100) cfg.weights[k] = v;
  }
  if (Array.isArray(raw.ignore)) cfg.ignore = raw.ignore.filter((x) => typeof x === 'string');
  if (Array.isArray(raw.extraBuzzwords)) cfg.extraBuzzwords = raw.extraBuzzwords.filter((x) => typeof x === 'string');
  if (typeof raw.failUnder === 'number') cfg.failUnder = raw.failUnder;
  if (typeof raw.spice === 'string') cfg.spice = raw.spice;
  if (typeof raw.mode === 'string') cfg.mode = raw.mode;
  return cfg;
}

/**
 * Convert a glob (supports **, *, ?) to a case-insensitive RegExp over forward-slash paths.
 * @param {string} glob
 */
export function globToRegExp(glob) {
  let re = '';
  const g = glob.trim().replace(/\\/g, '/').replace(/^\.\//, '');
  for (let i = 0; i < g.length; i++) {
    const ch = g[i];
    if (ch === '*') {
      if (g[i + 1] === '*') {
        if (g[i + 2] === '/') {
          re += '(?:.*/)?';
          i += 2;
        } else {
          re += '.*';
          i += 1;
        }
      } else re += '[^/]*';
    } else if (ch === '?') re += '[^/]';
    else re += ch.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`, 'i');
}

/**
 * True when a path matches any of the globs.
 * @param {string} path
 * @param {string[]} globs
 */
export function matchesAny(path, globs) {
  const p = path.replace(/\\/g, '/').replace(/^\.\//, '');
  return globs.some((g) => globToRegExp(g).test(p));
}

/**
 * Walk a directory tree (skipping VCS, dependency and build dirs) and return matching files.
 * @param {string} root
 * @param {string[]} globs
 * @param {number} [limit]
 */
export function findFiles(root, globs, limit = 200) {
  const skip = new Set(['.git', 'node_modules', 'dist', 'build', '.next', 'vendor', 'coverage', '.venv']);
  /** @type {string[]} */
  const out = [];
  const walk = (dir) => {
    if (out.length >= limit) return;
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const e of entries) {
      if (out.length >= limit) return;
      const full = join(dir, e.name);
      if (e.isDirectory()) {
        if (!skip.has(e.name)) walk(full);
      } else if (e.isFile()) {
        const rel = relative(root, full).split(sep).join('/');
        if (matchesAny(rel, globs)) out.push(rel);
      }
    }
  };
  walk(root);
  return out;
}
