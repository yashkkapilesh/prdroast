import { findSections, sectionLines, wordsIn, anyLine, matchLines, excerpt, missing, HAS_DIGIT } from './helpers.js';
import { ROLE_WORDS } from '../lexicon.js';

const HEADING = '\\b(?:problem|why|background|context|motivation|pain|opportunity|challenge)';
const SOLUTION_FIRST = "^(?:we (?:will|want to|plan to|are going to) (?:build|launch|create|introduce|add|ship)|this (?:feature|product|prd|initiative|project) (?:will|introduces|adds|aims)|the solution|our solution|introduc(?:e|ing) (?:a|an|the)|build(?:ing)? (?:a|an))";

/**
 * Lines that describe the problem: the problem section, or the first ~150 words as a fallback.
 * @param {import('../parse.js').Doc} doc
 */
function problemLines(doc) {
  const secs = findSections(doc, HEADING);
  if (secs.length) return { lines: sectionLines(doc, secs), found: true, title: secs[0].title, line: secs[0].line };
  const out = [];
  let w = 0;
  for (const l of doc.content) {
    if (l.kind === 'heading') continue;
    out.push(l);
    w += wordsIn([l]);
    if (w > 150) break;
  }
  return { lines: out, found: false, title: '', line: null };
}

/** @type {import('./helpers.js').Dimension} */
export default {
  id: 'problem',
  name: 'Problem clarity',
  short: 'Problem',
  weight: 10,
  description: 'Is there a specific problem, for a specific user, with a cost, described before any solution?',
  checks: [
    {
      id: 'problem.section',
      label: 'Problem section',
      points: 3,
      rule: 'A heading matching problem/why/background/context/motivation with >= 40 words of body = 3; a thinner section = 1.5; none = 0.',
      fix: 'Add a "Problem" section that states who hurts, when, and what it costs, before any solution.',
      example: '## Problem\nFinance admins at 50-500 seat companies re-key supplier invoices by hand. Each month-end close takes 2.5 days, 40% of it on manual entry (ops survey, n=38).',
      run(doc) {
        const p = problemLines(doc);
        if (!p.found) return { earned: 0, findings: [missing('problem.section', 'No Problem / Why / Background section. Readers meet the solution before the pain.')] };
        const w = wordsIn(p.lines);
        if (w >= 40) return { earned: 3, detail: `"${p.title}" section, ${w} words` };
        return {
          earned: 1.5,
          detail: `"${p.title}" has only ${w} words`,
          findings: [{ ruleId: 'problem.section', message: `The "${p.title}" section is ${w} words: too thin to explain a real problem.`, line: p.line, evidence: p.title }],
        };
      },
    },
    {
      id: 'problem.who',
      label: 'Names who has the problem',
      points: 2,
      rule: 'The problem text names a specific role (admin, merchant, nurse, ...) = 2; only generic "users"/"customers" = 1; nobody = 0.',
      fix: 'Name the person who feels the pain, with a qualifier (segment, size, context).',
      example: 'Support agents handling more than 40 tickets a day ...',
      run(doc) {
        const p = problemLines(doc);
        const hit = matchLines(p.lines, ROLE_WORDS, true);
        const specific = hit.find((h) => !/^(?:users?|customers?|people|teams?)$/i.test(h.match));
        if (specific) return { earned: 2, detail: `mentions "${specific.match}"` };
        if (hit.length) {
          return {
            earned: 1,
            detail: 'only generic "users"/"customers"',
            findings: [{ ruleId: 'problem.who', message: `The problem only mentions generic "${hit[0].match}". Which users?`, line: hit[0].line, evidence: excerpt(hit[0].text, hit[0].index) }],
          };
        }
        return { earned: 0, findings: [missing('problem.who', 'The problem statement never says who has the problem.')] };
      },
    },
    {
      id: 'problem.quantified',
      label: 'Quantifies the cost',
      points: 2,
      rule: 'The problem text contains at least one number (time, money, frequency, share) = 2; otherwise 0.',
      fix: 'Put a number on the pain: hours lost, tickets per week, revenue at risk, drop-off rate.',
      example: '... 31% of trial users abandon setup at the CSV import step (Mixpanel, last 90 days).',
      run(doc) {
        const p = problemLines(doc);
        const l = p.lines.find((x) => HAS_DIGIT.test(x.text));
        if (l) return { earned: 2, detail: `line ${l.n} has a number` };
        return { earned: 0, findings: [missing('problem.quantified', 'The problem has no numbers: no cost, frequency, or size of pain.')] };
      },
    },
    {
      id: 'problem.not-solution',
      label: 'Problem before solution',
      points: 2,
      rule: 'The first two sentences of the problem text do not open with solution language ("we will build", "this feature will") = 2; otherwise 0.',
      fix: 'Lead with the user pain; move "we will build X" to the Solution section.',
      example: 'Problem: "Admins cannot see who changed a permission" (not "We will build an audit log").',
      run(doc) {
        const p = problemLines(doc);
        const firstLines = new Set(p.lines.map((l) => l.n));
        const first = doc.sentences.filter((s) => firstLines.has(s.line)).slice(0, 2);
        const bad = first.find((s) => new RegExp(SOLUTION_FIRST, 'i').test(s.text));
        if (!bad) return { earned: 2 };
        return {
          earned: 0,
          findings: [{ ruleId: 'problem.not-solution', message: 'The problem statement opens with the solution.', line: bad.line, evidence: excerpt(bad.text), rewrite: 'Start with the pain: "[Role] cannot [job] because [cause], costing [number]."' }],
        };
      },
    },
    {
      id: 'problem.current-state',
      label: 'Describes current state',
      points: 1,
      rule: 'Mentions how things work today (today, currently, workaround, manually, existing) = 1.',
      fix: 'Describe today\'s workaround so the reader can judge the improvement.',
      example: 'Today, agents copy order IDs from Shopify into a spreadsheet by hand.',
      run(doc) {
        const p = problemLines(doc);
        if (anyLine(p.lines, '\\b(?:today|currently|at present|workaround|manual(?:ly)?|as-is|existing|right now|spreadsheet)\\b')) return { earned: 1 };
        return { earned: 0, findings: [missing('problem.current-state', 'No description of how users cope today.')] };
      },
    },
  ],
};
