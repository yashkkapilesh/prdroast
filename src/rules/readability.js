import { tierMax, excerpt, round1 } from './helpers.js';

const LONG_SENTENCE = 35;
const WALL_OF_TEXT = 120;

/**
 * Suggest a split for a long sentence at a natural joint near the middle.
 * @param {string} s
 * @returns {string}
 */
export function splitSuggestion(s) {
  const joints = [/;\s+/g, /,\s+(?:and|but|which|so|while|because|whereas)\s+/g, /\s+(?:and|but|so that|which)\s+/g, /,\s+/g];
  const mid = s.length / 2;
  for (const j of joints) {
    let best = -1;
    let bestLen = 0;
    let m;
    while ((m = j.exec(s))) {
      if (best < 0 || Math.abs(m.index - mid) < Math.abs(best - mid)) {
        best = m.index;
        bestLen = m[0].length;
      }
    }
    if (best > 20 && best < s.length - 20) {
      const a = s.slice(0, best).replace(/[,;]\s*$/, '').trim();
      let b = s.slice(best + bestLen).trim();
      b = b.replace(/^(?:and|but|so|which|while|because|whereas)\s+/i, '');
      b = b[0].toUpperCase() + b.slice(1);
      return `${a}. ${b}`;
    }
  }
  return 'Split into one claim per sentence (aim for under 25 words each).';
}

/** @type {import('./helpers.js').Dimension} */
export default {
  id: 'readability',
  name: 'Readability & length',
  short: 'Readable',
  weight: 6,
  description: 'Will an engineer actually read it? Sentence length, walls of text, structure, and length vs content.',
  checks: [
    {
      id: 'readability.length',
      label: 'Length',
      points: 2,
      rule: 'Word count: 500-3,500 = 2; 250-500 or 3,500-6,000 = 1; otherwise 0.',
      fix: 'Aim for 500-3,500 words. Cut repetition; link out to research instead of pasting it.',
      example: 'Move the competitive teardown to an appendix link.',
      run(doc) {
        const w = doc.words;
        const earned = w >= 500 && w <= 3500 ? 2 : (w >= 250 && w < 500) || (w > 3500 && w <= 6000) ? 1 : 0;
        const detail = `${w} words`;
        if (earned === 2) return { earned, detail };
        return { earned, detail, findings: [{ ruleId: 'readability.length', message: w < 500 ? `Only ${w} words: too short to specify a feature.` : `${w} words: long enough that nobody will read all of it.`, line: null, evidence: null }] };
      },
    },
    {
      id: 'readability.sentence-length',
      label: 'Sentence length',
      points: 3,
      rule: `Average words per sentence: <= 18 = 3, <= 22 = 2, <= 27 = 1, else 0; then -0.5 per sentence over ${LONG_SENTENCE} words (floor 0).`,
      fix: 'Keep sentences under ~20 words. One claim per sentence.',
      example: 'Split at "and", "which", or semicolons.',
      run(doc) {
        const units = doc.sentences.filter((s) => s.words >= 3);
        const avg = units.length ? units.reduce((a, s) => a + s.words, 0) / units.length : 0;
        const long = units.filter((s) => s.words > LONG_SENTENCE).sort((a, b) => b.words - a.words);
        const earned = units.length ? Math.max(0, tierMax(avg, [[18, 3], [22, 2], [27, 1]]) - 0.5 * long.length) : 0;
        const findings = long.slice(0, 8).map((s) => ({ ruleId: 'readability.sentence-length', message: `${s.words}-word sentence.`, line: s.line, evidence: excerpt(s.text), rewrite: splitSuggestion(s.text), words: s.words }));
        findings.sort((a, b) => a.line - b.line);
        return { earned, detail: `avg ${round1(avg)} words/sentence, ${long.length} over ${LONG_SENTENCE}`, data: { avg: round1(avg), long: long.length, longest: long[0] ? { words: long[0].words, line: long[0].line } : null }, findings };
      },
    },
    {
      id: 'readability.wall-of-text',
      label: 'Walls of text',
      points: 2,
      rule: `Paragraphs over ${WALL_OF_TEXT} words: 0 = 2, 1 = 1, 2+ = 0.`,
      fix: 'Break long paragraphs into bullets or a table.',
      example: 'Turn the 200-word "Solution" paragraph into 5 bullets.',
      run(doc) {
        const walls = doc.paragraphs.filter((p) => p.words > WALL_OF_TEXT);
        const earned = walls.length === 0 ? 2 : walls.length === 1 ? 1 : 0;
        const findings = walls.map((p) => ({ ruleId: 'readability.wall-of-text', message: `${p.words}-word paragraph (wall of text).`, line: p.line, evidence: excerpt(p.text), rewrite: 'Break into a bulleted list: one point per bullet.' }));
        return { earned, findings, data: { count: walls.length } };
      },
    },
    {
      id: 'readability.structure',
      label: 'Headings',
      points: 2,
      rule: '>= 5 headings and at least 1 heading per 400 words = 2; >= 3 headings = 1.',
      fix: 'Use headings so readers can jump to their part (Problem, Users, Metrics, Scope, Requirements, Risks, Rollout).',
      example: '## Problem / ## Users / ## Success metrics / ## Scope / ## Requirements',
      run(doc) {
        const h = doc.sections.length;
        const earned = h >= 5 && h >= doc.words / 400 ? 2 : h >= 3 ? 1 : 0;
        if (earned === 2) return { earned, detail: `${h} headings` };
        return { earned, detail: `${h} headings`, findings: [{ ruleId: 'readability.structure', message: `Only ${h} heading${h === 1 ? '' : 's'} for ${doc.words} words.`, line: null, evidence: null }] };
      },
    },
    {
      id: 'readability.skimmable',
      label: 'Lists or tables',
      points: 1,
      rule: '>= 5 list items or any table = 1.',
      fix: 'Use lists and tables for requirements, metrics and edge cases.',
      example: '| Metric | Baseline | Target | Date |',
      run(doc) {
        const lists = doc.lines.filter((l) => l.kind === 'list').length;
        const tables = doc.lines.some((l) => l.kind === 'table-sep');
        if (lists >= 5 || tables) return { earned: 1 };
        return { earned: 0, findings: [{ ruleId: 'readability.skimmable', message: 'No lists or tables: hard to skim.', line: null, evidence: null }] };
      },
    },
  ],
};
