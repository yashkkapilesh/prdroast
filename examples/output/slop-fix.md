# PRD score: 18/100 (F, Start over)

**AI-Powered Smart Insights Hub** · `examples/slop-prd.md` · 414 words · 146 findings

## Scorecard

| Dimension | Score | | Weight |
| --- | ---: | --- | ---: |
| Problem clarity | 5.0 | ▰▰▰▰▰▱▱▱▱▱ | 10 |
| Evidence & sources | 0.0 | ▱▱▱▱▱▱▱▱▱▱ | 8 |
| Target user / persona | 4.5 | ▰▰▰▰▰▱▱▱▱▱ | 8 |
| Measurable success metrics | 0.0 | ▱▱▱▱▱▱▱▱▱▱ | 12 |
| Scope & non-goals | 1.5 | ▰▰▱▱▱▱▱▱▱▱ | 9 |
| Requirements testability | 0.0 | ▱▱▱▱▱▱▱▱▱▱ | 12 |
| Edge cases & unhappy paths | 0.0 | ▱▱▱▱▱▱▱▱▱▱ | 8 |
| Risks, dependencies & assumptions | 0.0 | ▱▱▱▱▱▱▱▱▱▱ | 8 |
| Rollout & measurement plan | 3.0 | ▰▰▰▱▱▱▱▱▱▱ | 7 |
| Open questions & decisions | 0.0 | ▱▱▱▱▱▱▱▱▱▱ | 5 |
| Readability & length | 8.5 | ▰▰▰▰▰▰▰▰▰▱ | 6 |
| AI-slop tells | 0.5 | ▰▱▱▱▱▱▱▱▱▱ | 7 |
| **Overall** | **18/100** | | 100 |

## Fix list (prioritised)

1. **Vanity / unmeasurable metrics** (+4.8 pts) · `metrics.vanity`  
   Vanity metric: "Users love it" cannot be measured as written.  
   *Fix:* Rewrite each vanity phrase as metric + baseline + target + timeframe.
   - L34: “Users love it”<br>→ CSAT &gt;= 4.5/5 (baseline 3.9) from &gt;= 200 in-app responses within 30 days of GA
   - L36: “Increase engagement”<br>→ weekly active users of \[feature\] rise from \[baseline\]% to \[target\]% of active accounts within 60 days of launch
   - L37: “Improve the user experience”<br>→ task completion time for \[task\] drops from \[baseline\] s to \[target\] s (median, n &gt;= 500 sessions) by \[date\]
   - L38: “Drive adoption across the organization”<br>→ \[target\]% of eligible accounts use \[feature\] at least once within 30 days (baseline: 0%)
2. **Numeric targets** (+3.6 pts) · `metrics.numeric-targets`  
   Metric with no number: not a metric, a wish.  
   *Fix:* Every metric needs a target number. "Increase activation" -&gt; "Activation from 22% to 30%".
   - L34: “Users love it”<br>→ \[Metric name\]: \[baseline\] -&gt; \[target\] by \[date\], measured in \[source\].
3. **Explicit non-goals** (+3.6 pts) · `scope.non-goals`  
   No non-goals. Everything is implicitly in scope.  
   *Fix:* List what you are deliberately NOT doing. It prevents scope creep and answers half the review questions.
   - *Example:* \#\# Non-goals / - No PDF/OCR import in v1 / - No two-way sync with QuickBooks
4. **Acceptance criteria** (+3.6 pts) · `testability.acceptance-criteria`  
   No acceptance criteria and no Given/When/Then scenarios.  
   *Fix:* Write acceptance criteria as Given/When/Then for the main flows.
   - *Example:* Given a CSV with 3 rows missing "amount" / When the admin clicks Import / Then 3 rows are flagged and 0 invoices are created for them
5. **Measurable requirements** (+3.6 pts) · `testability.measurable`  
   Requirement has no condition, observable outcome, or number.  
   *Fix:* Rewrite each requirement as condition + observable outcome + number.
   - L23: “Seamless AI-powered dashboards that surface insights effortlessly”<br>→ When \[condition\], seamless AI-powered dashboards that surface insights effortlessly \[measurable threshold, e.g. within 2 s / 100% of items\].
   - L24: “Robust natural language querying, etc.”<br>→ When \[condition\], robust natural language querying, etc \[measurable threshold, e.g. within 2 s / 100% of items\].
   - L25: “Intuitive, user-friendly, and beautiful visualizations”<br>→ When \[condition\], intuitive, user-friendly, and beautiful visualizations \[measurable threshold, e.g. within 2 s / 100% of items\].
