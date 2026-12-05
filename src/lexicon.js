// Word lists used by the rubric. Browser-safe.
// Every entry is data, so contributors can extend the lists without touching rule logic.

/**
 * @typedef {Object} Term
 * @property {string} term      display form
 * @property {string} pattern   regex source (matched case-insensitively on word boundaries)
 * @property {string} replace   replacement used to build a concrete rewrite
 * @property {string} [hint]    why it is a problem / what to write instead
 */

/** AI-slop buzzwords. Counted per 1k words. @type {Term[]} */
export const BUZZWORDS = [
  { term: 'seamless', pattern: 'seamless(?:ly)?', replace: '[in N steps / under N seconds]', hint: 'Name the friction you remove and measure it.' },
  { term: 'leverage', pattern: 'leverag(?:e|es|ed|ing)', replace: 'use', hint: '"Use" is shorter and means the same thing.' },
  { term: 'robust', pattern: 'robust(?:ly|ness)?', replace: '[recovers from X within N s]', hint: 'Say which failure it survives and how fast it recovers.' },
  { term: 'delve', pattern: 'delv(?:e|es|ed|ing)', replace: 'look', hint: 'Classic model filler.' },
  { term: 'empower', pattern: 'empower(?:s|ed|ing|ment)?', replace: 'enable', hint: 'Say what the user can now do that they could not before.' },
  { term: 'unlock', pattern: 'unlock(?:s|ed|ing)?', replace: 'enable', hint: 'Name the specific capability.' },
  { term: 'holistic', pattern: 'holistic(?:ally)?', replace: '[list the parts covered]', hint: 'List the parts instead of gesturing at the whole.' },
  { term: 'cutting-edge', pattern: 'cutting[- ]edge', replace: '[name the technique]', hint: 'Name the technique; nobody can test "cutting-edge".' },
  { term: 'game-changer', pattern: 'game[- ]chang(?:er|ers|ing)', replace: '[state the measurable change]', hint: 'State the before and after.' },
  { term: 'synergy', pattern: 'synerg(?:y|ies|istic)', replace: '[name the shared step or data]', hint: 'Name what is actually shared.' },
  { term: 'revolutionize', pattern: 'revolutioni[sz](?:e|es|ed|ing)', replace: 'change', hint: 'Describe the change in numbers.' },
  { term: 'streamline', pattern: 'streamlin(?:e|es|ed|ing)', replace: 'remove [N steps] from', hint: 'Count the steps you remove.' },
  { term: 'elevate', pattern: 'elevat(?:e|es|ed|ing)', replace: 'improve', hint: 'Which metric, by how much?' },
  { term: 'transformative', pattern: 'transformati(?:ve|onal)', replace: '[state the before/after]', hint: 'State the before and after.' },
  { term: 'innovative', pattern: 'innovative', replace: 'new', hint: 'Let the reader judge innovation.' },
  { term: 'world-class', pattern: 'world[- ]class', replace: '[benchmark it]', hint: 'Benchmark against something real.' },
  { term: 'best-in-class', pattern: 'best[- ]in[- ]class', replace: '[benchmark it]', hint: 'Benchmark against something real.' },
  { term: 'state-of-the-art', pattern: 'state[- ]of[- ]the[- ]art', replace: '[name the technique]', hint: 'Name the technique.' },
  { term: 'next-generation', pattern: 'next[- ]gen(?:eration)?', replace: 'new', hint: 'Every generation is the next one.' },
  { term: 'frictionless', pattern: 'frictionless(?:ly)?', replace: '[in N steps]', hint: 'Count the steps.' },
  { term: 'effortless', pattern: 'effortless(?:ly)?', replace: '[in N steps]', hint: 'Count the steps.' },
  { term: 'intuitive', pattern: 'intuitive(?:ly)?', replace: '[N% finish unaided]', hint: 'Make it a usability-test threshold.' },
  { term: 'delightful', pattern: 'delightful(?:ly)?', replace: '[CSAT >= N]', hint: 'Delight is a feeling; measure satisfaction instead.' },
  { term: 'harness', pattern: 'harness(?:es|ed|ing)?', replace: 'use', hint: '"Use" works.' },
  { term: 'supercharge', pattern: 'supercharg(?:e|es|ed|ing)', replace: 'speed up [by N%]', hint: 'By how much?' },
  { term: 'utilize', pattern: 'utili[sz](?:e|es|ed|ing|ation)', replace: 'use', hint: '"Use" works.' },
  { term: 'paradigm', pattern: 'paradigm(?:s| shift)?', replace: 'approach', hint: 'Say "approach".' },
  { term: 'ecosystem', pattern: 'ecosystems?', replace: '[name the systems]', hint: 'Name the systems involved.' },
  { term: 'end-to-end', pattern: 'end[- ]to[- ]end', replace: '[name the first and last step]', hint: 'Name the first and last step.' },
  { term: 'comprehensive', pattern: 'comprehensive(?:ly)?', replace: '[list what is covered]', hint: 'List what is covered.' },
  { term: 'actionable insights', pattern: 'actionable insights?', replace: '[name the decision it informs]', hint: 'Name the decision the insight informs.' },
  { term: 'user-centric', pattern: '(?:user|customer|human)[- ]centric', replace: '', hint: 'Every product claims this.' },
  { term: 'mission-critical', pattern: 'mission[- ]critical', replace: '[state the SLA]', hint: 'State the SLA instead.' },
  { term: 'foster', pattern: 'foster(?:s|ed|ing)?', replace: 'encourage', hint: 'Plainer verb.' },
  { term: 'myriad', pattern: 'myriad|plethora', replace: 'many', hint: 'Give the number.' },
  { term: 'landscape', pattern: '(?:competitive |digital |ever-evolving )?landscape', replace: 'market', hint: 'Model filler.' },
  { term: 'journey', pattern: '(?:user|customer) journeys?', replace: '[name the steps]', hint: 'Name the steps.' },
  { term: 'unparalleled', pattern: 'unparalleled|unprecedented', replace: '[compare to X]', hint: 'Compare to something specific.' },
  { term: 'turnkey', pattern: 'turnkey|one-stop[- ]shop', replace: '[list what is included]', hint: 'List what is included.' },
  { term: 'move the needle', pattern: 'move the needle|low[- ]hanging fruit|circle back', replace: '[state the target]', hint: 'Corporate idiom; state the target.' },
  { term: 'data-driven', pattern: 'data[- ]driven', replace: '[name the data source]', hint: 'Name the data.' },
  { term: 'empathy', pattern: 'empathetic|empathic', replace: '', hint: 'Show the user research instead.' },
  { term: 'rock-solid', pattern: 'rock[- ]solid', replace: '[recovers from X within N s]', hint: 'Say which failure it survives.' },
];

