import { findSections, sectionLines, matchLines, anyLine, excerpt, missing, HAS_DIGIT } from './helpers.js';
import { ROLE_WORDS } from '../lexicon.js';

const HEADING = '\\b(?:users?|personas?|audience|customers?|who|segments?|stakeholders?|actors?|target|ICP|jobs? to be done|JTBD)\\b';
const EVERYONE = "\\b(?:all (?:of our )?(?:users|customers|people|businesses|teams)|every(?:one| user| customer| business)|anyone|anybody|users of all (?:kinds|types|levels)|(?:users|customers) everywhere|the general public|any (?:user|customer|business))\\b";

/** @type {import('./helpers.js').Dimension} */
export default {
  id: 'persona',
  name: 'Target user / persona',
  short: 'Persona',
  weight: 8,
  description: 'Does the doc name a specific segment and the job they are trying to get done?',
  checks: [
    {
      id: 'persona.section',
      label: 'User / persona section',
      points: 3,
      rule: 'A heading matching users/persona/audience/customer/segment/target/JTBD = 3; otherwise 0.',
      fix: 'Add a "Target users" section naming the primary segment and any secondary ones.',
      example: '## Target users\nPrimary: finance admins at 50-500 seat companies on the Growth plan (about 2,100 accounts).',
      run(doc) {
        const secs = findSections(doc, HEADING);
        if (secs.length) return { earned: 3, detail: `"${secs[0].title}"` };
        return { earned: 0, findings: [missing('persona.section', 'No Users / Persona / Audience section.')] };
      },
    },
    {
      id: 'persona.specific',
      label: 'Specific segment',
      points: 3,
      rule: 'Persona text names a role AND qualifies it (a number, or a "who/that/with" clause) = 3; role only = 1.5; none = 0.',
      fix: 'Qualify the role: company size, plan, frequency, context, or count of accounts.',
      example: 'Ops managers at multi-location restaurants (3+ sites) who build weekly staff rotas.',
      run(doc) {
        const secs = findSections(doc, HEADING);
        const lines = secs.length ? sectionLines(doc, secs) : doc.content;
        const roles = matchLines(lines, ROLE_WORDS, true);
        if (!roles.length) return { earned: 0, findings: [missing('persona.specific', 'No concrete role is named anywhere as the target user.')] };
        const qualified = lines.find((l) => rx(ROLE_WORDS).test(l.text) && (HAS_DIGIT.test(l.text) || /\b(?:who|that|with|at|on the|using)\b/i.test(l.text)));
        if (secs.length && qualified) return { earned: 3, detail: `line ${qualified.n}` };
        return { earned: 1.5, findings: [{ ruleId: 'persona.specific', message: 'A role is named but never qualified (size, plan, context, count).', line: roles[0].line, evidence: excerpt(roles[0].text, roles[0].index) }] };
      },
    },
    {
      id: 'persona.jtbd',
      label: 'Job to be done',
      points: 2,
      rule: 'States the job: JTBD, "when I ... I want ... so I can", "as a ... I want ... so that", "needs to", "goal is" = 2.',
      fix: 'State the job in the user\'s words: "When [situation], I want to [motivation], so I can [outcome]."',
      example: 'When I close the books at month-end, I want supplier invoices already coded, so I can finish in one day.',
      run(doc) {
        if (anyLine(doc.content, '\\b(?:jobs? to be done|JTBD|when i\\b.{0,80}\\bi want|as an? .{1,60}\\bi (?:want|need)|so (?:that )?(?:i|they|we) can|needs? to\\b|their goal is|trying to)\\b')) return { earned: 2 };
        return { earned: 0, findings: [missing('persona.jtbd', 'The user\'s job / goal is never stated.')] };
      },
    },
    {
      id: 'persona.not-everyone',
      label: 'Not "everyone"',
      points: 2,
      rule: 'No "all users" / "everyone" / "anyone" as the target = 2; each occurrence costs 1.',
      fix: 'Pick a primary segment. "All users" means nobody is designing for anyone.',
      example: 'Primary: new workspace owners in their first 14 days. Secondary: invited members.',
      run(doc) {
        const hits = matchLines(doc.content, EVERYONE, true);
        const findings = hits.map((h) => ({ ruleId: 'persona.not-everyone', message: `Target audience is "${h.match}".`, line: h.line, evidence: excerpt(h.text, h.index), rewrite: `Replace "${h.match}" with a named segment, e.g. "admins at 50-500 seat accounts".` }));
        return { earned: Math.max(0, 2 - hits.length), findings, data: { count: hits.length } };
      },
    },
  ],
};

/** @param {string} s */
function rx(s) {
  return new RegExp(`\\b${s}\\b`, 'i');
}