6. **Vague adjectives in requirements** (+3.6 pts) · `testability.vague-adjectives`  
   Untestable adjective "effortlessly" in a requirement.  
   *Fix:* Replace each adjective with the threshold a tester would check.
   - L23: “Seamless AI-powered dashboards that surface insights effortlessly”<br>→ Seamless AI-powered dashboards that surface insights \[N\]% of first-time users finish unaided
   - L23: “Seamless AI-powered dashboards that surface insights effortlessly”<br>→ \[in N steps\] AI-powered dashboards that surface insights effortlessly
   - L24: “Robust natural language querying, etc.”<br>→ 99.9% monthly availability natural language querying, etc.
   - L25: “Intuitive, user-friendly, and beautiful visualizations”<br>→ \[N\]% task success in a 5-user usability test, \[N\]% task success in a 5-user usability test, and beautiful visualizations
7. **Quantitative data points** (+3.2 pts) · `evidence.data-points`  
   Only 0 quantitative data points in the whole document.  
   *Fix:* Back the problem and the bet with data: volumes, rates, costs, sample sizes.
   - *Example:* 412 support tickets in Q3 mention "export" (Zendesk tag export-fail).
8. **Buzzword density** (+2.8 pts) · `slop.buzzwords`  
   Buzzword "seamless": Name the friction you remove and measure it.  
   *Fix:* Replace each buzzword with the concrete, measurable thing it stands for.
   - L5: “…'s fast-paced digital landscape, teams need a seamless, robust, and intuitive way to unlock the full potential of thei…”<br>→ In today's fast-paced digital landscape, teams need a \[in N steps / under N seconds\], robust, and intuitive way to unlock the full potential of their data.
   - L5: “…ced digital landscape, teams need a seamless, robust, and intuitive way to unlock the full potential of their data. Th…”<br>→ In today's fast-paced digital landscape, teams need a seamless, \[recovers from X within N s\], and intuitive way to unlock the full potential of their data.
   - L5: “…tionize how users interact with information — empowering them to make data-driven decisions with unprecedented speed,…”<br>→ The Smart Insights Hub is a cutting-edge, AI-powered solution that will revolutionize how users interact with information — enabling them to make data-driven d…
   - L5: “…need a seamless, robust, and intuitive way to unlock the full potential of their data. The Smart Insights Hub is a cut…”<br>→ In today's fast-paced digital landscape, teams need a seamless, robust, and intuitive way to enable the full potential of their data.
9. **Cited sources** (+2.4 pts) · `evidence.sources`  
   No sources cited: no links, dashboards, or sample sizes.  
   *Fix:* Cite where each number came from: a link, a dashboard name, a survey with n=.
   - *Example:* Source: Looker "Activation funnel" dashboard, Aug-Oct 2026.
10. **User research** (+2.4 pts) · `evidence.research`  
   No user research referenced: no interviews, surveys, tickets, or tests.  
   *Fix:* Reference the research behind the bet, even if it is five customer calls.
   - *Example:* In 9 of 12 churn interviews, admins named "manual invoice entry" as a top-3 pain.
11. **Unsupported claims** (+2.4 pts) · `evidence.unsupported-claims`  
   Unsupported claim: "Users want" with no data or source.  
   *Fix:* Replace each claim with the evidence, or move it to Assumptions to validate.
   - L11: “…workflows and seamlessly connects every team. Users want smarter tools. Everyone knows that the market demands AI. Stu…”<br>→ Replace "Users want" with the evidence (count, quote, link) or move it to Assumptions.
   - L11: “…that teams that leverage AI are more productive, and it is clear that our customers are asking for this — obviously, t…”<br>→ Replace "customers are asking for" with the evidence (count, quote, link) or move it to Assumptions.
   - L11: “…s. Everyone knows that the market demands AI. Studies show that teams that leverage AI are more productive, and it is…”<br>→ Replace "Studies show" with the evidence (count, quote, link) or move it to Assumptions.
   - L11: “…that teams that leverage AI are more productive, and it is clear that our customers are asking for this — obviously, t…”<br>→ Replace "it is clear that" with the evidence (count, quote, link) or move it to Assumptions.
