import { findSections, matchLines, anyLine, tier, missing } from './helpers.js';

const HEADING = '\\b(?:risks?|assumptions?|dependenc(?:y|ies)|constraints?|concerns?|threats?|mitigations?)\\b';

/** @type {import('./helpers.js').Dimension} */
export default {
  id: 'risks',
  name: 'Risks, dependencies & assumptions',
  short: 'Risks',
  weight: 8,
  description: 'Are risks, dependencies and assumptions written down, with mitigations?',
  checks: [
    {
      id: 'risks.section',
      label: 'Risks section',
      points: 3,
      rule: 'A heading matching risks/assumptions/dependencies/constraints = 3.',
      fix: 'Add a "Risks & assumptions" section. A PRD with zero risks is a PRD nobody has thought about.',
      example: '## Risks\n| Risk | Likelihood | Mitigation |\n| Suppliers use non-standard date formats | High | Detect format per column; manual override |',
      run(doc) {
        const secs = findSections(doc, HEADING);
        if (secs.length) return { earned: 3, detail: `"${secs[0].title}"` };
        return { earned: 0, findings: [missing('risks.section', 'No Risks / Assumptions / Dependencies section.')] };
      },
    },
    {
      id: 'risks.mitigation',
      label: 'Mitigations',
      points: 3,
      rule: 'Mentions of mitigation/fallback/contingency/kill switch/rollback. >= 2 = 3, 1 = 1.5.',
      fix: 'Give every risk a mitigation or an early signal you will watch.',
      example: 'Mitigation: ship behind a flag; kill switch reverts to manual entry within 5 minutes.',
      run(doc) {
        const hits = matchLines(doc.content, '\\b(?:mitigat\\w+|fallback|fall back|contingenc\\w+|kill[- ]switch|roll ?back|plan b|workaround|we will (?:monitor|test|validate|watch)|early warning|tripwire)\\b');
        const earned = tier(hits.length, [[2, 3], [1, 1.5]]);
        if (earned === 3) return { earned, detail: `${hits.length} mitigations` };
        return { earned, findings: [missing('risks.mitigation', hits.length ? 'Only one mitigation for all listed risks.' : 'No mitigations or fallbacks anywhere.')] };
      },
    },
    {
      id: 'risks.dependencies',
      label: 'Dependencies',
      points: 2,
      rule: 'Names dependencies (depends on, blocked by, third-party, vendor, upstream, another team) = 2.',
      fix: 'List the teams, services and vendors this depends on, with an owner for each.',
      example: 'Depends on: Payments team exposing the /suppliers API by Oct 15 (owner: @dana).',
      run(doc) {
        if (anyLine(doc.content, '\\b(?:depend(?:s|ent|ency|encies)?(?: on)?|blocked by|blockers?|third[- ]party|vendors?|upstream|downstream|requires? (?:the )?[\\w-]+ team|integration with|external (?:api|service))\\b')) return { earned: 2 };
        return { earned: 0, findings: [missing('risks.dependencies', 'No dependencies named: no teams, services, or vendors.')] };
      },
    },
    {
      id: 'risks.assumptions',
      label: 'Assumptions',
      points: 2,
      rule: 'States assumptions or hypotheses (assume, we believe, hypothesis, bet, to validate) = 2.',
      fix: 'Write down what must be true for this to work, and how you will check it.',
      example: 'Assumption: 80% of supplier CSVs use one of 6 known layouts (validate with 50 sample files before build).',
      run(doc) {
        if (anyLine(doc.content, '\\b(?:assum(?:e|es|ed|ing|ption|ptions)|we believe|hypothes[ie]s|our bet|we bet|to (?:be )?validated?|riskiest)\\b')) return { earned: 2 };
        return { earned: 0, findings: [missing('risks.assumptions', 'No assumptions stated. Every PRD has them; this one hides them.')] };
      },
    },
  ],
};
