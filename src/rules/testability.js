import { findSections, sectionLines, matchLines, anyLine, tier, excerpt, missing, rewriteTerm, sentenceAt, round1, hasNumber } from './helpers.js';
import { VAGUE_ADJECTIVES } from '../lexicon.js';

const HEADING = '\\b(?:requirements?|user stor(?:y|ies)|acceptance|functional|specs?|specification|behaviou?rs?|capabilit(?:y|ies)|features?|stories)\\b';
const CONDITION = '\\b(?:when|if|given|unless|after|before|within|while|once|on)\\b';
const OBSERVABLE = '\\b(?:then|shall|must|will|returns?|displays?|shows?|sends?|rejects?|creates?|blocks?|logs?|redirects?|disables?|appears?|saves?|emails?|notif(?:y|ies)|prevents?|records?|lists?|exports?|imports?|marks?|validates?|highlights?|retries?|deletes?)\\b';
const NFR = '\\b(?:p9[059]|latency|response time|uptime|availability|throughput|load|concurren\\w+|WCAG|accessib\\w+|a11y|performance|SLA|SLO|RPO|RTO|GDPR|SOC ?2|encrypt\\w*|error rate|rate limit|memory|bundle size)\\b';

/**
 * Requirement lines: list items / prose inside requirement sections, else any shall/must/"As a" line.
 * @param {import('../parse.js').Doc} doc
 */
export function requirementLines(doc) {
  const secs = findSections(doc, HEADING);
  let lines = secs.length ? sectionLines(doc, secs) : [];
  lines = lines.filter((l) => l.kind !== 'heading' && l.text.split(/\s+/).length >= 4);
  if (!lines.length) lines = doc.content.filter((l) => /\b(?:shall|must)\b|\bas an? .{1,40}\bI want\b/i.test(l.text));
  return { secs, lines };
}

/**
 * Turn a vague requirement into a testable skeleton that keeps its wording.
 * @param {string} text
 */
export function testableRewrite(text) {
  const body = text
    .replace(/^(?:R|FR|NFR|REQ|US)-?\d+[:.)]?\s*/i, '')
    .replace(/\b(?:should|could|may|might|can|will)\b/i, 'shall')
    .replace(/[.!]+$/, '');
  const lower = body.charAt(0).toLowerCase() + body.slice(1);
  return `When [condition], ${lower} [measurable threshold, e.g. within 2 s / 100% of items].`;
}

