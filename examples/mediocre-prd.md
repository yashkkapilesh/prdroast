# Saved Searches

**Author:** Product team
**Status:** Draft

## Background

Customers on the marketplace frequently run the same searches every day. Today they have to re-enter filters each time they come back, which is tedious. Several customers have mentioned this in support conversations and it came up in the last quarterly business review with two of our larger accounts.

We think saved searches will make the product stickier and reduce the time it takes buyers to find relevant listings. Competitors have had this feature for a while, so buyers probably expect it. About 30% of buyer sessions start with a search that the same buyer ran in the previous week, which suggests there is real demand for a faster way back to those results.

## Users

Buyers who use the marketplace regularly, especially procurement managers at mid-sized companies who search for the same categories of parts every week.

## Goals

- Make it easier for buyers to repeat searches
- Increase the number of returning buyers
- Reduce time to find a listing by 20%

## Proposed solution

Buyers can save any search (query plus filters) from the results page by clicking a "Save search" button. Saved searches appear in a new "Saved" tab in the left navigation. Buyers can rename or delete a saved search. Optionally, buyers can turn on email alerts to get notified when new listings match a saved search.

## Requirements

1. The user should be able to save a search from the results page.
2. Saved searches should show up in the Saved tab.
3. The user can rename and delete saved searches.
4. Users can enable email alerts for a saved search. Alerts should be sent in a timely manner.
5. The saved search list should load quickly and be easy to use.
6. A buyer can save up to 25 searches.

## User flow

1. Buyer runs a search and applies filters.
2. Buyer clicks "Save search" and gives it a name (defaults to the query text).
3. The search is added to the Saved tab.
4. Later, the buyer opens the Saved tab and clicks the search to re-run it with the same filters.
5. If alerts are on, the buyer gets an email when new matching listings appear.

## Design

Designs are in Figma (link to be added). The Save button sits next to the sort dropdown. The Saved tab uses the existing list component.

## Analytics

We will track how many searches are saved and how often saved searches are re-run, using our existing analytics events.

## Technical notes

Saved searches will be stored in the user service as a JSON blob containing the query and filter values. Alert matching will run as a nightly job that re-runs each saved search with alerts enabled and compares the results with the previous run. The email will use the existing notification templates.

## Launch

We plan to release this to all buyers in Q3 after QA signs off. Marketing will announce it in the monthly newsletter.

## Risks

- Email alerts could annoy users if they are too frequent. We may want a digest option.
- The search service team needs to expose a stable query format; we depend on them for this.

## Open questions

- Should alerts be daily or instant?
- Do we need to support sharing saved searches with teammates?
