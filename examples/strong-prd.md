# PRD: Bulk CSV Invoice Import

| Field | Value |
| --- | --- |
| Owner (DRI) | @maya (PM) |
| Engineering lead | @jon |
| Status | In review |
| Target GA | 2027-02-15 |

## TL;DR

Finance admins enter supplier invoices one at a time. We will let them upload a CSV of up to 5,000 invoices, map columns once, fix errors inline, and import in one step. Goal: cut median entry time per invoice from 4.1 min to under 1 min within 60 days of GA.

## Problem

Finance admins at companies with 50-500 employees enter supplier invoices by hand. Today a typical admin keys in 180 invoices per month, copying fields from supplier spreadsheets into our invoice form. Median entry time is 4.1 minutes per invoice, about 12 hours per admin per month (Looker "Invoice entry funnel", Aug-Oct 2026).

Manual entry also causes errors. 6.8% of manually entered invoices are later edited for a wrong amount or due date, and 23% of "Billing" support tickets in Q3 were about correcting them (Zendesk tag `invoice-correction`, n=412).

Bulk import is also the most common missing feature cited when Growth-plan accounts churn, and because those accounts are the ones most likely to expand to the Scale plan, every churned account costs us both its current revenue and its expected upgrade. In 9 of 14 churn interviews this year, admins named "no bulk entry" as a top-3 reason for leaving (churn interview notes, linked in Appendix A).

## Evidence

- 412 support tickets in Q3 tagged `invoice-correction` (Zendesk).
- 61% of 230 survey respondents already keep invoices in a spreadsheet before entering them (in-app survey, Sept 2026, n=230).
- Usability test of the prototype with 6 admins: 5 of 6 imported a 200-row file without help; median 7 minutes end to end.
- Competitors A and B both offer CSV import; win/loss notes cite it in 11 lost deals (Salesforce report "Lost: missing feature").

## Target users

- **Primary:** finance admins at 50-500 employee companies on the Growth plan who enter more than 50 invoices a month (about 2,100 accounts).
- **Secondary:** bookkeepers at accounting firms who manage invoices for several client workspaces.

Job to be done: "When I close the books at month-end, I want to load all supplier invoices at once, so I can reconcile in one day instead of three."

## Goals and success metrics

| Metric | Baseline | Target | Timeframe | Source |
| --- | --- | --- | --- | --- |
| Median entry time per invoice | 4.1 min | < 1.0 min | 60 days after GA | Looker funnel |
| Share of invoices created via import (Growth plan) | 0% | >= 40% | 90 days after GA | Events |
| Invoices edited for amount/date within 7 days | 6.8% | <= 3% | 90 days after GA | Audit log |

**Guardrails:** "Billing" support tickets must not increase above 120 per month (baseline 104). Invoice form p95 latency must stay under 400 ms.

## Scope (v1)

- Upload a CSV or TSV file of up to 5,000 rows and 10 MB.
- Map file columns to invoice fields; save the mapping as a reusable template.
- Preview with row-level validation and inline fixes before import.
- Import valid rows; download rejected rows as a CSV with an error column.
- Availability on the Starter plan: TBD.

## Non-goals

- No PDF or image (OCR) import in v1. Deferred because 92% of beta files were CSV.
- No two-way sync with accounting software.
- No editing of invoices that were already imported (use the existing edit flow).
- We will not support Excel (.xlsx) uploads in v1; admins can export to CSV.

## Requirements

| ID | Requirement |
| --- | --- |
| R1 | When an admin uploads a file over 10 MB or 5,000 rows, the system shall reject it with the message "File too large (max 10 MB / 5,000 rows)". |
| R2 | When a file is uploaded, the system shall auto-suggest a mapping for each column whose header matches a known field name or alias. |
| R3 | The system shall validate every row and show the count of valid and invalid rows within 3 s (p95) for a 5,000-row file. |
| R4 | When the admin clicks Import, the system shall create invoices only for valid rows and show a summary with created and rejected counts. |
| R5 | The system shall let the admin download rejected rows as a CSV with an added "error" column. |
| R6 | Saved mapping templates should be available to every admin in the same workspace. |
| R7 | The column mapping screen shall be intuitive for first-time admins. |

**Non-functional:** NFR1: preview renders within 3 s (p95) for 5,000 rows. NFR2: the import screen meets WCAG 2.2 AA. NFR3: uploaded files are encrypted at rest and deleted after 30 days.

### Acceptance criteria

**Scenario: valid file**
- Given a CSV with 200 valid rows and a saved template
- When the admin clicks Import
- Then 200 invoices are created and the summary shows "200 created, 0 rejected"

**Scenario: partially invalid file**
- Given a CSV where 3 rows have no amount
- When the admin clicks Import
- Then 197 invoices are created, 3 rows are listed as rejected, and the rejected-rows CSV contains exactly those 3 rows

**Scenario: duplicate invoice numbers**
- Given a row whose supplier and invoice number already exist
- When the preview loads
- Then the row is flagged "Possible duplicate" and is excluded unless the admin ticks "Import anyway"

## Edge cases and errors

| Case | Behaviour |
| --- | --- |
| Empty file or header only | Show empty state: "No rows found" with a link to the sample CSV |
| Unknown date format | Ask the admin to pick the format for that column; no guessing |
| Upload times out after 30 s | Show "Upload interrupted" with Retry; nothing is created |
| Network drops during import | Import runs server-side and is idempotent; the admin sees the result on return |
| Admin lacks the "Create invoice" permission | Upload button is disabled with a tooltip explaining why |
| Two admins import the same file | Second import flags all rows as duplicates |
| Currency differs from workspace currency | Row is rejected with "Currency not supported in v1" |

## Risks and assumptions

| Risk | Likelihood | Mitigation |
| --- | --- | --- |
| Suppliers use inconsistent date and number formats | High | Per-column format picker; validate with 50 real files before build |
| Large imports slow down the invoice database | Medium | Batch inserts of 500 rows; load test at 10x expected peak |
| Admins import duplicates and lose trust | Medium | Duplicate detection on supplier + invoice number; rollback of a whole import within 24 h |

**Assumptions:** we assume 80% of supplier files fit one of 6 known layouts (validate with the 50-file sample). We believe admins will save templates if mapping takes under 2 minutes.

**Dependencies:** the Platform team's background job queue (owner: @lee, ready by 2027-01-10). No third-party vendors.

## Rollout and measurement

1. Behind feature flag `invoice_csv_import`; internal dogfood in week 1.
2. Beta with 15 design partners from the churn-risk list in weeks 2-3.
3. 25% of Growth-plan accounts in week 4, then GA on 2027-02-15 if the import error rate is under 2%.

Instrumentation: events `import_started`, `import_validated`, `import_completed`, `import_failed` with row counts. Dashboard: Looker "CSV import". Readout 30 and 90 days after GA (owner: @maya). Kill switch: turning the flag off hides the entry point within 5 minutes.

## Alternatives considered

- **Email-forwarding parser:** rejected because accuracy was 71% in the spike and effort was 3x.
- **Accounting-software sync first:** deferred to phase 2; only 18% of target accounts use a supported tool.

## Open questions

| Question | Owner | Decide by |
| --- | --- | --- |
| Should templates be shareable across workspaces for bookkeepers? | @maya | 2026-12-20 |
| Do we allow imports during month-end lock? | @jon | 2027-01-05 |

## Appendix A

Churn interview notes and survey export: https://example.com/research/invoice-import
