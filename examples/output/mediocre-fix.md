# PRD score: 52/100 (F, Rework)

**Saved Searches** · `examples/mediocre-prd.md` · 531 words · 33 findings

## Scorecard

| Dimension | Score | | Weight |
| --- | ---: | --- | ---: |
| Problem clarity | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 10 |
| Evidence & sources | 1.5 | ▰▰▱▱▱▱▱▱▱▱ | 8 |
| Target user / persona | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 8 |
| Measurable success metrics | 3.5 | ▰▰▰▰▱▱▱▱▱▱ | 12 |
| Scope & non-goals | 3.0 | ▰▰▰▱▱▱▱▱▱▱ | 9 |
| Requirements testability | 0.0 | ▱▱▱▱▱▱▱▱▱▱ | 12 |
| Edge cases & unhappy paths | 1.0 | ▰▱▱▱▱▱▱▱▱▱ | 8 |
| Risks, dependencies & assumptions | 5.0 | ▰▰▰▰▰▱▱▱▱▱ | 8 |
| Rollout & measurement plan | 6.0 | ▰▰▰▰▰▰▱▱▱▱ | 7 |
| Open questions & decisions | 7.0 | ▰▰▰▰▰▰▰▱▱▱ | 5 |
| Readability & length | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 6 |
| AI-slop tells | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 7 |
| **Overall** | **52/100** | | 100 |

## Fix list (prioritised)

1. **Explicit non-goals** (+3.6 pts) · `scope.non-goals`  
   No non-goals. Everything is implicitly in scope.  
   *Fix:* List what you are deliberately NOT doing. It prevents scope creep and answers half the review questions.
   - *Example:* \#\# Non-goals / - No PDF/OCR import in v1 / - No two-way sync with QuickBooks
2. **Acceptance criteria** (+3.6 pts) · `testability.acceptance-criteria`  
   No acceptance criteria and no Given/When/Then scenarios.  
   *Fix:* Write acceptance criteria as Given/When/Then for the main flows.
   - *Example:* Given a CSV with 3 rows missing "amount" / When the admin clicks Import / Then 3 rows are flagged and 0 invoices are created for them
3. **Measurable requirements** (+3 pts) · `testability.measurable`  
   Requirement has no condition, observable outcome, or number.  
   *Fix:* Rewrite each requirement as condition + observable outcome + number.
   - L28: “The user should be able to save a search from the results page.”<br>→ When \[condition\], the user shall be able to save a search from the results page \[measurable threshold, e.g. within 2 s / 100% of items\].
   - L29: “Saved searches should show up in the Saved tab.”<br>→ When \[condition\], saved searches shall show up in the Saved tab \[measurable threshold, e.g. within 2 s / 100% of items\].
   - L30: “The user can rename and delete saved searches.”<br>→ When \[condition\], the user shall rename and delete saved searches \[measurable threshold, e.g. within 2 s / 100% of items\].
4. **Cited sources** (+2.4 pts) · `evidence.sources`  
   No sources cited: no links, dashboards, or sample sizes.  
   *Fix:* Cite where each number came from: a link, a dashboard name, a survey with n=.
   - *Example:* Source: Looker "Activation funnel" dashboard, Aug-Oct 2026.
5. **User research** (+2.4 pts) · `evidence.research`  
   No user research referenced: no interviews, surveys, tickets, or tests.  
   *Fix:* Reference the research behind the bet, even if it is five customer calls.
   - *Example:* In 9 of 12 churn interviews, admins named "manual invoice entry" as a top-3 pain.
6. **Baselines** (+2.4 pts) · `metrics.baseline`  
   No baselines: targets have nothing to be compared to.  
   *Fix:* Give the current value so the target means something.
   - *Example:* Median time-to-first-invoice: 3.2 days today -&gt; under 1 day.
7. **Timeframes** (+2.4 pts) · `metrics.timeframe`  
   Metrics have no timeframe: "eventually" is not a date.  
   *Fix:* Say when you will measure: "within 60 days of GA", "by end of Q2".
   - *Example:* ... measured 30 and 90 days after GA.
8. **Weak modal verbs** (+2.4 pts) · `testability.weak-modals`  
   Weak modal "should" makes the obligation ambiguous.  
   *Fix:* Use "shall"/"must" for requirements; move "may/could" items to Open Questions or Later.
   - L28: “The user should be able to save a search from the results page.”<br>→ The user shall be able to save a search from the results page.
   - L29: “Saved searches should show up in the Saved tab.”<br>→ Saved searches shall show up in the Saved tab.
   - L31: “Users can enable email alerts for a saved search. Alerts should be sent in a timely manner.”<br>→ Alerts shall be sent in a timely manner.
   - L32: “The saved search list should load quickly and be easy to use.”<br>→ The saved search list shall load quickly and be easy to use.
9. **Edge case section** (+2.4 pts) · `edge.section`  
   No Edge Cases / Error Handling section. Happy path only.  
   *Fix:* Add an "Edge cases &amp; errors" section. Engineers will find these cases anyway, later and more expensively.
   - *Example:* \#\# Edge cases / \| Case \| Behaviour \| / \| File &gt; 10 MB \| Reject with "File too large (max 10 MB)" \|
10. **Unhappy-path coverage** (+2.4 pts) · `edge.unhappy-paths`  
   No failure modes considered: no errors, timeouts, permissions, or invalid input.  
   *Fix:* Walk the flow and ask at each step: invalid input? no permission? timeout? duplicate? partial failure?
   - *Example:* If the upload times out after 30 s, show "Upload interrupted" with Retry; no partial invoices are created.
