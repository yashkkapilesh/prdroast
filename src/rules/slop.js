import { matchLines, tierMax, excerpt, rewriteTerm, sentenceAt, round1 } from './helpers.js';
import { SLOP_PHRASES, HEDGES, FILLER_OPENERS } from '../lexicon.js';

/**
 * Per-1k-word density.
 * @param {number} count
 * @param {number} words
 */
function per1k(count, words) {
  return words ? (count / words) * 1000 : 0;
}

/** Prose-like lines (exclude headings and tables so labels are not double counted). */
function proseLines(doc) {
  return doc.content.filter((l) => l.kind !== 'heading');
}

/** @type {import('./helpers.js').Dimension} */
export default {
  id: 'slop',
  name: 'AI-slop tells',
  short: 'Slop-free',
  weight: 7,
  description: 'Buzzwords, cliches, em-dash overuse, triplet lists, hedging and filler openers. Starts at 10; tells cost points.',
  checks: [
    {
      id: 'slop.buzzwords',
      label: 'Buzzword density',
      points: 4,
      rule: 'Buzzwords (seamless, leverage, robust, delve, empower, unlock, holistic, cutting-edge, game-changer, synergy, ...) per 1k words: <= 2 = 4, <= 5 = 3, <= 10 = 2, <= 20 = 1, else 0.',
      fix: 'Replace each buzzword with the concrete, measurable thing it stands for.',
      example: '"A seamless, robust onboarding" -> "Onboarding in 3 steps; resumes after a dropped connection."',
      run(doc, ctx) {
        const lines = proseLines(doc);
        /** @type {Map<string, {term: string, count: number, line: number}>} */
        const tally = new Map();
        const findings = [];
        for (const b of ctx.buzzwords) {
          for (const h of matchLines(lines, b.pattern, true)) {
            const t = tally.get(b.term) ?? { term: b.term, count: 0, line: h.line };
            t.count++;
            tally.set(b.term, t);
            findings.push({ ruleId: 'slop.buzzwords', message: `Buzzword "${h.match}"${b.hint ? `: ${b.hint}` : ''}`, line: h.line, evidence: excerpt(h.text, h.index), rewrite: rewriteTerm(sentenceAt(h.text, h.index), b.pattern, b.replace), term: b.term });
          }
        }
        const total = findings.length;
        const density = per1k(total, doc.words);
        const top = [...tally.values()].sort((a, b) => b.count - a.count || a.line - b.line || a.term.localeCompare(b.term));
        findings.sort((a, b) => a.line - b.line);
        return { earned: tierMax(density, [[2, 4], [5, 3], [10, 2], [20, 1]]), detail: `${total} buzzwords, ${round1(density)}/1k words`, data: { count: total, density: round1(density), top }, findings };
      },
    },
    {
      id: 'slop.phrases',
      label: 'Cliche phrases',
      points: 2,
      rule: `Generated-prose cliches ("in today's fast-paced", "it's important to note", "unlock the full potential", ...): 0 = 2, 1 = 1, 2+ = 0.`,
      fix: 'Delete throat-clearing phrases; start with the point.',
      example: '"In today\'s fast-paced world, teams need..." -> "Teams lose 2 hours a week to..."',
      run(doc) {
        const findings = [];
        for (const p of SLOP_PHRASES) {
          for (const h of matchLines(proseLines(doc), p.pattern, true)) {
            findings.push({ ruleId: 'slop.phrases', message: `Cliche: "${h.match}". ${p.hint ?? ''}`.trim(), line: h.line, evidence: excerpt(h.text, h.index), rewrite: rewriteTerm(sentenceAt(h.text, h.index), p.pattern, p.replace), term: h.match });
          }
        }
        findings.sort((a, b) => a.line - b.line);
        return { earned: findings.length === 0 ? 2 : findings.length === 1 ? 1 : 0, findings, data: { count: findings.length } };
      },
    },
    {
      id: 'slop.em-dash',
      label: 'Em-dash density',
      points: 1,
      rule: 'Em dashes (— or " -- ") per 1k words: <= 3 = 1, <= 6 = 0.5, else 0.',
      fix: 'Use full stops and commas. Heavy em-dash use is a strong generated-text tell.',
      example: '"Fast — and reliable — imports" -> "Imports finish in under 3 s."',
      run(doc) {
        const hits = matchLines(proseLines(doc), '—|\\s--\\s');
        const density = per1k(hits.length, doc.words);
        const earned = tierMax(density, [[3, 1], [6, 0.5]]);
        const findings = earned < 1 ? hits.slice(0, 5).map((h) => ({ ruleId: 'slop.em-dash', message: 'Em dash.', line: h.line, evidence: excerpt(h.text, h.index), rewrite: h.text.replace(/\s*(?:—|\s--\s)\s*/g, '. ').replace(/\.\s+([a-z])/g, (_, c) => `. ${c.toUpperCase()}`) })) : [];
        return { earned, detail: `${hits.length} em dashes, ${round1(density)}/1k words`, data: { count: hits.length, density: round1(density) }, findings };
      },
    },
    {
      id: 'slop.triplets',
      label: 'Triplet lists',
      points: 1,
      rule: '"X, Y, and Z" triplets per 1k words: <= 4 = 1, <= 8 = 0.5, else 0.',
      fix: 'Generated prose loves threes. Keep the one item that matters, or make it a real list.',
      example: '"fast, reliable, and scalable" -> "p95 < 300 ms"',
      run(doc) {
        const lines = doc.content.filter((l) => l.kind === 'prose' || l.kind === 'quote' || l.kind === 'list');
        const hits = matchLines(lines, '[\\p{L}-]+, [\\p{L}-]+(?: [\\p{L}-]+)?,? (?:and|or) [\\p{L}-]+', true);
        const density = per1k(hits.length, doc.words);
        const earned = tierMax(density, [[4, 1], [8, 0.5]]);
        const findings = earned < 1 ? hits.slice(0, 5).map((h) => ({ ruleId: 'slop.triplets', message: `Triplet: "${h.match}".`, line: h.line, evidence: excerpt(h.text, h.index), rewrite: 'Keep the one adjective you can measure, and give it a number.' })) : [];
        return { earned, detail: `${hits.length} triplets`, data: { count: hits.length, density: round1(density) }, findings };
      },
    },
    {
      id: 'slop.hedging',
      label: 'Hedging',
      points: 1,
      rule: 'Hedges (potentially, arguably, may help, aims to, in many cases, ...) per 1k words: <= 3 = 1, <= 8 = 0.5, else 0.',
      fix: 'Commit, quantify, or move the uncertainty to Open Questions.',
      example: '"This could potentially help reduce churn" -> "We expect churn in segment X to fall from 4% to 3% (assumption A2)."',
      run(doc) {
        const findings = [];
        for (const h0 of HEDGES) {
          for (const h of matchLines(proseLines(doc), h0.pattern, true)) {
            findings.push({ ruleId: 'slop.hedging', message: `Hedge: "${h.match}". ${h0.hint ?? ''}`.trim(), line: h.line, evidence: excerpt(h.text, h.index), rewrite: rewriteTerm(sentenceAt(h.text, h.index), h0.pattern, h0.replace), term: h.match });
          }
        }
        findings.sort((a, b) => a.line - b.line);
        const density = per1k(findings.length, doc.words);
        const earned = tierMax(density, [[3, 1], [8, 0.5]]);
        return { earned, detail: `${findings.length} hedges`, data: { count: findings.length, density: round1(density) }, findings: earned < 1 ? findings : [] };
      },
    },
    {
      id: 'slop.filler-openers',
      label: 'Filler openers',
      points: 1,
      rule: `Sentences opening with ${FILLER_OPENERS.slice(0, 5).join(', ')}, ...: <= 1 = 1, <= 3 = 0.5, else 0.`,
      fix: 'Delete the connective; the sentence works without it.',
      example: '"Additionally, users can export" -> "Users can export"',
      run(doc) {
        const re = new RegExp(`^(?:${FILLER_OPENERS.join('|')}),?\\s`, 'u');
        const hits = doc.sentences.filter((s) => re.test(s.text));
        const earned = hits.length <= 1 ? 1 : hits.length <= 3 ? 0.5 : 0;
        const findings = earned < 1 ? hits.map((s) => ({ ruleId: 'slop.filler-openers', message: `Filler opener "${s.text.split(/[\s,]/)[0]}".`, line: s.line, evidence: excerpt(s.text), rewrite: s.text.replace(re, '').replace(/^./, (c) => c.toUpperCase()) })) : [];
        return { earned, data: { count: hits.length }, findings };
      },
    },
  ],
};
