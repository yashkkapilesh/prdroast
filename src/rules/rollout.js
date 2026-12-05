import { findSections, sectionLines, anyLine, tier, missing, matchLines } from './helpers.js';

const HEADING = '\\b(?:roll-?out|launch|release|go[- ]to[- ]market|GTM|deployment|milestones?|timeline|plan|schedule|measurement)\\b';

const STAGED = [
  ['feature flag', '\\b(?:feature[- ]flags?|flagged|behind a flag|toggle)\\b'],
  ['beta', '\\b(?:beta|alpha|early access|preview)\\b'],
  ['canary / % rollout', '\\b(?:canary|\\d+\\s?% (?:of )?(?:users|accounts|traffic|workspaces|customers)|percent(?:age)? rollout|ramp(?:ed|ing)? (?:up|to))\\b'],
  ['pilot / dogfood', '\\b(?:pilot|dogfood\\w*|internal (?:launch|users|release|testing)|design partners?)\\b'],
  ['GA', '\\b(?:GA|general availability)\\b'],
  ['experiment', '\\b(?:a/b|ab test|experiment|holdout|control group)\\b'],
];

/** @type {import('./helpers.js').Dimension} */
export default {
  id: 'rollout',
  name: 'Rollout & measurement plan',
  short: 'Rollout',
  weight: 7,
  description: 'How does it ship, to whom first, and how will results be measured after launch?',
  checks: [
    {
      id: 'rollout.section',
      label: 'Rollout section',
      points: 3,
      rule: 'A heading matching rollout/launch/release/GTM/milestones/timeline = 3.',
      fix: 'Add a "Rollout" section: who gets it first, in what stages, and what gates each stage.',
      example: '## Rollout\n1. Internal (week 1)  2. 10 design partners (weeks 2-3)  3. 25% of Growth plan  4. GA',
      run(doc) {
        const secs = findSections(doc, HEADING);
        if (secs.length) return { earned: 3, detail: `"${secs[0].title}"` };
        return { earned: 0, findings: [missing('rollout.section', 'No Rollout / Launch plan.')] };
      },
    },
    {
      id: 'rollout.staged',
      label: 'Staged rollout',
      points: 3,
      rule: 'Distinct staging tools (feature flag, beta, % rollout, pilot, GA, experiment). >= 3 = 3, 2 = 2, 1 = 1.',
      fix: 'Stage the launch: flag, internal, beta / design partners, % ramp, GA.',
      example: 'Behind flag import_v2; internal week 1; 10% of accounts week 2; GA after 2 weeks with error rate < 1%.',
      run(doc) {
        const found = STAGED.filter(([, p]) => anyLine(doc.content, p)).map(([n]) => n);
        const earned = tier(found.length, [[3, 3], [2, 2], [1, 1]]);
        const detail = found.length ? found.join(', ') : 'big-bang launch';
        if (earned === 3) return { earned, detail };
        return { earned, detail, findings: [missing('rollout.staged', found.length ? `Rollout has only: ${found.join(', ')}.` : 'Big-bang launch: no flag, beta, or staged ramp.')] };
      },
    },
    {
      id: 'rollout.measurement',
      label: 'Post-launch measurement',
      points: 2,
      rule: 'Instrumentation / dashboards / events / readout mentions inside rollout, launch, metrics or analytics sections (or strong terms like "readout" anywhere). >= 2 = 2, 1 = 1.',
      fix: 'Say which events you will instrument, where the dashboard lives, and when the readout happens.',
      example: 'Events: import_started, import_completed, import_failed. Readout 30 days after GA.',
      run(doc) {
        const secs = findSections(doc, '\\b(?:roll-?out|launch|release|metrics?|success|analytics|measur\\w*|instrumentation|tracking|kpis?|goals?)\\b');
        const strong = '\\b(?:instrument\\w*|tracking plan|readout|review (?:at|after)|post[- ]launch|telemetry|holdout|we will (?:track|measure|monitor))\\b';
        const any = '\\b(?:dashboards?|instrument\\w*|track(?:ing|ed)?|events?|analytics|readout|review (?:at|after)|post[- ]launch|retro(?:spective)?|telemetry|monitor(?:ing)?|alerts?)\\b';
        const hits = secs.length ? matchLines(sectionLines(doc, secs), any) : matchLines(doc.content, strong);
        const earned = tier(hits.length, [[2, 2], [1, 1]]);
        if (earned === 2) return { earned };
        return { earned, findings: [missing('rollout.measurement', 'No instrumentation or post-launch readout plan.')] };
      },
    },
    {
      id: 'rollout.dates-owners',
      label: 'Dates & owners',
      points: 2,
      rule: 'Distinct date / owner markers (Q1-Q4, YYYY-MM, week N, sprint N, month names, owner, DRI, @handle). >= 2 = 2, 1 = 1.',
      fix: 'Attach dates and a named owner (DRI) to each milestone.',
      example: 'Beta: 2027-01-12 (DRI: @priya). GA: 2027-02-02.',
      run(doc) {
        const hits = matchLines(doc.content, '\\b(?:Q[1-4]\\b|H[12] 20\\d\\d|20\\d\\d-\\d\\d(?:-\\d\\d)?|week \\d+|sprint \\d+|(?:jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]* \\d{1,2}\\b|owner|DRI|accountable)\\b|@[a-z][\\w-]+');
        const distinct = new Set(hits.map((h) => h.match.toLowerCase()));
        const earned = tier(distinct.size, [[2, 2], [1, 1]]);
        if (earned === 2) return { earned };
        return { earned, findings: [missing('rollout.dates-owners', 'No dates or owners on the plan.')] };
      },
    },
  ],
};
