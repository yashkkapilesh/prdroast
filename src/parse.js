// Markdown-ish document parser. Browser-safe: no Node imports.
// Turns raw PRD text into lines, headings, sections, paragraphs and sentences
// with 1-based line numbers so every finding can point at evidence.

/** Hard cap on input size (characters). Larger inputs are truncated. */
export const MAX_INPUT_CHARS = 1_000_000;

/**
 * @typedef {'blank'|'heading'|'code'|'fence'|'frontmatter'|'list'|'table'|'table-sep'|'quote'|'hr'|'prose'|'html'} LineKind
 *
 * @typedef {Object} Line
 * @property {number} n        1-based line number
 * @property {string} raw      original line
 * @property {string} text     line with markdown syntax stripped
 * @property {LineKind} kind
 * @property {number} [level]  heading level (1-6)
 *
 * @typedef {Object} Section
 * @property {string} title
 * @property {number} level
 * @property {number} line     line number of the heading
 * @property {number} start    first body line number
 * @property {number} end      last body line number (inclusive)
 *
 * @typedef {Object} Paragraph
 * @property {number} line
 * @property {string} text
 * @property {number} words
 *
 * @typedef {Object} Sentence
 * @property {number} line
 * @property {string} text
 * @property {number} words
 * @property {'prose'|'list'|'table'} source
 *
 * @typedef {Object} Doc
 * @property {string} name
 * @property {string} title
 * @property {string} text      normalized full text
 * @property {Line[]} lines
 * @property {Line[]} content   lines that carry prose content (no code, blank, frontmatter)
 * @property {Section[]} sections
 * @property {Paragraph[]} paragraphs
 * @property {Sentence[]} sentences
 * @property {number} words
 * @property {boolean} truncated
 */