/** Cliche phrases that read as generated filler. @type {Term[]} */
export const SLOP_PHRASES = [
  { term: "in today's fast-paced", pattern: "in today[’']?s (?:fast[- ]paced|digital|ever[- ]changing|competitive)", replace: '', hint: 'Delete the throat-clearing opener.' },
  { term: 'fast-paced world', pattern: 'fast[- ]paced (?:world|environment|landscape)', replace: '', hint: 'Delete.' },
  { term: "it's important to note", pattern: "it(?:[’']s| is) (?:important|worth) (?:to note|noting)", replace: '', hint: 'Just say the thing.' },
  { term: 'at the end of the day', pattern: 'at the end of the day', replace: '', hint: 'Delete.' },
  { term: 'in conclusion', pattern: 'in conclusion|in summary,', replace: '', hint: 'PRDs do not need essay endings.' },
  { term: 'a testament to', pattern: 'a testament to', replace: '', hint: 'Delete.' },
  { term: 'navigate the complexities', pattern: 'navigat(?:e|ing) the (?:complexities|challenges)', replace: 'handle', hint: 'Name the specific complexity.' },
  { term: 'ever-evolving', pattern: 'ever[- ](?:evolving|changing|growing)', replace: '', hint: 'Delete.' },
  { term: 'rich tapestry', pattern: '(?:rich )?tapestry', replace: '', hint: 'Delete.' },
  { term: 'unlock the full potential', pattern: '(?:unlock|realize|unleash) (?:the |their |its |our )?(?:full |true )?potential', replace: '[state the outcome]', hint: 'State the outcome.' },
  { term: 'take it to the next level', pattern: '(?:to )?the next level', replace: '[state the target]', hint: 'Which level? Give a number.' },
  { term: 'in the realm of', pattern: 'in the realm of', replace: 'in', hint: 'Say "in".' },
  { term: 'plays a crucial role', pattern: 'plays? an? (?:crucial|pivotal|vital|key) role', replace: 'matters', hint: 'Say why it matters, with data.' },
  { term: 'when it comes to', pattern: 'when it comes to', replace: 'for', hint: 'Say "for".' },
  { term: 'a wide range of', pattern: 'a wide (?:range|array|variety) of', replace: '[N]', hint: 'Give the number.' },
  { term: 'embark on', pattern: 'embark(?:s|ed|ing)? on', replace: 'start', hint: 'Say "start".' },
  { term: 'look no further', pattern: 'look no further', replace: '', hint: 'This is a PRD, not an ad.' },
  { term: 'not only ... but also', pattern: 'not only\\b[^.\\n]{1,60}\\bbut also', replace: '', hint: 'Pick the one that matters.' },
];

