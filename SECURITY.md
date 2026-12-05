# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.1.x | Yes |
| < 0.1 | No |

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub: **Security > Report a vulnerability** on https://github.com/yashkkapilesh/prdroast (private vulnerability reporting). Do not open a public issue.

We aim to acknowledge reports within **3 business days**, give an initial assessment within **7 days**, and ship a fix for confirmed high-severity issues within **30 days**. We will credit you in the release notes unless you prefer otherwise.

## Scope

In scope: the CLI, the scoring engine, all renderers (HTML, SVG, Markdown, SARIF, terminal), the web app in `web/`, the local server (`prdroast web`), the GitHub Action, and the optional LLM client.

Out of scope: vulnerabilities in third-party LLM providers, and issues that require an attacker to already control your machine or your repository's workflow files.

## Threat model (local-first)

- **Input documents are untrusted.** Files are size-capped (5 MB read limit, 1M characters parsed), parsed with linear regexes, and never executed. No `eval`, no dynamic code, no shell interpolation (git is invoked with `execFile` and a validated ref).
- **Output is escaped.** All user-derived text is escaped in HTML and SVG; the HTML report ships with `default-src 'none'; style-src 'unsafe-inline'; img-src data:` and no scripts. Terminal output strips control characters so a document cannot inject escape sequences. Markdown output escapes HTML and table syntax.
- **Web app.** Static files only, strict CSP (`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:`), no network requests, no third-party code, DOM built with `textContent` only. `prdroast web` binds to 127.0.0.1, serves only `web/` and `src/`, and rejects path traversal.
- **Network.** None by default. `--llm` is opt-in, prints exactly what is sent and where before sending, requires HTTPS for remote providers (plain HTTP only for localhost), and times out after 60 s. API keys are read from environment variables only and never written to disk or logs.
- **GitHub Action.** Runs with whatever token permissions your workflow grants; it needs only `contents: read` (plus `security-events: write` if you upload SARIF). Inputs are passed via environment variables, not interpolated into the script.
