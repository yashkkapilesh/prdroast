import { findSections, sectionLines, matchLines, anyLine, excerpt, missing } from './helpers.js';

const IN_SCOPE = "\\b(?:scope|in[- ]scope|mvp|phase 1|v1|deliverables?|what we(?:[’']re| are) building|solution|proposal|proposed|features?)\\b";
const NON_GOALS = "\\b(?:non[- ]?goals?|out[- ]of[- ]scope|not in scope|won[’']?t|will not|exclusions?|not doing|anti[- ]goals?|explicitly not|later)\\b";
const UNBOUNDED = '\\b(?:etc\\.?|and (?:so on|more|much more)|among others|and the like|everything|all (?:the )?features|various|any (?:type|kind) of)';

/** @type {import('./helpers.js').Dimension} */
export default {
  id: 'scope',
  name: 'Scope & non-goals',
  short: 'Scope',
  weight: 9,
  description: 'Is it clear what ships, what explicitly does not, and what comes later?',
  checks: [
    {
      id: 'scope.in-scope',
      label: 'Scope / solution section',
      points: 3,
      rule: 'A heading matching scope/MVP/solution/proposal/features/v1 = 3; otherwise 0.',
      fix: 'Add a "Scope" section listing what v1 includes.',
      example: '## Scope (v1)\n- CSV upload up to 5,000 rows\n- Column mapping with saved templates',
      run(doc) {
        const secs = findSections(doc, IN_SCOPE).filter((s) => !new RegExp(NON_GOALS, 'i').test(s.title));
        if (secs.length) return { earned: 3, detail: `"${secs[0].title}"` };
        return { earned: 0, findings: [missing('scope.in-scope', 'No Scope / Solution section.')] };
      },
    },
    {
      id: 'scope.non-goals',
      label: 'Explicit non-goals',
      points: 4,
      rule: 'A Non-goals / Out-of-scope heading with >= 2 items = 4; with 1 item or only an inline mention = 2; none = 0.',
      fix: 'List what you are deliberately NOT doing. It prevents scope creep and answers half the review questions.',
      example: '## Non-goals\n- No PDF/OCR import in v1\n- No two-way sync with QuickBooks',
      run(doc) {
        const secs = findSections(doc, NON_GOALS);
        if (secs.length) {
          const items = sectionLines(doc, secs).filter((l) => l.kind === 'list' || l.kind === 'table' || l.kind === 'prose');
          if (items.length >= 2) return { earned: 4, detail: `${items.length} non-goal lines` };
          return { earned: 2, detail: 'non-goals section is thin', findings: [{ ruleId: 'scope.non-goals', message: 'Non-goals section has fewer than 2 items.', line: secs[0].line, evidence: secs[0].title }] };
        }
        const inline = matchLines(doc.content, "\\b(?:non[- ]goals?|out of scope|not in scope|we (?:will not|won[’']t))\\b", true);
        if (inline.length) return { earned: 2, findings: [{ ruleId: 'scope.non-goals', message: 'Non-goals are mentioned inline but not listed in their own section.', line: inline[0].line, evidence: excerpt(inline[0].text, inline[0].index) }] };
        return { earned: 0, findings: [missing('scope.non-goals', 'No non-goals. Everything is implicitly in scope.')] };
      },
    },
    {
      id: 'scope.phasing',
      label: 'Phasing',
      points: 2,
      rule: 'Mentions phases / v1 vs v2 / MVP / later / fast-follow = 2.',
      fix: 'Split must-haves from later: v1, v2, fast-follow.',
      example: 'Phase 2 (fast-follow): saved mapping templates shared across a workspace.',
      run(doc) {
        if (anyLine(doc.content, '\\b(?:phase \\d|phase (?:one|two)|v[12]\\b|mvp|fast[- ]follow|follow[- ]up release|later (?:phase|release|iteration)|future (?:work|iteration|phase)|milestone \\d)\\b')) return { earned: 2 };
        return { earned: 0, findings: [missing('scope.phasing', 'No phasing: no MVP, v1/v2, or fast-follow split.')] };
      },
    },
    {
      id: 'scope.explicit-cut',
      label: 'Something was cut',
      points: 1,
      rule: 'Shows a decision to cut or defer something (descoped, deferred, cut, "we will not") = 1.',
      fix: 'Show the trade-off: name one thing you deliberately cut and why.',
      example: 'Deferred: Excel (.xlsx) upload, because 92% of uploads in the beta were CSV.',
      run(doc) {
        if (anyLine(doc.content, "\\b(?:descoped|de-scoped|deferred|cut from|we (?:will not|won[’']t|are not|aren[’']t)|not (?:included|supported) in v1|excluded)\\b")) return { earned: 1 };
        return { earned: 0, findings: [missing('scope.explicit-cut', 'Nothing is shown as cut or deferred.')] };
      },
    },
    {
      id: 'scope.unbounded',
      label: 'Unbounded scope words',
      points: -2,
      rule: '-0.5 per "etc.", "and more", "various", "everything" (max -2).',
      fix: 'Finish the list. "etc." hides scope that someone will have to build.',
      example: '"Supports CSV, Excel, etc." -> "Supports CSV and TSV. Excel is a non-goal for v1."',
      run(doc) {
        const hits = matchLines(doc.content, UNBOUNDED, true);
        const findings = hits.map((h) => ({ ruleId: 'scope.unbounded', message: `Open-ended scope: "${h.match}".`, line: h.line, evidence: excerpt(h.text, h.index), rewrite: `Replace "${h.match}" with the complete list, and move the rest to Non-goals.` }));
        return { earned: -Math.min(2, hits.length * 0.5), findings, data: { count: hits.length } };
      },
    },
  ],
};