/** Hedging words: commitments that are not commitments. @type {Term[]} */
export const HEDGES = [
  { term: 'potentially', pattern: 'potentially', replace: '', hint: 'Commit or remove.' },
  { term: 'arguably', pattern: 'arguably', replace: '', hint: 'Make the argument instead.' },
  { term: 'perhaps', pattern: 'perhaps', replace: '', hint: 'Commit or move to Open Questions.' },
  { term: 'somewhat', pattern: 'somewhat', replace: '', hint: 'Quantify.' },
  { term: 'to some extent', pattern: 'to (?:some|a certain) extent', replace: '', hint: 'Quantify.' },
  { term: 'it could be argued', pattern: 'it (?:could|can|might) be argued', replace: '', hint: 'Argue it.' },
  { term: 'may help', pattern: '(?:may|might|could|can) help', replace: 'will [measurable effect]', hint: 'Help by how much?' },
  { term: 'could potentially', pattern: '(?:could|may|might) potentially', replace: 'will', hint: 'Double hedge.' },
  { term: 'aims to', pattern: '(?:aims|strives|seeks|hopes) to', replace: 'will', hint: 'Say what it does.' },
  { term: 'in many cases', pattern: 'in (?:many|most|some) cases', replace: '[in N% of cases]', hint: 'Give the share.' },
  { term: 'generally', pattern: 'generally(?: speaking)?', replace: '', hint: 'When not?' },
  { term: 'relatively', pattern: 'relatively', replace: '', hint: 'Relative to what?' },
  { term: 'hopefully', pattern: 'hopefully', replace: '', hint: 'Hope is not a plan.' },
  { term: 'ideally', pattern: 'ideally', replace: '', hint: 'Is it a requirement or not?' },
];

/** Sentence openers typical of padded generated prose. */
export const FILLER_OPENERS = [
  'Additionally', 'Furthermore', 'Moreover', 'Ultimately', 'Overall', 'In essence', 'Importantly',
  'Notably', 'Essentially', 'Crucially', 'In summary', 'Consequently', 'Thus',
];

/**
 * Vanity / unmeasurable success metrics. Only counted on lines with no digits.
 * @type {{term: string, pattern: string, rewrite: string}[]}
 */
export const VANITY_METRICS = [
  { term: 'users love it', pattern: '(?:users?|customers?|people|everyone) (?:will )?(?:love|adore|enjoy) (?:it|this|the)', rewrite: 'CSAT >= 4.5/5 (baseline 3.9) from >= 200 in-app responses within 30 days of GA' },
  { term: 'increase engagement', pattern: '(?:increase|improve|boost|drive|grow|maximi[sz]e|enhance|higher) (?:user |customer |overall )?engagement', rewrite: 'weekly active users of [feature] rise from [baseline]% to [target]% of active accounts within 60 days of launch' },
  { term: 'delight users', pattern: '(?:delight|wow|excite|amaze) (?:our |the )?(?:users|customers)', rewrite: 'CSAT >= 4.5/5 (baseline [x]) measured 30 days after launch' },
  { term: 'improve the user experience', pattern: '(?:improve|enhance|better|great|amazing) (?:the )?(?:user|customer) experience', rewrite: 'task completion time for [task] drops from [baseline] s to [target] s (median, n >= 500 sessions) by [date]' },
  { term: 'drive adoption', pattern: '(?:drive|increase|boost|accelerate) (?:product |feature )?adoption', rewrite: '[target]% of eligible accounts use [feature] at least once within 30 days (baseline: 0%)' },
  { term: 'improve satisfaction', pattern: '(?:improve|increase|boost|higher) (?:user |customer )?(?:satisfaction|loyalty|happiness)', rewrite: 'NPS for [segment] rises from [baseline] to [target] in the Q[n] survey' },
  { term: 'improve retention', pattern: '(?:improve|increase|boost|better) (?:user |customer )?retention', rewrite: 'week-4 retention for new [segment] rises from [baseline]% to [target]% within 90 days' },
  { term: 'make users happy', pattern: 'make (?:users|customers|people) (?:happy|happier)', rewrite: 'CSAT >= [N] with >= [n] responses' },
  { term: 'go viral', pattern: 'go(?:es)? viral', rewrite: 'k-factor >= [N] measured over the first 30 days' },
  { term: 'more engaged', pattern: 'more engaged', rewrite: 'sessions per weekly active user rise from [baseline] to [target] by [date]' },
  { term: 'positive feedback', pattern: 'positive (?:feedback|sentiment|reception|response)', rewrite: '>= [N]% of survey respondents rate it 4 or 5 out of 5 (n >= [n])' },
  { term: 'success will be obvious', pattern: '(?:success|impact) will be (?:obvious|clear|evident)', rewrite: 'define the metric, baseline, target and date' },
];