12. **Baselines** (+2.4 pts) · `metrics.baseline`  
   No baselines: targets have nothing to be compared to.  
   *Fix:* Give the current value so the target means something.
   - *Example:* Median time-to-first-invoice: 3.2 days today -&gt; under 1 day.
13. **Timeframes** (+2.4 pts) · `metrics.timeframe`  
   Metrics have no timeframe: "eventually" is not a date.  
   *Fix:* Say when you will measure: "within 60 days of GA", "by end of Q2".
   - *Example:* ... measured 30 and 90 days after GA.
14. **Non-functional requirements** (+2.4 pts) · `testability.nfr`  
   No non-functional requirements (performance, availability, accessibility, security).  
   *Fix:* Add numbered non-functional requirements: performance, availability, accessibility, security.
   - *Example:* NFR1: Preview renders within 3 s (p95) for files up to 5,000 rows. NFR2: Meets WCAG 2.2 AA.
15. **Edge case section** (+2.4 pts) · `edge.section`  
   No Edge Cases / Error Handling section. Happy path only.  
   *Fix:* Add an "Edge cases &amp; errors" section. Engineers will find these cases anyway, later and more expensively.
   - *Example:* \#\# Edge cases / \| Case \| Behaviour \| / \| File &gt; 10 MB \| Reject with "File too large (max 10 MB)" \|
16. **Unhappy-path coverage** (+2.4 pts) · `edge.unhappy-paths`  
   No failure modes considered: no errors, timeouts, permissions, or invalid input.  
   *Fix:* Walk the flow and ask at each step: invalid input? no permission? timeout? duplicate? partial failure?
   - *Example:* If the upload times out after 30 s, show "Upload interrupted" with Retry; no partial invoices are created.
17. **Risks section** (+2.4 pts) · `risks.section`  
   No Risks / Assumptions / Dependencies section.  
   *Fix:* Add a "Risks &amp; assumptions" section. A PRD with zero risks is a PRD nobody has thought about.
   - *Example:* \#\# Risks / \| Risk \| Likelihood \| Mitigation \| / \| Suppliers use non-standard date formats \| High \| Detect format per column; manual override \|
18. **Mitigations** (+2.4 pts) · `risks.mitigation`  
   No mitigations or fallbacks anywhere.  
   *Fix:* Give every risk a mitigation or an early signal you will watch.
   - *Example:* Mitigation: ship behind a flag; kill switch reverts to manual entry within 5 minutes.
19. **Staged rollout** (+2.1 pts) · `rollout.staged`  
   Big-bang launch: no flag, beta, or staged ramp.  
   *Fix:* Stage the launch: flag, internal, beta / design partners, % ramp, GA.
   - *Example:* Behind flag import\_v2; internal week 1; 10% of accounts week 2; GA after 2 weeks with error rate &lt; 1%.
20. **Quantifies the cost** (+2 pts) · `problem.quantified`  
   The problem has no numbers: no cost, frequency, or size of pain.  
   *Fix:* Put a number on the pain: hours lost, tickets per week, revenue at risk, drop-off rate.
   - *Example:* ... 31% of trial users abandon setup at the CSV import step (Mixpanel, last 90 days).
21. **Problem before solution** (+2 pts) · `problem.not-solution`  
   The problem statement opens with the solution.  
   *Fix:* Lead with the user pain; move "we will build X" to the Solution section.
   - L11: “We will build an intelligent insights layer that seamlessly integrates with existing workflows and seamlessly connects…”<br>→ Start with the pain: "\[Role\] cannot \[job\] because \[cause\], costing \[number\]."
22. **Open questions section** (+2 pts) · `questions.section`  
   No Open Questions section. Either everything is decided, or nothing is tracked.  
   *Fix:* Add an "Open questions" section. Honest unknowns build more trust than false certainty.
   - *Example:* \#\# Open questions / \| Question \| Owner \| Due \| / \| Do we support multi-currency invoices in v1? \| @sam \| Nov 20 \|
23. **Phasing** (+1.8 pts) · `scope.phasing`  
   No phasing: no MVP, v1/v2, or fast-follow split.  
   *Fix:* Split must-haves from later: v1, v2, fast-follow.
   - *Example:* Phase 2 (fast-follow): saved mapping templates shared across a workspace.
