---
name: prdroast
description: Deterministically score, roast, and fix a PRD, spec, one-pager, or RFC with the prdroast CLI (12-dimension rubric, 0-100 score, line-level findings, rewrite suggestions, battle mode). Use when someone asks to review, critique, roast, score, grade, lint, pressure-test or compare PRDs or specs, asks "is this PRD ready for engineering?", "roast my PRD", "what's wrong with this spec", or "which of these specs is better".
---

# prdroast: deterministic PRD critic

The score comes from code, not from you. Run the CLI first so the same document always gets the same score, then add your judgement on top. Never invent a score.

## 1. Run the deterministic check

```bash
npx -y prdroast path/to/prd.md --format json > /tmp/prdroast.json   # full machine-readable report
npx -y prdroast path/to/prd.md --mode fix                           # human-readable fix list with rewrites
```

Useful variants:
- Roast tone: `--mode roast --spice mild|medium|hot` (default medium). Use **mild** or `--mode fix` when the author is not the requester, or when the user did not ask for a roast.
- Compare documents: `npx -y prdroast battle a.md b.md [c.md] --format md`
- Share card: `--card roast.svg`; badge: `--badge`; HTML report: `--format html -o report.html`
- Pasted text: write it to a temp file first, or pipe it: `cat prd.md | npx -y prdroast - --format json`

If `npx` cannot reach the registry but the repository is available locally, run `node <repo>/bin/prdroast.js` instead (zero dependencies, Node >= 20).

## 2. Read the JSON

Key fields: `score` (0-100), `grade`, `verdict`, `dimensions[]` (12 entries, `score` 0-10 and `weight`), `findings[]` (`ruleId`, `line`, `evidence`, `message`, `rewrite`), `fixes[]` (ranked by `impact` = points recoverable), `roast.headline`, `roast.lines`.

## 3. Write your response

```
# PRD score: <score>/100 (<grade>, <verdict>)
> <roast.headline>            (only if the user wanted a roast)

## Top 5 fixes
1. <fix title> (+<impact> pts): <why>. Rewrite: "<evidence>" -> "<rewrite>"   (cite line numbers)

## Questions engineering will ask that this doc cannot answer yet
- ... (derive from the lowest dimensions: edge cases, metrics, scope, risks)

## Commentary
One short paragraph of your own judgement: the single most important gap and the first edit to make.
```

Rules:
- Quote the evidence and line numbers from `findings`; do not paraphrase them into something the document does not say.
- Do not change or "adjust" the score. If you disagree with a rule, say so in Commentary and explain why.
- Roast the document, never the author. Keep it constructive: every burn pairs with a fix.
- A one-pager by design will score low on sections it deliberately omits. Say so instead of demanding them.

## Fallback when the CLI cannot run

Score manually with the same rubric (weights in parentheses, each dimension 0-10): problem clarity (10), evidence & sources (8), target user (8), measurable success metrics (12), scope & non-goals (9), requirements testability (12), edge cases (8), risks/dependencies/assumptions (8), rollout & measurement (7), open questions & decisions (5), readability & length (6), AI-slop tells (7). Overall = sum(score x weight) / 10. State clearly that the score is a manual estimate, not the deterministic prdroast score.