/**
 * Unsupported claims. Only counted when the line has no link, digit, or citation marker.
 * @type {string[]}
 */
export const UNSUPPORTED_CLAIMS = [
  '(?:users|customers|people|everyone|clients) (?:all )?(?:want|need|expect|crave|demand|are asking for|have been asking for|keep asking for)',
  'studies (?:show|have shown|suggest)',
  'research (?:shows|suggests|has shown|proves)',
  'it is (?:clear|obvious|well[- ]known|widely known) that',
  'everyone knows',
  'obviously',
  'industry experts',
  "it[’']s no secret",
  'there is (?:a )?(?:huge|massive|strong|growing) (?:demand|need|appetite)',
  'market demands',
];

/** Vague adjectives that make requirements untestable (when no number is on the line). @type {Term[]} */
export const VAGUE_ADJECTIVES = [
  { term: 'fast', pattern: 'fast(?:er)?|quick(?:ly|er)?|speedy|snappy|instant(?:ly|aneous)?|timely|in a timely manner|promptly|asap', replace: 'p95 < [N] ms', hint: 'State a latency target.' },
  { term: 'easy', pattern: 'easy|easily|effortless(?:ly)?|simple|simply', replace: '[N]% of first-time users finish unaided', hint: 'Turn it into a usability threshold.' },
  { term: 'user-friendly', pattern: 'user[- ]friendly|intuitive(?:ly)?', replace: '[N]% task success in a 5-user usability test', hint: 'Turn it into a usability threshold.' },
  { term: 'scalable', pattern: 'scalable|scale (?:well|easily)', replace: 'handles [N] [units] with p95 < [N] ms', hint: 'Give load and latency numbers.' },
  { term: 'reliable', pattern: 'reliabl[ey]|stable|robust(?:ly)?', replace: '99.9% monthly availability', hint: 'Give an availability or error-rate target.' },
  { term: 'secure', pattern: 'secure(?:ly)?', replace: '[name the control, e.g. encrypted at rest with AES-256]', hint: 'Name the control.' },
  { term: 'flexible', pattern: 'flexible|customi[sz]able|configurable', replace: '[list the options]', hint: 'List the options.' },
  { term: 'responsive', pattern: 'responsive', replace: 'renders correctly at 320-1440 px widths', hint: 'Name the breakpoints.' },
  { term: 'efficient', pattern: 'efficient(?:ly)?|performant|optimi[sz]ed', replace: '[resource] under [N]', hint: 'Give the budget.' },
  { term: 'modern', pattern: 'modern|clean|sleek|beautiful|nice', replace: '[matches design spec X]', hint: 'Link the design spec.' },
  { term: 'appropriate', pattern: 'appropriate(?:ly)?|as needed|where necessary|if necessary|properly|correctly', replace: '[state the rule]', hint: 'State the rule.' },
  { term: 'seamless', pattern: 'seamless(?:ly)?', replace: '[in N steps]', hint: 'Count the steps.' },
];

/** Words that indicate a concrete person or role. */
export const ROLE_WORDS =
  '(?:users?|customers?|admins?|administrators?|managers?|engineers?|developers?|designers?|analysts?|operators?|agents?|merchants?|sellers?|buyers?|shoppers?|clinicians?|nurses?|doctors?|patients?|teachers?|students?|drivers?|riders?|owners?|accountants?|bookkeepers?|controllers?|recruiters?|candidates?|members?|subscribers?|PMs?|product managers?|reps?|representatives?|hosts?|guests?|tenants?|landlords?|employees?|partners?|vendors?|suppliers?|clerks?|approvers?|reviewers?|editors?|authors?|creators?|viewers?|players?|parents?|travel(?:l)?ers?|freelancers?|contractors?|technicians?|dispatchers?|planners?|leads?|specialists?|coordinators?|teams?)';

/** Normalised display names for regex-matched terms. */
export const ALL_LISTS = { BUZZWORDS, SLOP_PHRASES, HEDGES, VAGUE_ADJECTIVES, VANITY_METRICS };
