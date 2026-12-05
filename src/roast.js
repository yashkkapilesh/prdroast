// Deterministic roast generator. Lines are templates filled with real findings and counts.
// Roast the document, never the person: templates only ever describe the text.
import { checkOf, hash } from './score.js';

/** @typedef {'mild'|'medium'|'hot'} Spice */
export const SPICES = /** @type {const} */ (['mild', 'medium', 'hot']);

/**
 * Templates: fact id -> spice -> candidate lines. {placeholders} are filled from fact data.
 * @type {Record<string, Record<Spice, string[]>>}
 */
export const TEMPLATES = {
  buzzword: {
    mild: ["'{term}' appears {count} times. Once would have been plenty.", "The word '{term}' shows up {count} times; a number would say more."],
    medium: ["'{term}' appears {count} times. The thesaurus would like a word.", "{count} uses of '{term}'. That's not a spec, it's a vibe."],
    hot: ["'{term}' x{count}. This reads like a press release wearing a PRD costume.", "{count} rounds of '{term}'. Somewhere a buzzword bingo card just hit full house."],
  },
  vanity: {
    mild: ["Success is defined as '{phrase}'. Lovely sentiment; impossible to measure."],
    medium: ["Success is defined as '{phrase}'. So is a birthday party."],
    hot: ["Success metric: '{phrase}'. Bold move, shipping a feeling to production."],
  },
  'no-metrics': {
    mild: ["There's no success metrics section yet, so 'done' is a matter of opinion."],
    medium: ['No success metrics. The plan is to ship it and squint at a dashboard.'],
    hot: ['No success metrics. It will be judged a success the way horoscopes are accurate.'],
  },
  'no-non-goals': {
    mild: ['No non-goals listed, so everything is quietly in scope.'],
    medium: ['No non-goals. Everything is in scope, which means nothing is.'],
    hot: ["Zero non-goals. Scope creep wasn't sneaking in; it got a calendar invite."],
  },
  'no-ac': {
    mild: ["No acceptance criteria yet, so QA will have to guess what 'done' means."],
    medium: ['No acceptance criteria. QA will be testing against vibes.'],
    hot: ["No acceptance criteria. 'Done' will be defined as 'merged on a Friday'."],
  },
  'long-sentence': {
    mild: ['Line {line} has a {words}-word sentence. A full stop or two would help.'],
    medium: ['Line {line} is a {words}-word sentence. Readers left around word 25.'],
    hot: ["Line {line}: a {words}-word sentence. That's not a requirement, that's a hostage situation."],
  },
  'em-dash': {
    mild: ['{count} em dashes. Commas and full stops would like a turn.'],
    medium: ['{count} em dashes. The punctuation is working harder than the requirements.'],
    hot: ['{count} em dashes. The dash-to-substance ratio of a generated LinkedIn post.'],
  },
  'no-edge': {
    mild: ['Only the happy path is covered so far. Errors happen; the spec should say what then.'],
    medium: ["Happy path only. Hope nobody's Wi-Fi ever drops."],
    hot: ['Edge cases: none. This spec lives in a world without timeouts, typos, or Mondays.'],
  },
  'no-risks': {
    mild: ['No risks listed. Every plan has some, and writing them down is a strength.'],
    medium: ['Zero risks identified. Bold strategy.'],
    hot: ['No risks listed. Not because there are none; because nobody looked.'],
  },
  unsupported: {
    mild: ["'{quote}' is stated without a source. One number would make it land."],
    medium: ["'{quote}'. Citation needed."],
    hot: ["'{quote}'. Source: vibes."],
  },
  'all-users': {
    mild: ["The target user is '{quote}'. Narrowing it down will sharpen every decision."],
    medium: ["Target audience: '{quote}'. Designing for everyone means designing for no one."],
    hot: ["Target user: '{quote}'. Including, apparently, people who will never open the app."],
  },
  tbd: {
    mild: ['{count} TBDs are scattered through the doc without owners.'],
    medium: ['{count} TBDs and not one owner. TBD is not a plan.'],
    hot: ['{count} TBDs. At this point it is a to-do list with a title.'],
  },
  hedges: {
    mild: ['{count} hedges. Committing would read stronger.'],
    medium: ['{count} hedges. This PRD could potentially, arguably, perhaps commit to something.'],
    hot: ['{count} hedges. The requirements are pleading the fifth.'],
  },
  'too-long': {
    mild: ['{words} words. A shorter version would get read more.'],
    medium: ['{words} words. Engineers bookmarked it, which is where documents go to die.'],
    hot: ['{words} words for a score of {score}. Length is not a substitute for content.'],
  },
  'too-short': {
    mild: ["{words} words. It's a start, not yet a spec."],
    medium: ["{words} words. That's a Slack message with a heading."],
    hot: ['{words} words. Tweets have shipped with more detail.'],
  },
  wall: {
    mild: ['Line {line} opens a {words}-word paragraph. Bullets would help.'],
    medium: ['Line {line} starts a {words}-word wall of text. Bring climbing gear.'],
    hot: ['Line {line}: a {words}-word paragraph. Nobody has read that far, including the reviewers.'],
  },
  'no-evidence': {
    mild: ['No data or sources yet. Even one number would anchor the argument.'],
    medium: ['Zero data, zero sources. The evidence section is a leap of faith.'],
    hot: ['No data. No sources. Just confidence, which is not the same thing.'],
  },
  triplets: {
    mild: ['{count} three-item lists. Not everything needs to come in threes.'],
    medium: ['{count} triplets. Fast, reliable, and scalable; also untestable.'],
    hot: ['{count} triplets. Rhythm: excellent. Information: absent. Testability: zero.'],
  },
  'no-rollout': {
    mild: ['No rollout plan yet. Who gets it first?'],
    medium: ['No rollout plan. Launch strategy: merge to main and hope.'],
    hot: ['No rollout plan. A big-bang launch, and the bang may be the pager.'],
  },
};

