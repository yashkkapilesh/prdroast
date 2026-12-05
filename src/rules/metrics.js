import { findSections, sectionLines, matchLines, anyLine, tier, excerpt, missing, HAS_DIGIT } from './helpers.js';
import { VANITY_METRICS } from '../lexicon.js';

const HEADING = '\\b(?:success|metrics?|kpis?|goals?|okrs?|measur\\w*|outcomes?|objectives?|north star)\\b';
const BASELINE = '\\b(?:baseline|from \\$?\\d[\\d.,]*\\s?%?\\s*(?:to|->|→)|currently(?: at)? \\$?\\d|today(?: is|:)? \\$?\\d|vs\\.? \\$?\\d|compared (?:to|with)|up from|down from|was \\$?\\d)|(?:\\d\\s?%?\\s*(?:->|→)\\s*\\d)';
const TIMEFRAME =
  '\\b(?:within \\d+|in (?:the first )?\\d+ (?:days?|weeks?|months?|quarters?)|by (?:the )?(?:end of |EO)?(?:Q[1-4]|H[12]|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|20\\d\\d|launch|GA|week \\d+)|\\d+[- ]days?|per (?:day|week|month|quarter)|(?:weekly|monthly|quarterly|daily)|\\d+d\\b|Q[1-4] ?20\\d\\d|after launch|post[- ]launch)';
const GUARDRAIL = '\\b(?:guardrails?|counter[- ]?metrics?|must not (?:drop|increase|regress|exceed|fall)|without (?:increasing|reducing|hurting|degrading)|no (?:regression|increase|drop) in|do(?:es)? not (?:degrade|regress|increase)|stays? (?:below|above|under|flat)|(?:holds?|remains?) (?:flat|steady|below|above))\\b';

/**
 * Lines that state metrics: the metrics section, else any line mentioning a metric keyword.
 * @param {import('../parse.js').Doc} doc
 */
function metricLines(doc) {
  const secs = findSections(doc, HEADING);
  const lines = secs.length ? sectionLines(doc, secs) : doc.content.filter((l) => /\b(?:metric|kpi|success|goal|target)\b/i.test(l.text));
  return { secs, lines: lines.filter((l) => l.kind !== 'heading') };
}

/** @type {import('./helpers.js').Dimension} */
export default {
  id: 'metrics',
  name: 'Measurable success metrics',
  short: 'Metrics',
  weight: 12,
  description: 'Are success metrics numeric, with baselines, targets, timeframes and guardrails?',
  checks: [
    {
      id: 'metrics.section',
      label: 'Success metrics section',
      points: 2,
      rule: 'A heading matching success/metrics/KPI/goals/OKR/outcomes = 2; otherwise 0.',
      fix: 'Add a "Success metrics" section with one primary metric and 1-3 guardrails.',
      example: '## Success metrics\n- Primary: invoice entry time per invoice drops from 4.1 min to < 1 min (median) within 60 days of GA.',
      run(doc) {
        const { secs } = metricLines(doc);
        if (secs.length) return { earned: 2, detail: `"${secs[0].title}"` };
        return { earned: 0, findings: [missing('metrics.section', 'No Success Metrics / Goals section. Nobody will know if this worked.')] };
      },
    },
    {
      id: 'metrics.numeric-targets',
      label: 'Numeric targets',
      points: 3,
      rule: 'Metric lines containing a number. >= 2 = 3, 1 = 1.5, 0 = 0.',
      fix: 'Every metric needs a target number. "Increase activation" -> "Activation from 22% to 30%".',
      example: 'Activation (first invoice imported within 7 days of signup): 22% -> 30%.',
      run(doc) {
        const { lines } = metricLines(doc);
        const numeric = lines.filter((l) => HAS_DIGIT.test(l.text));
        const earned = tier(numeric.length, [[2, 3], [1, 1.5]]);
        if (earned === 3) return { earned, detail: `${numeric.length} numeric metric lines` };
        const vague = lines.find((l) => !HAS_DIGIT.test(l.text) && l.text.length > 10);
        return {
          earned,
          detail: `${numeric.length} numeric metric lines`,
          findings: [vague ? { ruleId: 'metrics.numeric-targets', message: 'Metric with no number: not a metric, a wish.', line: vague.n, evidence: excerpt(vague.text), rewrite: '[Metric name]: [baseline] -> [target] by [date], measured in [source].' } : missing('metrics.numeric-targets', 'No metric has a numeric target.')],
        };
      },
    },
    {
      id: 'metrics.baseline',
      label: 'Baselines',
      points: 2,
      rule: 'States a baseline (baseline, "from X to Y", "currently X", "X -> Y") = 2.',
      fix: 'Give the current value so the target means something.',
      example: 'Median time-to-first-invoice: 3.2 days today -> under 1 day.',
      run(doc) {
        const { lines } = metricLines(doc);
        if (anyLine(lines, BASELINE) || anyLine(doc.content, '\\bbaseline\\b')) return { earned: 2 };
        return { earned: 0, findings: [missing('metrics.baseline', 'No baselines: targets have nothing to be compared to.')] };
      },
    },
    {
      id: 'metrics.timeframe',
      label: 'Timeframes',
      points: 2,
      rule: 'Metrics carry a timeframe (within 30 days, by Q3, weekly, 90-day) = 2.',
      fix: 'Say when you will measure: "within 60 days of GA", "by end of Q2".',
      example: '... measured 30 and 90 days after GA.',
      run(doc) {
        const { lines } = metricLines(doc);
        if (anyLine(lines, TIMEFRAME)) return { earned: 2 };
        return { earned: 0, findings: [missing('metrics.timeframe', 'Metrics have no timeframe: "eventually" is not a date.')] };
      },
    },
    {
      id: 'metrics.guardrail',
      label: 'Guardrail metric',
      points: 1,
      rule: 'Names a guardrail / counter-metric ("must not increase", "without hurting") = 1.',
      fix: 'Add a guardrail so the team cannot win the metric by breaking something else.',
      example: 'Guardrail: support tickets tagged "import" must not increase above 30/week.',
      run(doc) {
        if (anyLine(doc.content, GUARDRAIL)) return { earned: 1 };
        return { earned: 0, findings: [missing('metrics.guardrail', 'No guardrail metric.')] };
      },
    },
    {
      id: 'metrics.vanity',
      label: 'Vanity / unmeasurable metrics',
      points: -4,
      rule: '-1 per vanity phrase ("users love it", "increase engagement", "delight users") on a line with no number (max -4).',
      fix: 'Rewrite each vanity phrase as metric + baseline + target + timeframe.',
      example: '"Users love it" -> "CSAT >= 4.5/5 (baseline 3.9) from >= 200 responses within 30 days of GA".',
      run(doc) {
        const findings = [];
        for (const v of VANITY_METRICS) {
          for (const h of matchLines(doc.content, v.pattern, true)) {
            if (HAS_DIGIT.test(h.text)) continue;
            findings.push({ ruleId: 'metrics.vanity', message: `Vanity metric: "${h.match}" cannot be measured as written.`, line: h.line, evidence: excerpt(h.text, h.index), rewrite: v.rewrite, term: h.match });
          }
        }
        findings.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
        return { earned: -Math.min(4, findings.length), findings, data: { count: findings.length, first: findings[0]?.term ?? null } };
      },
    },
  ],
};