/** @type {import('./helpers.js').Dimension} */
export default {
  id: 'testability',
  name: 'Requirements testability',
  short: 'Testable',
  weight: 12,
  description: 'Could QA write a test for every requirement without asking the PM a question?',
  checks: [
    {
      id: 'testability.section',
      label: 'Requirements section',
      points: 1,
      rule: 'A heading matching requirements/user stories/acceptance/functional/spec = 1.',
      fix: 'Add a "Requirements" section with numbered, testable statements.',
      example: '## Requirements\nR1. The importer shall reject files over 10 MB with error "File too large (max 10 MB)".',
      run(doc) {
        const { secs } = requirementLines(doc);
        if (secs.length) return { earned: 1, detail: `"${secs[0].title}"` };
        return { earned: 0, findings: [missing('testability.section', 'No Requirements / User Stories section.')] };
      },
    },
    {
      id: 'testability.acceptance-criteria',
      label: 'Acceptance criteria',
      points: 3,
      rule: '>= 3 Given/When/Then scenarios, or an Acceptance Criteria section with >= 3 items = 3; 1-2 scenarios or a thin AC section = 1.5; none = 0.',
      fix: 'Write acceptance criteria as Given/When/Then for the main flows.',
      example: 'Given a CSV with 3 rows missing "amount"\nWhen the admin clicks Import\nThen 3 rows are flagged and 0 invoices are created for them',
      run(doc) {
        const givens = matchLines(doc.content, '^(?:given|scenario)\\b').length;
        const thens = matchLines(doc.content, '\\bthen\\b').length;
        const gwt = Math.min(givens, thens);
        const acSecs = findSections(doc, '\\bacceptance\\b|\\bAC\\b');
        const acItems = acSecs.length ? sectionLines(doc, acSecs).filter((l) => l.kind === 'list' || l.kind === 'table').length : 0;
        const best = Math.max(gwt, acItems);
        const earned = tier(best, [[3, 3], [1, 1.5]]);
        const detail = `${gwt} Given/When/Then, ${acItems} AC items`;
        if (earned === 3) return { earned, detail };
        return { earned, detail, findings: [missing('testability.acceptance-criteria', best ? `Only ${best} acceptance criteria / scenarios.` : 'No acceptance criteria and no Given/When/Then scenarios.')] };
      },
    },
    {
      id: 'testability.ids',
      label: 'Requirement IDs',
      points: 1,
      rule: 'Requirements carry IDs (R1, FR-2, REQ-3, US-4, AC1) = 1.',
      fix: 'Number requirements so tickets, tests and reviews can refer to them.',
      example: 'R3, FR-12, US-4',
      run(doc) {
        if (anyLine(doc.content, '\\b(?:R|FR|NFR|REQ|US|AC|UR|SR)-?\\d{1,3}\\b')) return { earned: 1 };
        return { earned: 0, findings: [missing('testability.ids', 'Requirements have no IDs to reference in tickets and tests.')] };
      },
    },
    {
      id: 'testability.measurable',
      label: 'Measurable requirements',
      points: 3,
      rule: 'Share of requirement lines that contain a number, or a condition (when/if/within) plus an observable outcome (shows/rejects/sends). Score = 3 x share (needs >= 3 requirements for full credit).',
      fix: 'Rewrite each requirement as condition + observable outcome + number.',
      example: '"Import should be fast" -> "When a 5,000-row CSV is uploaded, the preview shall render within 3 s (p95)."',
      run(doc) {
        const { lines } = requirementLines(doc);
        if (!lines.length) return { earned: 0, findings: [missing('testability.measurable', 'No requirement statements found to test.')] };
        const measurable = lines.filter((l) => hasNumber(l.text) || (new RegExp(CONDITION, 'i').test(l.text) && new RegExp(OBSERVABLE, 'i').test(l.text)));
        const share = measurable.length / lines.length;
        const volume = Math.min(1, lines.length / 3);
        const earned = round1(3 * share * volume);
        const detail = `${measurable.length}/${lines.length} requirement lines are measurable`;
        if (earned >= 2.7) return { earned, detail, data: { measurable: measurable.length, total: lines.length } };
        const bad = lines.filter((l) => !measurable.includes(l)).slice(0, 3);
        return {
          earned,
          detail,
          data: { measurable: measurable.length, total: lines.length },
          findings: bad.map((l) => ({ ruleId: 'testability.measurable', message: 'Requirement has no condition, observable outcome, or number.', line: l.n, evidence: excerpt(l.text), rewrite: testableRewrite(l.text) })),
        };
      },
    },
    {
      id: 'testability.nfr',
      label: 'Non-functional requirements',
      points: 2,
      rule: 'At least one non-functional requirement (latency, availability, accessibility, security, load) with a number = 2; mentioned without a number = 1.',
      fix: 'Add numbered non-functional requirements: performance, availability, accessibility, security.',
      example: 'NFR1: Preview renders within 3 s (p95) for files up to 5,000 rows. NFR2: Meets WCAG 2.2 AA.',
      run(doc) {
        const hits = matchLines(doc.content, NFR, true);
        if (hits.some((h) => hasNumber(h.text))) return { earned: 2 };
        if (hits.length) return { earned: 1, findings: [{ ruleId: 'testability.nfr', message: `Non-functional requirement without a number: "${hits[0].match}".`, line: hits[0].line, evidence: excerpt(hits[0].text, hits[0].index), rewrite: 'p95 latency < [N] ms; availability >= 99.9%; WCAG 2.2 AA.' }] };
        return { earned: 0, findings: [missing('testability.nfr', 'No non-functional requirements (performance, availability, accessibility, security).')] };
      },
    },
    {
      id: 'testability.vague-adjectives',
      label: 'Vague adjectives in requirements',
      points: -3,
      rule: '-0.5 per vague adjective (fast, easy, intuitive, scalable, seamless, ...) on a requirement line with no number (max -3).',
      fix: 'Replace each adjective with the threshold a tester would check.',
      example: '"fast" -> "p95 < 300 ms"; "intuitive" -> "4 of 5 test users finish unaided".',
      run(doc) {
        const { lines } = requirementLines(doc);
        const findings = [];
        for (const v of VAGUE_ADJECTIVES) {
          for (const h of matchLines(lines, v.pattern, true)) {
            if (hasNumber(h.text)) continue;
            findings.push({ ruleId: 'testability.vague-adjectives', message: `Untestable adjective "${h.match}" in a requirement.`, line: h.line, evidence: excerpt(h.text, h.index), rewrite: rewriteTerm(sentenceAt(h.text, h.index), v.pattern, v.replace), term: h.match });
          }
        }
        findings.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
        return { earned: -Math.min(3, findings.length * 0.5), findings, data: { count: findings.length } };
      },
    },
    {
      id: 'testability.weak-modals',
      label: 'Weak modal verbs',
      points: -2,
      rule: '-0.5 per "should / may / could / might" in a requirement line (max -2). Use shall/must for obligations.',
      fix: 'Use "shall"/"must" for requirements; move "may/could" items to Open Questions or Later.',
      example: '"The user could filter by date" -> "The list shall support filtering by created date."',
      run(doc) {
        const { lines } = requirementLines(doc);
        const hits = matchLines(lines, '\\b(?:should|may|could|might)\\b', true);
        const findings = hits.slice(0, 6).map((h) => ({ ruleId: 'testability.weak-modals', message: `Weak modal "${h.match}" makes the obligation ambiguous.`, line: h.line, evidence: excerpt(h.text, h.index), rewrite: rewriteTerm(sentenceAt(h.text, h.index), '\\b(?:should|may|could|might)\\b', 'shall') }));
        return { earned: -Math.min(2, hits.length * 0.5), findings, data: { count: hits.length } };
      },
    },
  ],
};
