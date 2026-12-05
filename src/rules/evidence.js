import { matchLines, tier, excerpt, missing, HAS_DIGIT, CITATION } from './helpers.js';
import { UNSUPPORTED_CLAIMS } from '../lexicon.js';

const DATA_POINT =
  '(?:[$€£]\\s?\\d[\\d,.]*\\s?[kmb]?|\\b\\d[\\d,.]*\\s?(?:%|percent|pp\\b|x\\b|users?|customers?|accounts?|tickets?|interviews?|respondents?|sessions?|orders?|requests?|hours?|hrs?|minutes?|mins?|days?|weeks?|seats?|calls?|companies|teams?|admins?|merchants?|signups?|visits?|transactions?|invoices?|errors?|complaints?|NPS|ms\\b|s\\b)|\\bn\\s?=\\s?\\d+)';
const SOURCE =
  "(?:https?://|\\[\\d+\\]|\\[\\^|\\bsources?:\\s*(?!TBD|TBC|\\?)\\S|\\bsourced? from\\b|\\baccording to\\b|\\bdata from\\b|\\bper (?:the )?\\w+ (?:report|survey|dashboard|study|analysis)|\\bn\\s?=\\s?\\d+|\\b(?:zendesk|intercom|mixpanel|amplitude|looker|tableau|salesforce|hotjar|fullstory|gong|jira|datadog|google analytics|ga4|snowflake|bigquery|metabase|pendo|heap)\\b|\\bdashboard\\b|\\bappendix\\b)";
const RESEARCH =
  '\\b(?:interview(?:s|ed)?|survey(?:s|ed)?|usability (?:test|study|session)s?|user research|customer (?:calls?|feedback|advisory)|support tickets?|NPS (?:comments|verbatims)|session recordings?|win/loss|churn (?:survey|interviews?)|diary stud(?:y|ies)|field stud(?:y|ies)|focus groups?|verbatims?)\\b';

/** @type {import('./helpers.js').Dimension} */
export default {
  id: 'evidence',
  name: 'Evidence & sources',
  short: 'Evidence',
  weight: 8,
  description: 'Are claims backed by data, research and cited sources rather than vibes?',
  checks: [
    {
      id: 'evidence.data-points',
      label: 'Quantitative data points',
      points: 4,
      rule: 'Counts numbers with units (%, users, tickets, $, hours, n=). >= 6 = 4, 3-5 = 3, 1-2 = 1.5, 0 = 0.',
      fix: 'Back the problem and the bet with data: volumes, rates, costs, sample sizes.',
      example: '412 support tickets in Q3 mention "export" (Zendesk tag export-fail).',
      run(doc) {
        const hits = matchLines(doc.content, DATA_POINT);
        const earned = tier(hits.length, [[6, 4], [3, 3], [1, 1.5]]);
        const data = { count: hits.length };
        if (earned === 4) return { earned, data, detail: `${hits.length} data points` };
        return { earned, data, detail: `${hits.length} data points`, findings: [missing('evidence.data-points', `Only ${hits.length} quantitative data point${hits.length === 1 ? '' : 's'} in the whole document.`)] };
      },
    },
    {
      id: 'evidence.sources',
      label: 'Cited sources',
      points: 3,
      rule: 'Links, footnotes, "source:", n=, or named analytics tools. >= 3 = 3, 1-2 = 1.5, 0 = 0.',
      fix: 'Cite where each number came from: a link, a dashboard name, a survey with n=.',
      example: 'Source: Looker "Activation funnel" dashboard, Aug-Oct 2026.',
      run(doc) {
        const hits = matchLines(doc.content, SOURCE);
        const lines = new Set(hits.map((h) => h.line));
        const earned = tier(lines.size, [[3, 3], [1, 1.5]]);
        if (earned === 3) return { earned, detail: `${lines.size} lines cite a source` };
        return { earned, detail: `${lines.size} lines cite a source`, findings: [missing('evidence.sources', lines.size ? `Only ${lines.size} cited source${lines.size === 1 ? '' : 's'}.` : 'No sources cited: no links, dashboards, or sample sizes.')] };
      },
    },
    {
      id: 'evidence.research',
      label: 'User research',
      points: 3,
      rule: 'Mentions primary research (interviews, surveys, usability tests, support tickets, recordings). 2+ distinct kinds = 3, 1 = 2, 0 = 0.',
      fix: 'Reference the research behind the bet, even if it is five customer calls.',
      example: 'In 9 of 12 churn interviews, admins named "manual invoice entry" as a top-3 pain.',
      run(doc) {
        const hits = matchLines(doc.content, RESEARCH);
        const kinds = new Set(hits.map((h) => h.match.toLowerCase().replace(/s$/, '').split(' ')[0]));
        const earned = tier(kinds.size, [[2, 3], [1, 2]]);
        if (earned === 3) return { earned, detail: `${kinds.size} research methods` };
        return { earned, detail: `${kinds.size} research methods`, findings: [missing('evidence.research', kinds.size ? 'Only one kind of user research is referenced.' : 'No user research referenced: no interviews, surveys, tickets, or tests.')] };
      },
    },
    {
      id: 'evidence.unsupported-claims',
      label: 'Unsupported claims',
      points: -3,
      rule: '-1 per claim like "users want", "studies show", "obviously" on a line with no number or citation (max -3).',
      fix: 'Replace each claim with the evidence, or move it to Assumptions to validate.',
      example: '"Users want dark mode" -> "Dark mode is the #2 request on our feedback board (318 votes)."',
      run(doc) {
        const findings = [];
        for (const pat of UNSUPPORTED_CLAIMS) {
          for (const h of matchLines(doc.content, pat, true)) {
            if (HAS_DIGIT.test(h.text) || CITATION.test(h.text)) continue;
            findings.push({ ruleId: 'evidence.unsupported-claims', message: `Unsupported claim: "${h.match}" with no data or source.`, line: h.line, evidence: excerpt(h.text, h.index), rewrite: `Replace "${h.match}" with the evidence (count, quote, link) or move it to Assumptions.` });
          }
        }
        findings.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
        return { earned: -Math.min(3, findings.length), findings, data: { count: findings.length } };
      },
    },
  ],
};