const WORD_RE = /[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu;

/**
 * Count words in a string.
 * @param {string} s
 * @returns {number}
 */
export function countWords(s) {
  const m = s.match(WORD_RE);
  return m ? m.length : 0;
}

/**
 * Remove inline markdown syntax, keeping visible text.
 * @param {string} s
 * @returns {string}
 */
export function stripInline(s) {
  return s
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<\/?[a-zA-Z][^>]*>/g, '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|[\s(])[*_]([^*_\s][^*_]*?)[*_](?=[\s).,;:!?]|$)/g, '$1$2')
    .replace(/~~(.+?)~~/g, '$1')
    .trim();
}

const ABBREVIATION = /\b(?:e\.g|i\.e|etc|vs|approx|dr|mr|mrs|ms|no|fig|inc|ltd|st|cf)\.$/i;

/**
 * Split a paragraph into sentences, returning character offsets.
 * @param {string} text
 * @returns {{text: string, offset: number}[]}
 */
export function splitSentences(text) {
  /** @type {{text: string, offset: number}[]} */
  const out = [];
  const rx = /[.!?]+["')\]]*\s+(?=["'(\[]?[\p{Lu}\p{N}])/gu;
  let start = 0;
  let m;
  while ((m = rx.exec(text))) {
    const punctEnd = m.index + m[0].trimEnd().length;
    const head = text.slice(Math.max(start, m.index - 8), m.index + 1);
    if (ABBREVIATION.test(head)) continue;
    const s = text.slice(start, punctEnd).trim();
    if (s) out.push({ text: s, offset: start });
    start = m.index + m[0].length;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push({ text: rest, offset: start });
  return out;
}

/**
 * Parse a PRD / spec into a structured document.
 * @param {string} input   raw markdown or plain text
 * @param {string} [name]  display name (file name)
 * @returns {Doc}
 */
export function parseDocument(input, name = 'document') {
  if (typeof input !== 'string') throw new TypeError('parseDocument expects a string');
  let truncated = false;
  let text = input;
  if (text.length > MAX_INPUT_CHARS) {
    text = text.slice(0, MAX_INPUT_CHARS);
    truncated = true;
  }
  text = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const rawLines = text.split('\n');

  /** @type {Line[]} */
  const lines = [];
  let inFence = false;
  let fenceMarker = '';
  let inFront = rawLines[0] !== undefined && /^---\s*$/.test(rawLines[0]);

  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const n = i + 1;
    /** @type {Line} */
    const line = { n, raw, text: '', kind: 'prose' };

    if (inFront) {
      line.kind = 'frontmatter';
      if (i > 0 && /^(---|\.\.\.)\s*$/.test(raw)) inFront = false;
      lines.push(line);
      continue;
    }
    const fence = raw.match(/^\s*(```+|~~~+)/);
    if (fence) {
      if (!inFence) {
        inFence = true;
        fenceMarker = fence[1][0];
      } else if (fence[1][0] === fenceMarker) {
        inFence = false;
      }
      line.kind = 'fence';
      lines.push(line);
      continue;
    }
    if (inFence) {
      line.kind = 'code';
      lines.push(line);
      continue;
    }
    if (/^\s*$/.test(raw)) {
      line.kind = 'blank';
      lines.push(line);
      continue;
    }
    let m;
    if ((m = raw.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/))) {
      line.kind = 'heading';
      line.level = m[1].length;
      line.text = stripInline(m[2]);
    } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(raw) || (/^=+\s*$/.test(raw) && lines[i - 1]?.kind === 'heading')) {
      line.kind = 'hr';
    } else if ((m = raw.match(/^\s*(?:\*\*|__)([^*_]{2,80}?)(?:\*\*|__):?\s*$/))) {
      // A line that is only bold text acts as a pseudo-heading.
      line.kind = 'heading';
      line.level = 6;
      line.text = stripInline(m[1]).replace(/:$/, '');
    } else if (/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(raw) && raw.includes('-') && raw.includes('|')) {
      line.kind = 'table-sep';
    } else if (/^\s*\|.*\|\s*$/.test(raw)) {
      line.kind = 'table';
      line.text = stripInline(
        raw
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim())
          .filter(Boolean)
          .join(' | ')
      );
    } else if ((m = raw.match(/^\s*(?:[-*+]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?(.*)$/))) {
      line.kind = 'list';
      line.text = stripInline(m[1]);
    } else if ((m = raw.match(/^\s*>\s?(.*)$/))) {
      line.kind = 'quote';
      line.text = stripInline(m[1]);
    } else if (/^\s*<!--.*-->\s*$/.test(raw) || /^\s*<\/?[a-zA-Z][^>]*>\s*$/.test(raw)) {
      line.kind = 'html';
    } else {
      // Setext heading: "Title" followed by "====".
      const next = rawLines[i + 1];
      if (next !== undefined && /^=+\s*$/.test(next) && raw.trim()) {
        line.kind = 'heading';
        line.level = 1;
      }
      line.text = stripInline(raw);
    }
    lines.push(line);
  }

  const content = lines.filter((l) => !['blank', 'code', 'fence', 'frontmatter', 'hr', 'table-sep', 'html'].includes(l.kind));

  // Sections: each heading owns lines until the next heading of the same or higher level.
  const headings = lines.filter((l) => l.kind === 'heading');
  /** @type {Section[]} */
  const sections = headings.map((h, idx) => {
    let end = lines.length;
    for (let j = idx + 1; j < headings.length; j++) {
      if ((headings[j].level ?? 6) <= (h.level ?? 6)) {
        end = headings[j].n - 1;
        break;
      }
    }
    return { title: h.text, level: h.level ?? 6, line: h.n, start: h.n + 1, end };
  });

  // Paragraphs: consecutive prose/quote lines.
  /** @type {Paragraph[]} */
  const paragraphs = [];
  /** @type {Sentence[]} */
  const sentences = [];
  /** @type {Line[]} */
  let buf = [];
  const flush = () => {
    if (!buf.length) return;
    const offsets = [];
    let joined = '';
    for (const l of buf) {
      offsets.push([joined.length, l.n]);
      joined += (joined ? ' ' : '') + l.text;
    }
    paragraphs.push({ line: buf[0].n, text: joined, words: countWords(joined) });
    for (const s of splitSentences(joined)) {
      let ln = buf[0].n;
      for (const [off, n] of offsets) if (off <= s.offset) ln = n;
      sentences.push({ line: ln, text: s.text, words: countWords(s.text), source: 'prose' });
    }
    buf = [];
  };
  for (const l of lines) {
    if (l.kind === 'prose' || l.kind === 'quote') buf.push(l);
    else {
      flush();
      if (l.kind === 'list' || l.kind === 'table') {
        for (const s of splitSentences(l.text)) {
          sentences.push({ line: l.n, text: s.text, words: countWords(s.text), source: l.kind });
        }
      }
    }
  }
  flush();

  const words = content.reduce((sum, l) => sum + countWords(l.text), 0);
  const h1 = headings.find((h) => h.level === 1) ?? headings[0];
  const title = (h1?.text || name).replace(/^(?:PRD|spec|product requirements(?: document)?)\s*[:\-–—]\s*/i, '').slice(0, 200) || name;

  return { name, title, text, lines, content, sections, paragraphs, sentences, words, truncated };
}
