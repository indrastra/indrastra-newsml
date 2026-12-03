# Historical archive reconciliation audit — 3 December 2026

## Scope

Read-only verification of the production D1 database and the live Blogger Atom feed. No D1 records, ingestion cursor, Worker settings or cron triggers were changed.

## Current production state

| Check | Verified result |
|---|---:|
| D1 articles | 5,037 |
| Distinct Blogger source IDs in D1 | 5,037 |
| Distinct canonical URLs in D1 | 5,037 |
| Article identifiers | 5,037 |
| Article versions | 5,059 |
| Articles without source IDs | 0 |
| Duplicate source-ID groups in D1 | 0 |
| Duplicate canonical-URL groups in D1 | 0 |
| Articles without version rows | 0 |
| Articles with at least one version | 5,037 |

The production ingestion state is `backfill_complete=1` with `next_url=NULL`. The five most recent scheduled runs (#580–#584) completed successfully. Latest run #584 completed at 2026-12-03 15:21:09 UTC after processing 25 entries, with zero creates, zero updates and no recorded error.

## Live source-feed verification

A live request to the Blogger Atom feed returned HTTP 200 and reported `openSearch:totalResults=5219`. This supersedes the earlier provisional figure of 5,218 recorded in issue #8.

The terminal request at:

`https://www.indrastra.com/feeds/posts/default?alt=atom&max-results=25&start-index=5201`

returned HTTP 200 with 19 Atom entries and no `rel="next"` link. All 19 Blogger source IDs on this terminal page were found in production D1. This confirms the terminal page boundary and that its entries are represented in the database.

## Reconciliation result and remaining proof

The current source-reported total is 5,219, while D1 contains 5,037 distinct source IDs and 5,037 distinct canonical URLs: a difference of 182.

The difference must **not** yet be described as 182 deleted, private, malformed or duplicate posts. The D1 uniqueness checks establish that stored rows are unique; they do not, by themselves, enumerate duplicate occurrences across every source-feed page. The terminal-page comparison confirms only the final 19 entries, not the complete 5,219-entry source-ID set.

A conclusive source-level reconciliation still requires a complete export or crawl of all Blogger Atom pages, followed by comparison of the complete source-ID and canonical-URL sets against D1. The resulting report must classify:
- repeated Blogger source IDs;
- repeated canonical URLs with different source IDs;
- source entries not represented in D1;
- entries that fail the importer's required ID/title/alternate-URL checks.

Do not infer the category or count of the 182-entry difference without this full-set comparison.

## Operational decision

- Historical pagination has reached the terminal page and the production importer is in incremental mode.
- Keep the existing five-minute cron unchanged until the full-set reconciliation is complete and the remaining acceptance checks in [issue #8](https://github.com/indrastra/indrastra-newsml/issues/8) pass.
- Do not manually edit `ingestion_state`.
- Do not close issue #8 or claim the 182-entry difference is explained.
- No production changes were made during this audit.

## Reproducibility

The D1 checks were executed against the production database using read-only SELECT statements. The final Blogger page was fetched live and its 19 source IDs were compared with the production `articles.source_id` values. The full-feed source-ID export/comparison remains the outstanding step.
