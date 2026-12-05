import { findSections, matchLines, anyLine, tier, missing } from './helpers.js';

const HEADING = '\\b(?:edge[- ]cases?|errors?|error handling|failure(?: modes)?|unhappy|exceptions?|corner cases?|states|limits|what (?:can|could) go wrong)\\b';

/** Distinct unhappy-path concepts. Each entry: [name, pattern]. */
const UNHAPPY = [
  ['error', '\\berror(?:s| message| state)?\\b'],
  ['failure', '\\bfail(?:s|ed|ure|ures|ing)?\\b'],
  ['timeout', '\\btime(?:s|d)? ?out\\b|\\btimeouts?\\b'],
  ['offline', '\\boffline\\b|\\bno (?:network|connection|connectivity)\\b|\\bnetwork (?:loss|drop|error)'],
  ['retry', '\\bretr(?:y|ies|ied)\\b'],
  ['invalid', '\\binvalid\\b|\\bmalformed\\b|\\bcorrupt(?:ed)?\\b'],
  ['permission', '\\bpermissions?\\b|\\bunauthori[sz]ed\\b|\\bforbidden\\b|\\baccess denied\\b|\\b40[13]\\b'],
  ['rate-limit', '\\brate[- ]limit(?:s|ed|ing)?\\b|\\bthrottl\\w+'],
  ['duplicate', '\\bduplicates?\\b|\\bidempoten\\w+'],
  ['conflict', '\\bconflicts?\\b|\\bconcurren\\w+|\\brace condition'],
  ['partial', '\\bpartial(?:ly)?\\b'],
  ['rollback', '\\broll(?:s|ed)? ?back\\b|\\bundo\\b|\\brevert\\w*'],
  ['cancel', '\\bcancel(?:s|led|led|ation)?\\b|\\babort\\w*'],
  ['expiry', '\\bexpir(?:e|es|ed|y|ation)\\b'],
  ['quota', '\\bquotas?\\b|\\blimit (?:exceeded|reached)\\b|\\bover (?:the )?limit\\b'],
  ['missing-data', '\\bmissing\\b|\\bnull\\b|\\bblank\\b'],
  ['server-error', '\\b5\\d\\d\\b|\\boutage\\b|\\bdowntime\\b|\\bunavailable\\b'],
];

/** @type {import('./helpers.js').Dimension} */
export default {
  id: 'edge',
  name: 'Edge cases & unhappy paths',
  short: 'Edge cases',
  weight: 8,
  description: 'Does the spec cover errors, empty states, limits and failure modes, or only the happy path?',
  checks: [
    {
      id: 'edge.section',
      label: 'Edge case section',
      points: 3,
      rule: 'A heading matching edge cases/errors/failure modes/unhappy paths/limits = 3.',
      fix: 'Add an "Edge cases & errors" section. Engineers will find these cases anyway, later and more expensively.',
      example: '## Edge cases\n| Case | Behaviour |\n| File > 10 MB | Reject with "File too large (max 10 MB)" |',
      run(doc) {
        const secs = findSections(doc, HEADING);
        if (secs.length) return { earned: 3, detail: `"${secs[0].title}"` };
        return { earned: 0, findings: [missing('edge.section', 'No Edge Cases / Error Handling section. Happy path only.')] };
      },
    },
    {
      id: 'edge.unhappy-paths',
      label: 'Unhappy-path coverage',
      points: 3,
      rule: `Distinct failure concepts mentioned (of ${UNHAPPY.length}: error, timeout, offline, retry, invalid, permission, rate limit, duplicate, conflict, partial, rollback, cancel, expiry, quota, missing data, outage). >= 6 = 3, 3-5 = 2, 1-2 = 1.`,
      fix: 'Walk the flow and ask at each step: invalid input? no permission? timeout? duplicate? partial failure?',
      example: 'If the upload times out after 30 s, show "Upload interrupted" with Retry; no partial invoices are created.',
      run(doc) {
        const found = UNHAPPY.filter(([, p]) => anyLine(doc.content, p)).map(([n]) => n);
        const earned = tier(found.length, [[6, 3], [3, 2], [1, 1]]);
        const detail = found.length ? `covers: ${found.join(', ')}` : 'no failure modes mentioned';
        if (earned === 3) return { earned, detail, data: { found } };
        return { earned, detail, data: { found }, findings: [missing('edge.unhappy-paths', found.length ? `Only ${found.length} kind${found.length === 1 ? '' : 's'} of failure considered (${found.join(', ')}).` : 'No failure modes considered: no errors, timeouts, permissions, or invalid input.')] };
      },
    },
    {
      id: 'edge.empty-loading',
      label: 'Empty / loading / first-run states',
      points: 2,
      rule: 'Mentions empty, zero, loading, skeleton, no-results or first-run states = 2.',
      fix: 'Specify empty, loading and first-run states for every new screen.',
      example: 'Empty state: "No imports yet" with a sample CSV download link.',
      run(doc) {
        if (anyLine(doc.content, '\\b(?:empty[- ]state|zero[- ]state|empty (?:list|screen|view|table|result)|loading|skeleton|spinner|no results|first[- ](?:time|run|use)|onboarding state|placeholder)\\b')) return { earned: 2 };
        return { earned: 0, findings: [missing('edge.empty-loading', 'No empty, loading, or first-run states specified.')] };
      },
    },
    {
      id: 'edge.limits',
      label: 'Numeric limits',
      points: 2,
      rule: 'States numeric limits (max/min/up to/at most/limit + number) = 2; one limit = 1.',
      fix: 'Put numbers on the boundaries: max file size, max rows, max items, min length.',
      example: 'Max 5,000 rows and 10 MB per file; at most 3 concurrent imports per workspace.',
      run(doc) {
        const hits = matchLines(doc.content, '\\b(?:max(?:imum)?|min(?:imum)?|limit(?:ed)?(?: to)?|up to|at most|at least|no more than|cap(?:ped)?(?: at)?|exceed(?:s|ing)?)\\b[^.\\n]{0,30}\\d');
        const earned = tier(hits.length, [[2, 2], [1, 1]]);
        if (earned === 2) return { earned, detail: `${hits.length} numeric limits` };
        return { earned, findings: [missing('edge.limits', hits.length ? 'Only one numeric limit is stated.' : 'No numeric limits (max size, max items, rate limits).')] };
      },
    },
  ],
};