24. **Job to be done** (+1.6 pts) · `persona.jtbd`  
   The user's job / goal is never stated.  
   *Fix:* State the job in the user's words: "When \[situation\], I want to \[motivation\], so I can \[outcome\]."
   - *Example:* When I close the books at month-end, I want supplier invoices already coded, so I can finish in one day.
25. **Not "everyone"** (+1.6 pts) · `persona.not-everyone`  
   Target audience is "Everyone".  
   *Fix:* Pick a primary segment. "All users" means nobody is designing for anyone.
   - L11: “…onnects every team. Users want smarter tools. Everyone knows that the market demands AI. Studies show that teams that…”<br>→ Replace "Everyone" with a named segment, e.g. "admins at 50-500 seat accounts".
   - L15: “Our vision is to empower every user to harness the power of AI. By fostering synergy between human intuition and machin…”<br>→ Replace "every user" with a named segment, e.g. "admins at 50-500 seat accounts".
   - L19: “All users. The Smart Insights Hub is designed for everyone, from beginners to power users, across all industries and co…”<br>→ Replace "All users" with a named segment, e.g. "admins at 50-500 seat accounts".
   - L19: “All users. The Smart Insights Hub is designed for everyone, from beginners to power users, across all industries and co…”<br>→ Replace "everyone" with a named segment, e.g. "admins at 50-500 seat accounts".
26. **Empty / loading / first-run states** (+1.6 pts) · `edge.empty-loading`  
   No empty, loading, or first-run states specified.  
   *Fix:* Specify empty, loading and first-run states for every new screen.
   - *Example:* Empty state: "No imports yet" with a sample CSV download link.
27. **Numeric limits** (+1.6 pts) · `edge.limits`  
   No numeric limits (max size, max items, rate limits).  
   *Fix:* Put numbers on the boundaries: max file size, max rows, max items, min length.
   - *Example:* Max 5,000 rows and 10 MB per file; at most 3 concurrent imports per workspace.
28. **Dependencies** (+1.6 pts) · `risks.dependencies`  
   No dependencies named: no teams, services, or vendors.  
   *Fix:* List the teams, services and vendors this depends on, with an owner for each.
   - *Example:* Depends on: Payments team exposing the /suppliers API by Oct 15 (owner: @dana).
29. **Assumptions** (+1.6 pts) · `risks.assumptions`  
   No assumptions stated. Every PRD has them; this one hides them.  
   *Fix:* Write down what must be true for this to work, and how you will check it.
   - *Example:* Assumption: 80% of supplier CSVs use one of 6 known layouts (validate with 50 sample files before build).
30. **Listed questions** (+1.5 pts) · `questions.items`  
   Items in the questions section (list/table rows or lines ending in "?"). &gt;= 2 = 3, 1 = 1.5.  
   *Fix:* List each open question as its own item.
   - *Example:* - Should rejected rows be downloadable as a CSV?
31. **Dangling TBDs** (+1.5 pts) · `questions.dangling-tbd`  
   Untracked "TBD".  
   *Fix:* Move each TBD into Open Questions with an owner, or resolve it.
   - L43: “Launch: TBD. Pricing: TBD. Data sources: TBD.”<br>→ Move to Open Questions: "\[question\]? Owner: @name, decide by \[date\]."
   - L43: “Launch: TBD. Pricing: TBD. Data sources: TBD.”<br>→ Move to Open Questions: "\[question\]? Owner: @name, decide by \[date\]."
   - L43: “Launch: TBD. Pricing: TBD. Data sources: TBD.”<br>→ Move to Open Questions: "\[question\]? Owner: @name, decide by \[date\]."
32. **Unbounded scope words** (+1.4 pts) · `scope.unbounded`  
   Open-ended scope: "etc.".  
   *Fix:* Finish the list. "etc." hides scope that someone will have to build.
   - L24: “Robust natural language querying, etc.”<br>→ Replace "etc." with the complete list, and move the rest to Non-goals.
   - L28: “Holistic reporting across various data sources and more”<br>→ Replace "various" with the complete list, and move the rest to Non-goals.
   - L28: “Holistic reporting across various data sources and more”<br>→ Replace "and more" with the complete list, and move the rest to Non-goals.
