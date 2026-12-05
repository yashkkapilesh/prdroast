import { findSections, sectionLines, anyLine, tier, excerpt, missing, matchLines } from './helpers.js';

const HEADING = '\\b(?:open (?:questions?|issues?|items?)|unresolved|questions?|decisions?|decision log|FAQ|TBD|parking lot|unknowns)\\b';
const TBD = '\\b(?:TBD|TBC|TODO|FIXME|XXX)\\b|\\?{3,}';

/** @type {import('./helpers.js').Dimension} */
export default {
  id: 'questions',
  name: 'Open questions & decisions',
  short: 'Questions',
  weight: 5,
  description: 'Are unknowns tracked as owned questions, and decisions recorded with their trade-offs?',
  checks: [
    {
      id: 'questions.section',
      label: 'Open questions section',
      points: 4,
      rule: 'A heading matching open questions/decisions/FAQ/unknowns = 4.',
      fix: 'Add an "Open questions" section. Honest unknowns build more trust than false certainty.',
      example: '## Open questions\n| Question | Owner | Due |\n| Do we support multi-currency invoices in v1? | @sam | Nov 20 |',
      run(doc) {
        const secs = findSections(doc, HEADING);
        if (secs.length) return { earned: 4, detail: `"${secs[0].title}"` };
        return { earned: 0, findings: [missing('questions.section', 'No Open Questions section. Either everything is decided, or nothing is tracked.')] };
      },
    },
    {
      id: 'questions.items',
      label: 'Listed questions',
      points: 3,
      rule: 'Items in the questions section (list/table rows or lines ending in "?"). >= 2 = 3, 1 = 1.5.',
      fix: 'List each open question as its own item.',
      example: '- Should rejected rows be downloadable as a CSV?',
      run(doc) {
        const secs = findSections(doc, HEADING);
        if (!secs.length) return { earned: 0 };
        const items = sectionLines(doc, secs).filter((l) => l.kind === 'list' || (l.kind === 'table' && !/^question\b/i.test(l.text)) || /\?\s*$/.test(l.text));
        const earned = tier(items.length, [[2, 3], [1, 1.5]]);
        if (earned === 3) return { earned, detail: `${items.length} questions` };
        return { earned, findings: [{ ruleId: 'questions.items', message: 'The questions section lists fewer than 2 questions.', line: secs[0].line, evidence: secs[0].title }] };
      },
    },
    {
      id: 'questions.owners',
      label: 'Owners or due dates',
      points: 2,
      rule: 'Questions carry an owner or due date (owner, @handle, "by <date>", due, decided) = 2.',
      fix: 'Give each question an owner and a due date, or it will still be open at launch.',
      example: '- Multi-currency in v1? Owner: @sam, decide by Nov 20.',
      run(doc) {
        const secs = findSections(doc, HEADING);
        if (!secs.length) return { earned: 0 };
        if (anyLine(sectionLines(doc, secs), '\\b(?:owner|due|by (?:\\w+ )?\\d|decided|decision:|resolved|DRI)\\b|@[a-z][\\w-]+')) return { earned: 2 };
        return { earned: 0, findings: [{ ruleId: 'questions.owners', message: 'Open questions have no owners or due dates.', line: secs[0].line, evidence: secs[0].title }] };
      },
    },
    {
      id: 'questions.decision-log',
      label: 'Decisions & alternatives',
      points: 1,
      rule: 'Records a decision or alternatives considered (decided, we chose, trade-off, option A/B, rejected because) = 1.',
      fix: 'Record the main decision and the alternative you rejected, with one line of why.',
      example: 'Decision: build a CSV importer, not an email-forwarding parser (rejected: 3x effort, lower accuracy).',
      run(doc) {
        if (anyLine(doc.content, '\\b(?:decision log|decided|we chose|chosen|alternatives? (?:considered|rejected)|trade-?offs?|option [AB12]\\b|rejected (?:because|since)|instead of)\\b')) return { earned: 1 };
        return { earned: 0, findings: [missing('questions.decision-log', 'No decisions or alternatives recorded.')] };
      },
    },
    {
      id: 'questions.dangling-tbd',
      label: 'Dangling TBDs',
      points: -3,
      rule: '-1 per TBD/TODO/??? outside the open-questions section (max -3).',
      fix: 'Move each TBD into Open Questions with an owner, or resolve it.',
      example: '"Pricing: TBD" -> Open question: "Is import included in the Starter plan? Owner: @lee, by Dec 1."',
      run(doc) {
        const secs = findSections(doc, HEADING);
        const inQ = new Set(sectionLines(doc, secs).map((l) => l.n));
        const hits = matchLines(doc.content, TBD, true).filter((h) => !inQ.has(h.line));
        const findings = hits.map((h) => ({ ruleId: 'questions.dangling-tbd', message: `Untracked "${h.match}".`, line: h.line, evidence: excerpt(h.text, h.index), rewrite: 'Move to Open Questions: "[question]? Owner: @name, decide by [date]."' }));
        return { earned: -Math.min(3, hits.length), findings, data: { count: hits.length } };
      },
    },
  ],
};
