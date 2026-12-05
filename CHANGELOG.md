# Changelog

## Unreleased

- Add a script-free report section index, keyboard skip link, mobile navigation, print styles, and explicit table header scope.
- Refine the browser workspace with framed input/results panels, clearer typography, and responsive controls.

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-05

### Added
- Deterministic 12-dimension rubric (problem, evidence, persona, metrics, scope, testability, edge cases, risks, rollout, open questions, readability, AI-slop tells) with documented checks, points and weights; 0-100 score and letter grade.
- Line-numbered findings with quoted evidence and concrete rewrite suggestions.
- `--mode roast` with `--spice mild|medium|hot` (template-based, filled with real counts) and `--mode fix` (prioritised fix list ranked by recoverable points).
- Output formats: terminal (respects `NO_COLOR`), JSON, Markdown, self-contained HTML (strict CSP), SARIF 2.1.0.
- 1200x630 roast card and battle card SVGs; shields.io badge URL, Markdown and endpoint JSON.
- `prdroast battle a.md b.md [c.md]` with per-dimension winners.
- Static, no-login web app (`web/`) that imports the same engine modules; drag and drop, paste, PNG/SVG export; `prdroast web` local server.
- Composite GitHub Action: scores changed PRDs, job summary, inline annotations, badge JSON, SARIF, `fail-under` gate.
- Agent Skill (`skill/prdroast/SKILL.md`).
- Optional BYOK LLM commentary (`--llm`: Anthropic, OpenAI-compatible, Ollama) that never changes the score.
- `.prdroastrc.json` config: weights, ignored checks, extra buzzwords.
- Example PRDs (AI slop, mediocre, strong) with committed outputs.

[Unreleased]: https://github.com/yashkkapilesh/prdroast/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/yashkkapilesh/prdroast/releases/tag/v0.1.0