33. **Post-launch measurement** (+1.4 pts) · `rollout.measurement`  
   No instrumentation or post-launch readout plan.  
   *Fix:* Say which events you will instrument, where the dashboard lives, and when the readout happens.
   - *Example:* Events: import\_started, import\_completed, import\_failed. Readout 30 days after GA.
34. **Dates &amp; owners** (+1.4 pts) · `rollout.dates-owners`  
   No dates or owners on the plan.  
   *Fix:* Attach dates and a named owner (DRI) to each milestone.
   - *Example:* Beta: 2027-01-12 (DRI: @priya). GA: 2027-02-02.
35. **Cliche phrases** (+1.4 pts) · `slop.phrases`  
   Cliche: "In today's fast-paced". Delete the throat-clearing opener.  
   *Fix:* Delete throat-clearing phrases; start with the point.
   - L5: “In today's fast-paced digital landscape, teams need a seamless, robust, and intuitive way to unlock the full potential…”<br>→ digital landscape, teams need a seamless, robust, and intuitive way to unlock the full potential of their data.
   - L5: “…need a seamless, robust, and intuitive way to unlock the full potential of their data. The Smart Insights Hub is a cut…”<br>→ In today's fast-paced digital landscape, teams need a seamless, robust, and intuitive way to \[state the outcome\] of their data.
   - L7: “…ts seamlessly across the entire user journey. It's important to note that this initiative represents a paradigm shift…”<br>→ that this initiative represents a paradigm shift in how we think about analytics — not just a feature, but a holistic ecosystem.
   - L15: “…our comprehensive platform strategy and, arguably, a key differentiator in the ever-evolving competitive landscape tha…”<br>→ By fostering synergy between human intuition and machine intelligence, we will elevate the user experience to the next level and create a truly delightful, fri…
36. **Specific segment** (+1.2 pts) · `persona.specific`  
   A role is named but never qualified (size, plan, context, count).  
   *Fix:* Qualify the role: company size, plan, frequency, context, or count of accounts.
   - L19: “All users. The Smart Insights Hub is designed for everyone, from beginners to power users, across all industries and co…”
37. **Guardrail metric** (+1.2 pts) · `metrics.guardrail`  
   No guardrail metric.  
   *Fix:* Add a guardrail so the team cannot win the metric by breaking something else.
   - *Example:* Guardrail: support tickets tagged "import" must not increase above 30/week.
38. **Requirement IDs** (+1.2 pts) · `testability.ids`  
   Requirements have no IDs to reference in tickets and tests.  
   *Fix:* Number requirements so tickets, tests and reviews can refer to them.
   - *Example:* R3, FR-12, US-4
39. **Weak modal verbs** (+1.2 pts) · `testability.weak-modals`  
   Weak modal "should" makes the obligation ambiguous.  
   *Fix:* Use "shall"/"must" for requirements; move "may/could" items to Open Questions or Later.
   - L29: “The system should be fast and easy to use”<br>→ The system shall be fast and easy to use
   - L30: “Insights should be accurate and appropriate for each user”<br>→ Insights shall be accurate and appropriate for each user
40. **Names who has the problem** (+1 pts) · `problem.who`  
   The problem only mentions generic "team". Which users?  
   *Fix:* Name the person who feels the pain, with a qualifier (segment, size, context).
   - L11: “…sting workflows and seamlessly connects every team. Users want smarter tools. Everyone knows that the market demands A…”
41. **Owners or due dates** (+1 pts) · `questions.owners`  
   Questions carry an owner or due date (owner, @handle, "by &lt;date&gt;", due, decided) = 2.  
   *Fix:* Give each question an owner and a due date, or it will still be open at launch.
   - *Example:* - Multi-currency in v1? Owner: @sam, decide by Nov 20.
42. **Something was cut** (+0.9 pts) · `scope.explicit-cut`  
   Nothing is shown as cut or deferred.  
   *Fix:* Show the trade-off: name one thing you deliberately cut and why.
   - *Example:* Deferred: Excel (.xlsx) upload, because 92% of uploads in the beta were CSV.
