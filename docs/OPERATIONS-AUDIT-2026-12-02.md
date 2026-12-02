# Live operations audit — 2 December 2026

## Scope

Read-only inspection of the Cloudflare Worker configuration and the production D1 database. No production records, cursor values, schedules or Worker settings were changed during this audit.

## Verified live configuration

| Item | Observed value |
|---|---|
| Worker | `indrastra-newsml` |
| D1 database | `indrastra-newsml` |
| D1 binding | `DB` |
| Public hostname | `newsml.indrastra.com` (configured in project deployment records) |
| Cron | `*/5 * * * *` |
| Observability | Enabled |
| Persistent invocation logs | Enabled |
| Trace persistence | Enabled; tracing disabled |

## D1 snapshot

| Table | Rows |
|---|---:|
| `articles` | 4,971 |
| `article_identifiers` | 4,971 |
| `article_versions` | 4,992 |
| `sync_runs` | 293 |

The current ingestion state is:

- Source: `indrastra-blogger`
- `backfill_complete`: `0`
- `next_url`: Blogger feed URL with `start-index=3001`
- State updated: 2026-12-02 14:51:33 UTC

Latest inspected synchronization run:

- Run #293
- Started: 2026-12-02 14:50:39 UTC
- Completed: 2026-12-02 14:51:33 UTC
- Status: `completed`
- Entries seen: 100
- Articles created: 0
- Articles updated: 0
- Error: none

The previous project snapshot recorded a cursor of `start-index=3301`. The current cursor at `start-index=3001` is lower. This discrepancy must be resolved before claiming that the backfill is advancing. Several recent runs also processed 100 entries without creating or updating records. That may be expected for already-imported pages, but in combination with the cursor discrepancy it warrants investigation of the exact pagination links returned by Blogger.

## Code and standards findings

1. The repository Worker and deployed Worker both contain the legacy XML generator using `standardversion="2.33"` and a version-specific namespace.
2. The declared target is NewsML-G2 2.36, which uses the News Architecture namespace `http://iptc.org/std/nar/2006-10-01/`.
3. The XML route is not validated against the official 2.36 Power schema.
4. Catalog 42 is the target catalog and must be pinned locally/cached; do not make public XML delivery depend on an unversioned remote catalog fetch.
5. The current API and ingestion code have no automated regression test suite in the repository.
6. The current D1 baseline contains `articles`, `article_identifiers`, `article_versions`, `sync_runs` and `ingestion_state`. Preserve this live schema and data; use additive migrations only.

## Required remediation order

### P0 — Backfill correctness
- Capture and compare the exact Blogger `rel="next"` URL from each response.
- Confirm that `start-index` advances monotonically; detect repeated or regressed cursors and fail the run without overwriting a higher-watermark cursor.
- Confirm the Blogger feed's pagination semantics and final-page behavior.
- Reconcile unique source IDs, canonical URLs, missing identifiers, missing version-1 rows and duplicate source identities.
- Do not infer expected unique article count from Blogger's reported feed total.

### P1 — NewsML-G2 2.36
- Pin the official IPTC 2.36 Power XSD and all dependencies from the official release.
- Pin Catalog 42 and document its checksum and source URL.
- Implement a standards-conformant `newsItem` mapping using the News Architecture namespace, mandatory item metadata, catalog reference and correct date/time formats.
- Add schema validation and golden fixtures based on official 2.36 examples.
- Only then remove the prototype warning from the API and public site.

### P2 — Automated quality
- Add parser tests for namespaced Atom, escaped text, CDATA, missing optional values, malformed entries and alternate links.
- Add route tests for methods, missing records, pagination limits, escaping and XML content type.
- Add ingestion tests for duplicate handling, updates, version history, retry safety, stale-run recovery, invalid redirects and cursor regression.
- Run tests and schema validation in GitHub Actions.

### P3 — Operations and release
- Add failure and no-progress alerts.
- Document backup/export and restore procedures.
- Verify public health, discovery, list, detail and XML routes externally.
- Restore the six-hour schedule only after backfill is complete and reconciled.
- Complete a production-readiness checklist and update the public landing page from verified live state.

## Safety constraints

- No destructive D1 migration or reset.
- No cursor advancement or manual cursor repair without validating the source pagination chain.
- No change to the active five-minute cron until backfill behavior is understood.
- No claim of NewsML-G2 conformance before the 2.36 XSD test passes.