11. **Mitigations** (+2.4 pts) · `risks.mitigation`  
   No mitigations or fallbacks anywhere.  
   *Fix:* Give every risk a mitigation or an early signal you will watch.
   - *Example:* Mitigation: ship behind a flag; kill switch reverts to manual entry within 5 minutes.
12. **Staged rollout** (+2.1 pts) · `rollout.staged`  
   Big-bang launch: no flag, beta, or staged ramp.  
   *Fix:* Stage the launch: flag, internal, beta / design partners, % ramp, GA.
   - *Example:* Behind flag import\_v2; internal week 1; 10% of accounts week 2; GA after 2 weeks with error rate &lt; 1%.
13. **Quantitative data points** (+2 pts) · `evidence.data-points`  
   Only 2 quantitative data points in the whole document.  
   *Fix:* Back the problem and the bet with data: volumes, rates, costs, sample sizes.
   - *Example:* 412 support tickets in Q3 mention "export" (Zendesk tag export-fail).
14. **Numeric targets** (+1.8 pts) · `metrics.numeric-targets`  
   Metric with no number: not a metric, a wish.  
   *Fix:* Every metric needs a target number. "Increase activation" -&gt; "Activation from 22% to 30%".
   - L18: “Make it easier for buyers to repeat searches”<br>→ \[Metric name\]: \[baseline\] -&gt; \[target\] by \[date\], measured in \[source\].
15. **Phasing** (+1.8 pts) · `scope.phasing`  
   No phasing: no MVP, v1/v2, or fast-follow split.  
   *Fix:* Split must-haves from later: v1, v2, fast-follow.
   - *Example:* Phase 2 (fast-follow): saved mapping templates shared across a workspace.
16. **Vague adjectives in requirements** (+1.8 pts) · `testability.vague-adjectives`  
   Untestable adjective "in a timely manner" in a requirement.  
   *Fix:* Replace each adjective with the threshold a tester would check.
   - L31: “Users can enable email alerts for a saved search. Alerts should be sent in a timely manner.”<br>→ Alerts should be sent p95 &lt; \[N\] ms.
   - L32: “The saved search list should load quickly and be easy to use.”<br>→ The saved search list should load p95 &lt; \[N\] ms and be easy to use.
   - L32: “The saved search list should load quickly and be easy to use.”<br>→ The saved search list should load quickly and be \[N\]% of first-time users finish unaided to use.
17. **Empty / loading / first-run states** (+1.6 pts) · `edge.empty-loading`  
   No empty, loading, or first-run states specified.  
   *Fix:* Specify empty, loading and first-run states for every new screen.
   - *Example:* Empty state: "No imports yet" with a sample CSV download link.
18. **Assumptions** (+1.6 pts) · `risks.assumptions`  
   No assumptions stated. Every PRD has them; this one hides them.  
   *Fix:* Write down what must be true for this to work, and how you will check it.
   - *Example:* Assumption: 80% of supplier CSVs use one of 6 known layouts (validate with 50 sample files before build).
19. **Guardrail metric** (+1.2 pts) · `metrics.guardrail`  
   No guardrail metric.  
   *Fix:* Add a guardrail so the team cannot win the metric by breaking something else.
   - *Example:* Guardrail: support tickets tagged "import" must not increase above 30/week.
20. **Requirement IDs** (+1.2 pts) · `testability.ids`  
   Requirements have no IDs to reference in tickets and tests.  
   *Fix:* Number requirements so tickets, tests and reviews can refer to them.
   - *Example:* R3, FR-12, US-4
21. **Non-functional requirements** (+1.2 pts) · `testability.nfr`  
   Non-functional requirement without a number: "load".  
   *Fix:* Add numbered non-functional requirements: performance, availability, accessibility, security.
   - L32: “The saved search list should load quickly and be easy to use.”<br>→ p95 latency &lt; \[N\] ms; availability &gt;= 99.9%; WCAG 2.2 AA.
22. **Owners or due dates** (+1 pts) · `questions.owners`  
   Open questions have no owners or due dates.  
   *Fix:* Give each question an owner and a due date, or it will still be open at launch.
   - L64: “Open questions”
23. **Something was cut** (+0.9 pts) · `scope.explicit-cut`  
   Nothing is shown as cut or deferred.  
   *Fix:* Show the trade-off: name one thing you deliberately cut and why.
   - *Example:* Deferred: Excel (.xlsx) upload, because 92% of uploads in the beta were CSV.
24. **Numeric limits** (+0.8 pts) · `edge.limits`  
   Only one numeric limit is stated.  
   *Fix:* Put numbers on the boundaries: max file size, max rows, max items, min length.
   - *Example:* Max 5,000 rows and 10 MB per file; at most 3 concurrent imports per workspace.
25. **Dates &amp; owners** (+0.7 pts) · `rollout.dates-owners`  
   No dates or owners on the plan.  
   *Fix:* Attach dates and a named owner (DRI) to each milestone.
   - *Example:* Beta: 2027-01-12 (DRI: @priya). GA: 2027-02-02.
26. **Decisions &amp; alternatives** (+0.5 pts) · `questions.decision-log`  
   No decisions or alternatives recorded.  
   *Fix:* Record the main decision and the alternative you rejected, with one line of why.
   - *Example:* Decision: build a CSV importer, not an email-forwarding parser (rejected: 3x effort, lower accuracy).

[![PRD score: 52](https://img.shields.io/badge/PRD%20score-52-orange)](https://github.com/yashkkapilesh/prdroast)