43. **Em-dash density** (+0.7 pts) · `slop.em-dash`  
   Em dash.  
   *Fix:* Use full stops and commas. Heavy em-dash use is a strong generated-text tell.
   - L5: “…lutionize how users interact with information — empowering them to make data-driven decisions with unprecedented speed…”<br>→ In today's fast-paced digital landscape, teams need a seamless, robust, and intuitive way to unlock the full potential of their data. The Smart Insights Hub is…
   - L7: “…ant to note that this initiative represents a paradigm shift in how we think about analytics — not just a feature, but…”<br>→ This game-changing feature will leverage state-of-the-art machine learning to deliver actionable insights seamlessly across the entire user journey. It's impor…
   - L11: “…that teams that leverage AI are more productive, and it is clear that our customers are asking for this — obviously, t…”<br>→ We will build an intelligent insights layer that seamlessly integrates with existing workflows and seamlessly connects every team. Users want smarter tools. Ev…
   - L15: “…and transformative experience that users love — one that will potentially become a cornerstone of our comprehensive pl…”<br>→ Our vision is to empower every user to harness the power of AI. By fostering synergy between human intuition and machine intelligence, we will elevate the user…
44. **Triplet lists** (+0.7 pts) · `slop.triplets`  
   Triplet: "seamless, robust, and intuitive".  
   *Fix:* Generated prose loves threes. Keep the one item that matters, or make it a real list.
   - L5: “…'s fast-paced digital landscape, teams need a seamless, robust, and intuitive way to unlock the full potential of thei…”<br>→ Keep the one adjective you can measure, and give it a number.
   - L5: “…onize how users interact with information — empowering them to make data-driven decisions with unprecedented speed, cl…”<br>→ Keep the one adjective you can measure, and give it a number.
   - L15: “…perience to the next level and create a truly delightful, frictionless, and transformative experience that users love…”<br>→ Keep the one adjective you can measure, and give it a number.
   - L25: “Intuitive, user-friendly, and beautiful visualizations”<br>→ Keep the one adjective you can measure, and give it a number.
45. **Filler openers** (+0.7 pts) · `slop.filler-openers`  
   Filler opener "Additionally".  
   *Fix:* Delete the connective; the sentence works without it.
   - L47: “Additionally, it will streamline workflows.”<br>→ It will streamline workflows.
   - L47: “Furthermore, it will unlock new revenue streams.”<br>→ It will unlock new revenue streams.
   - L47: “Moreover, it will foster a culture of curiosity.”<br>→ It will foster a culture of curiosity.
   - L47: “Ultimately, this is a game-changer that will delight our users and move the needle for the business — and at the end of…”<br>→ This is a game-changer that will delight our users and move the needle for the business — and at the end of the day, that is what matters most.
46. **Length** (+0.6 pts) · `readability.length`  
   Only 414 words: too short to specify a feature.  
   *Fix:* Aim for 500-3,500 words. Cut repetition; link out to research instead of pasting it.
   - *Example:* Move the competitive teardown to an appendix link.
47. **Decisions &amp; alternatives** (+0.5 pts) · `questions.decision-log`  
   No decisions or alternatives recorded.  
   *Fix:* Record the main decision and the alternative you rejected, with one line of why.
   - *Example:* Decision: build a CSV importer, not an email-forwarding parser (rejected: 3x effort, lower accuracy).
48. **Hedging** (+0.4 pts) · `slop.hedging`  
   Hedge: "potentially". Commit or remove.  
   *Fix:* Commit, quantify, or move the uncertainty to Open Questions.
   - L15: “…ve experience that users love — one that will potentially become a cornerstone of our comprehensive platform strategy…”<br>→ By fostering synergy between human intuition and machine intelligence, we will elevate the user experience to the next level and create a truly delightful, fri…
   - L15: “…e of our comprehensive platform strategy and, arguably, a key differentiator in the ever-evolving competitive landscap…”<br>→ By fostering synergy between human intuition and machine intelligence, we will elevate the user experience to the next level and create a truly delightful, fri…
49. **Sentence length** (+0.3 pts) · `readability.sentence-length`  
   58-word sentence.  
   *Fix:* Keep sentences under ~20 words. One claim per sentence.
   - L15: “By fostering synergy between human intuition and machine intelligence, we will elevate the user experience to the next…”<br>→ By fostering synergy between human intuition and machine intelligence, we will elevate the user experience to the next level and create a truly delightful, fri…

[![PRD score: 18](https://img.shields.io/badge/PRD%20score-18-red)](https://github.com/yashkkapilesh/prdroast)
