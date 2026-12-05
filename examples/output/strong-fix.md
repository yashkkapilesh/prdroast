# PRD score: 97/100 (A+, Ship it)

**Bulk CSV Invoice Import** · `examples/strong-prd.md` · 1228 words · 9 findings

## Scorecard

| Dimension | Score | | Weight |
| --- | ---: | --- | ---: |
| Problem clarity | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 10 |
| Evidence & sources | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 8 |
| Target user / persona | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 8 |
| Measurable success metrics | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 12 |
| Scope & non-goals | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 9 |
| Requirements testability | 8.1 | ▰▰▰▰▰▰▰▰▱▱ | 12 |
| Edge cases & unhappy paths | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 8 |
| Risks, dependencies & assumptions | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 8 |
| Rollout & measurement plan | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 7 |
| Open questions & decisions | 9.0 | ▰▰▰▰▰▰▰▰▰▱ | 5 |
| Readability & length | 9.5 | ▰▰▰▰▰▰▰▰▰▰ | 6 |
| AI-slop tells | 10.0 | ▰▰▰▰▰▰▰▰▰▰ | 7 |
| **Overall** | **97/100** | | 100 |

## Fix list (prioritised)

1. **Measurable requirements** (+1.1 pts) · `testability.measurable`  
   Requirement has no condition, observable outcome, or number.  
   *Fix:* Rewrite each requirement as condition + observable outcome + number.
   - L69: “R5 \| The system shall let the admin download rejected rows as a CSV with an added "error" column.”<br>→ When \[condition\], \| The system shall let the admin download rejected rows as a CSV with an added "error" column \[measurable threshold, e.g. within 2 s / 100% o…
   - L70: “R6 \| Saved mapping templates should be available to every admin in the same workspace.”<br>→ When \[condition\], \| Saved mapping templates shall be available to every admin in the same workspace \[measurable threshold, e.g. within 2 s / 100% of items\].
   - L71: “R7 \| The column mapping screen shall be intuitive for first-time admins.”<br>→ When \[condition\], \| The column mapping screen shall be intuitive for first-time admins \[measurable threshold, e.g. within 2 s / 100% of items\].
2. **Vague adjectives in requirements** (+0.6 pts) · `testability.vague-adjectives`  
   Untestable adjective "intuitive" in a requirement.  
   *Fix:* Replace each adjective with the threshold a tester would check.
   - L71: “R7 \| The column mapping screen shall be intuitive for first-time admins.”<br>→ R7 \| The column mapping screen shall be \[N\]% task success in a 5-user usability test for first-time admins.
3. **Weak modal verbs** (+0.6 pts) · `testability.weak-modals`  
   Weak modal "should" makes the obligation ambiguous.  
   *Fix:* Use "shall"/"must" for requirements; move "may/could" items to Open Questions or Later.
   - L70: “R6 \| Saved mapping templates should be available to every admin in the same workspace.”<br>→ R6 \| Saved mapping templates shall be available to every admin in the same workspace.
4. **Dangling TBDs** (+0.5 pts) · `questions.dangling-tbd`  
   Untracked "TBD".  
   *Fix:* Move each TBD into Open Questions with an owner, or resolve it.
   - L52: “Availability on the Starter plan: TBD.”<br>→ Move to Open Questions: "\[question\]? Owner: @name, decide by \[date\]."
5. **Sentence length** (+0.3 pts) · `readability.sentence-length`  
   42-word sentence.  
   *Fix:* Keep sentences under ~20 words. One claim per sentence.
   - L20: “Bulk import is also the most common missing feature cited when Growth-plan accounts churn, and because those accounts a…”<br>→ Bulk import is also the most common missing feature cited when Growth-plan accounts churn. Those accounts are the ones most likely to expand to the Scale plan,…

[![PRD score: 97](https://img.shields.io/badge/PRD%20score-97-brightgreen)](https://github.com/yashkkapilesh/prdroast)