/** Positive observations (same across spices; the roast is honest both ways). */
export const PRAISE = {
  ac: 'Credit where due: real Given/When/Then acceptance criteria. Engineers may actually read this one.',
  metrics: 'Metrics with baselines and timeframes. Someone did their homework.',
  'slop-free': 'Zero buzzwords. Refreshing.',
  'non-goals': 'It has real non-goals. Scope creep has been served notice.',
  edge: 'Edge cases are written down before the incident, not after. Respect.',
  evidence: 'Claims come with sources. Rare, and appreciated.',
};

/** @type {Record<string, Record<Spice, string>>} */
const CLOSERS = {
  'Ship it': { mild: 'Verdict: ship it.', medium: 'Annoyingly good. Ship it.', hot: 'We came to roast and found very little to burn. Ship it.' },
  Solid: { mild: 'Verdict: solid. Fix the top items and ship.', medium: 'Solid. A few burns, nothing fatal.', hot: 'Medium-rare. Fix the top items before engineering smells smoke.' },
  'Needs a pass': { mild: 'Verdict: needs a pass before review.', medium: 'Needs a pass. Engineering will have questions, and they will be right.', hot: 'Needs a pass. Right now it raises more questions than it answers.' },
  Rework: { mild: 'Verdict: rework before engineering sees it.', medium: 'Rework it. In its current form this is a draft wearing a PRD template.', hot: 'Rework it. This is a brainstorm that wandered into a PRD template.' },
  'Start over': { mild: 'Verdict: start over, beginning with the problem.', medium: 'Start over. Begin with the problem, not the adjectives.', hot: 'Start over. Burn it down and begin with one real user problem.' },
};

/**
 * Fill {placeholders}.
 * @param {string} tpl
 * @param {Record<string, string|number>} data
 */
