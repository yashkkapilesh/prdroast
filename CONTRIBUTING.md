# Contributing to prdroast

Thanks for helping make PRDs shorter, sharper and more testable. Contributions of rules, buzzwords, roast templates, bug reports and docs are all welcome.

## Dev setup

```bash
git clone https://github.com/yashkkapilesh/prdroast
cd prdroast
node --version          # >= 20; there are no dependencies to install
npm test                # node --test
npm run lint            # syntax + project rules (browser safety, no eval, no trailing whitespace)
node bin/prdroast.js demo
node bin/prdroast.js web   # web app at http://127.0.0.1:8787/web/
```

After any change that affects scores or output, regenerate the committed examples and review the diff:

```bash
node scripts/build-examples.js
git diff examples/
```

CI fails if `examples/` is out of date.

## Project layout

```
bin/prdroast.js          CLI entry
src/parse.js             markdown -> lines, sections, paragraphs, sentences (browser-safe)
src/lexicon.js           word lists: buzzwords, cliches, hedges, vanity metrics, vague adjectives
src/rules/<dimension>.js one module per rubric dimension, each a list of checks
src/rules/index.js       dimension registry (order = output order)
src/score.js             runs checks, rolls up scores, grade, verdict
src/roast.js             deterministic roast templates
src/fixes.js             prioritised fix list
src/battle.js            head-to-head comparison
src/render/*             terminal, markdown, html, sarif, svg cards, badge
src/node/*               Node-only: CLI, CI/Action, LLM client, local web server
web/                     static web app (imports src/ directly)
skill/prdroast/SKILL.md  Agent Skill
```

Everything under `src/` except `src/node/` must stay browser-safe: no `node:` imports, no network, no HTML-string DOM sinks. The lint script and a test enforce this.

## How to add a check (rule)

A check is a plain object inside a dimension's `checks` array:

```js
{
  id: 'metrics.has-owner',            // "<dimension>.<name>", unique
  label: 'Metric owner',
  points: 1,                          // positive = max points; negative = max penalty
  rule: 'Names an owner for the primary metric = 1.',   // shown in `prdroast rubric` and SARIF
  fix: 'Name who reports on the metric.',
  example: 'Owner: @maya reports weekly in #growth.',
  run(doc, ctx) {
    // doc: parsed document (see src/parse.js). Use helpers from src/rules/helpers.js.
    if (anyLine(doc.content, '\\bowner\\b')) return { earned: 1 };
    return { earned: 0, findings: [missing('metrics.has-owner', 'No metric owner.')] };
  },
}
```

Rules of thumb:

1. **Deterministic only.** Regex, counts and math. No randomness, no dates, no network, no LLM.
2. **Keep each dimension at 10 positive points.** If you add a positive check, rebalance the others (a test checks this). Penalties are extra and clamp at 0.
3. **Point at evidence.** Return findings with `line`, quoted `evidence` (use `excerpt()`), and a `rewrite` when you can build one.
4. **Test both directions.** Add a test that the rule flags a bad example and one that it does not flag a good one.
5. **Avoid false positives over catching everything.** A noisy linter gets ignored.

## How to add words

- Buzzwords, cliches, hedges, vague adjectives, vanity metrics: add an entry to the relevant list in `src/lexicon.js` with a `replace` (used to build rewrites) and a short `hint`.
- Teams can add words without a PR via `.prdroastrc.json`:

```json
{ "extraBuzzwords": ["omnichannel", "hyper-personalised"], "ignore": ["readability.length"], "weights": { "slop": 10 } }
```

## How to add a roast template

Add lines to `TEMPLATES` in `src/roast.js` for all three spices. Templates describe the document, never the author (a test scans for personal attacks). Use `{placeholders}` filled from real counts.

## Pull requests

- Keep PRs focused; describe the problem first (yes, prdroast will judge you).
- `npm run lint && npm test` must pass, and examples must be regenerated.
- By contributing you agree your work is licensed under the MIT License and you follow the [Code of Conduct](CODE_OF_CONDUCT.md).