function fill(tpl, data) {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (data[k] !== undefined ? String(data[k]) : `{${k}}`));
}

/**
 * Shorten a quote for a roast line.
 * @param {string} s
 * @param {number} [max]
 */
function shortQuote(s, max = 60) {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trim()}…` : t;
}

/**
 * @typedef {Object} Fact
 * @property {string} id
 * @property {number} weight   higher = more roastable
 * @property {Record<string, string|number>} data
 */

/**
 * Extract roastable facts from an analysis, ranked.
 * @param {import('./score.js').Analysis} a
 * @returns {{negatives: Fact[], positives: string[]}}
 */
export function extractFacts(a) {
  /** @type {Fact[]} */
  const f = [];
  const c = (id) => checkOf(a, id);
  const fd = (rule) => a.findings.filter((x) => x.ruleId === rule);

  const buzz = c('slop.buzzwords')?.data;
  const top = /** @type {{term: string, count: number}[]} */ (buzz?.top ?? []);
  if (top[0] && top[0].count >= 2) f.push({ id: 'buzzword', weight: 6 + top[0].count * 3, data: { term: top[0].term, count: top[0].count } });

  const vanity = fd('metrics.vanity');
  if (vanity.length) f.push({ id: 'vanity', weight: 22, data: { phrase: shortQuote(String(vanity[0].term ?? vanity[0].evidence ?? ''), 40) } });

  if ((c('metrics.section')?.earned ?? 0) === 0) f.push({ id: 'no-metrics', weight: vanity.length ? 10 : 16, data: {} });
  if ((c('scope.non-goals')?.earned ?? 0) === 0) f.push({ id: 'no-non-goals', weight: 13, data: {} });
  if ((c('testability.acceptance-criteria')?.earned ?? 0) === 0) f.push({ id: 'no-ac', weight: 12, data: {} });

  const longest = /** @type {{words: number, line: number}|null} */ (c('readability.sentence-length')?.data?.longest ?? null);
  if (longest && longest.words >= 40) f.push({ id: 'long-sentence', weight: 4 + longest.words / 6, data: { line: longest.line, words: longest.words } });

  const dash = c('slop.em-dash');
  const dashCount = Number(dash?.data?.count ?? 0);
  if (dash && dash.earned < 1 && dashCount >= 3) f.push({ id: 'em-dash', weight: 5 + dashCount, data: { count: dashCount } });

  if ((c('edge.section')?.earned ?? 0) === 0 && (c('edge.unhappy-paths')?.earned ?? 0) <= 1) f.push({ id: 'no-edge', weight: 11, data: {} });
  if ((c('risks.section')?.earned ?? 0) === 0) f.push({ id: 'no-risks', weight: 9, data: {} });

  const unsup = fd('evidence.unsupported-claims');
  if (unsup.length) f.push({ id: 'unsupported', weight: 9, data: { quote: shortQuote(unsup[0].evidence ?? '') } });

  const everyone = fd('persona.not-everyone');
  if (everyone.length) {
    const m = /"([^"]+)"/.exec(everyone[0].message);
    f.push({ id: 'all-users', weight: 8, data: { quote: m ? m[1] : 'all users' } });
  }

  const tbd = Number(c('questions.dangling-tbd')?.data?.count ?? 0);
  if (tbd >= 2) f.push({ id: 'tbd', weight: 4 + tbd, data: { count: tbd } });

  const hedges = Number(c('slop.hedging')?.data?.count ?? 0);
  if (hedges >= 3 && (c('slop.hedging')?.earned ?? 1) < 1) f.push({ id: 'hedges', weight: 4 + hedges, data: { count: hedges } });

  if (a.stats.words > 3500) f.push({ id: 'too-long', weight: 7, data: { words: a.stats.words, score: a.score } });
  else if (a.stats.words < 250) f.push({ id: 'too-short', weight: 10, data: { words: a.stats.words } });

  const wall = fd('readability.wall-of-text').map((x) => ({ line: x.line ?? 0, words: Number(/^(\d+)/.exec(x.message)?.[1] ?? 0) })).sort((x, y) => y.words - x.words)[0];
  if (wall) f.push({ id: 'wall', weight: 5 + wall.words / 40, data: wall });

  if ((c('evidence.data-points')?.earned ?? 0) <= 1.5 && (c('evidence.sources')?.earned ?? 0) === 0) f.push({ id: 'no-evidence', weight: 12, data: {} });

  const trip = Number(c('slop.triplets')?.data?.count ?? 0);
  if (trip >= 4 && (c('slop.triplets')?.earned ?? 1) < 1) f.push({ id: 'triplets', weight: 3 + trip, data: { count: trip } });

  if ((c('rollout.section')?.earned ?? 0) === 0) f.push({ id: 'no-rollout', weight: 6, data: {} });

  f.sort((x, y) => y.weight - x.weight || x.id.localeCompare(y.id));

  /** @type {string[]} */
  const positives = [];
  if ((c('testability.acceptance-criteria')?.earned ?? 0) >= 3) positives.push(PRAISE.ac);
  if ((c('metrics.baseline')?.earned ?? 0) >= 2 && (c('metrics.timeframe')?.earned ?? 0) >= 2 && !vanity.length) positives.push(PRAISE.metrics);
  if ((c('scope.non-goals')?.earned ?? 0) >= 4) positives.push(PRAISE['non-goals']);
  if ((c('edge.section')?.earned ?? 0) >= 3 && (c('edge.unhappy-paths')?.earned ?? 0) >= 3) positives.push(PRAISE.edge);
  if ((c('evidence.sources')?.earned ?? 0) >= 3) positives.push(PRAISE.evidence);
  if (Number(buzz?.count ?? 0) === 0) positives.push(PRAISE['slop-free']);
  return { negatives: f, positives };
}

/**
 * Generate the roast for an analysis.
 * @param {import('./score.js').Analysis} a
 * @param {Spice} [spice]
 * @returns {{spice: Spice, headline: string, lines: string[], closer: string}}
 */
export function roast(a, spice = 'medium') {
  const sp = SPICES.includes(spice) ? spice : 'medium';
  const { negatives, positives } = extractFacts(a);
  const pick = (/** @type {Fact} */ fact) => {
    const list = TEMPLATES[fact.id][sp];
    const idx = parseInt(hash(`${a.textHash}:${fact.id}:${sp}`), 16) % list.length;
    return fill(list[idx], fact.data);
  };

  const n = sp === 'mild' ? 3 : sp === 'medium' ? 4 : 5;
  const buzz = negatives.find((x) => x.id === 'buzzword');
  const vanity = negatives.find((x) => x.id === 'vanity');
  const combined = Boolean(buzz && vanity && Number(buzz.data.count) >= 3);
  // The combined headline already uses the buzzword and vanity facts; do not repeat them below it.
  const pool = combined ? negatives.filter((x) => x !== buzz && x !== vanity) : negatives;
  const chosen = pool.slice(0, combined ? n - 1 : n);
  const lines = chosen.map(pick);
  if (positives.length && (a.score >= 60 || lines.length < 2)) lines.push(positives[0]);
  if (a.score >= 85 && positives[1]) lines.push(positives[1]);

  let headline;
  if (combined && buzz && vanity) {
    headline = `Your PRD uses '${buzz.data.term}' ${buzz.data.count} times and defines success as '${vanity.data.phrase}'.`;
  } else if (chosen.length && a.score < 85) {
    headline = lines[0];
  } else {
    headline = positives[0] ?? `PRD score ${a.score}. ${a.verdict}.`;
  }

  const closer = (CLOSERS[a.verdict] ?? CLOSERS['Start over'])[sp];
  return { spice: sp, headline, lines, closer };
}
