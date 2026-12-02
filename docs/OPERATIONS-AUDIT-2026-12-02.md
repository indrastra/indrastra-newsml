# Live operations audit — 2 December 2026

## Scope

Read-only inspection of the Cloudflare Worker configuration and production D1 database, plus a live fetch of the Blogger Atom page at the persisted continuation URL. The audit did not alter production records, cursor values, schedules or Worker settings.

## Verified live configuration

| Item | Observed value |
|---|---|
| Worker | `indrastra-newsml` |
| D1 database | `indrastra-newsml` |
| D1 binding | `DB` |
| Cron | `*/5 * * * *` |
| Observability | Enabled |
| Persistent invocation logs | Enabled |
| Trace persistence | Enabled; trace collection disabled |

## D1 snapshot

| Table | Rows |
|---|---:|
| `articles` | 4,971 |
| `article_identifiers` | 4,971 |
| `article_versions` | 4,992 |
| `sync_runs` | 294 |

Data-integrity checks:
- Duplicate Blogger source IDs: 0.
- Blogger articles missing a Blogger identifier: 0.
- Articles missing an article-version row: 0.
- Articles missing publication or update timestamps: 0.
- Articles missing body text: 0.

## Backfill cursor verification

At the first live audit point, `ingestion_state.next_url` pointed to Blogger `start-index=3001`, with `backfill_complete=0`.

A live fetch of that exact Atom URL returned 100 entry elements and a `rel="next"` link containing `start-index=3101`. All 100 Blogger source IDs from page 3001 were found in production D1.

Sync run #294 completed:
- Started: 2026-12-02 14:55:40 UTC
- Completed: 2026-12-02 14:56:58 UTC
- Status: `completed`
- Entries seen: 100
- Articles created: 0
- Articles updated: 0
- Error: none

Immediately after run #294, production D1 showed `next_url=start-index=3101` and `backfill_complete=0`. The cursor advanced from 3001 to 3101 after the page was processed. The earlier documentation snapshot reporting 3301 could not be corroborated and is treated as stale/unverified, not proof of a live cursor regression.

## Code and standards remediation

PR #3 (`fix/backfill-newsml-236`) was merged and its implementation deployed to production. The deployed Worker version is `752a69a8-f0df-4309-b1f1-82f757d10b09`; deployment ID `112c0151-64e8-4de6-8353-672f1adf7f54`. It contains:
- Forward-only pagination cursor validation and exact page-entry progression checks.
- Approved feed identity checks and pagination-loop detection.
- Compare-and-swap D1 cursor updates to prevent stale/concurrent invocations from overwriting a newer cursor.
- Correct incremental-mode behavior: once backfill is complete, check only the newest page without clearing the completion flag or restarting archive pagination.
- NewsML-G2 2.36 Power NewsItem generator using the News Architecture namespace.
- Correct IPTC `ninat:text` and `stat:usable` QCodes.
- Pinned official IPTC 2.36 Power XSD, its `xml.xsd` dependency and Catalog 42.
- XML 1.0 control-character filtering, escaping, version metadata and publisher mapping.
- Node unit tests, generated XML fixture, XSD/catalog validation and GitHub Actions CI.
- A safe public `/health` payload with backfill mode, cursor and last-run summary; latest failed run maps to HTTP 503 without exposing internal error text.

**CI passed:** run #47 passed all eleven Node unit tests and local schema/catalog validation. Run #49 additionally validated the live production `/health` and `/article/1.xml` responses against the pinned IPTC 2.36 Power XSD and Catalog 42. The live XML endpoint returned HTTP 200 with the NewsML-G2 NewsItem media type and `standardversion="2.36"`.

## Required remaining work

### P0 — Backfill
- [x] Verify the exact live Blogger `rel="next"` link at cursor 3001.
- [x] Verify the 100 entries at cursor 3001 already exist in D1.
- [x] Verify run #294 completed and advanced the cursor to 3101.
- [x] Add forward-only cursor checks, exact page progression and compare-and-swap writes.
- [ ] Continue historical backfill to the terminal page.
- [ ] Reconcile unique source IDs and canonical URLs against the completed source archive.
- [ ] Verify incremental ingestion after backfill completion.

### P1 — NewsML-G2 2.36
- [x] Pin official IPTC 2.36 Power XSD and XML dependency.
- [x] Pin IPTC Catalog 42.
- [x] Implement the 2.36 Power NewsItem generator.
- [x] Add generated XML fixture and validation scripts.
- [x] Pass XSD and Catalog 42 validation in CI.
- [x] Merge PR #3 and deploy the Worker.
- [x] Validate the live public XML endpoint against the pinned XSD and Catalog 42.

### P2 — Automated quality and operations
- [x] Add parser/pagination and XML generator unit tests.
- [x] Add GitHub Actions CI.
- [ ] Add ingestion integration tests against a staging D1 database.
- [ ] Add failure and no-progress alert delivery.
- [x] Document backup/export and restore procedures.
- [ ] Configure and verify actual backup/export retention.
- [ ] Verify all public routes externally after deployment.

## Safety constraints

- No destructive D1 migration or reset.
- No manual cursor change was made.
- The five-minute schedule was left unchanged.
- Production Worker deployment is held until final review and merge.
- Do not claim backfill completion before source reconciliation.


## Post-deployment verification — 2 December 2026, 15:13 UTC

- Worker version `752a69a8-f0df-4309-b1f1-82f757d10b09` was deployed; deployment ID `112c0151-64e8-4de6-8353-672f1adf7f54`.
- The D1 binding, compatibility date, observability configuration and five-minute cron were preserved.
- The one-off D1 SQL export completed before deployment. Long-term backup retention is not yet configured.
- Live `/health`, `/api/v1`, `/api/v1/articles/1` and `/article/1.xml` requests returned HTTP 200.
- The live XML response has the NewsML-G2 2.36 News Architecture namespace, `standardversion="2.36"`, and `application/vnd.iptc.g2.newsitem+xml` content type.
- GitHub Actions run #49 validated the live production NewsItem against the pinned IPTC 2.36 Power XSD and Catalog 42. All checks passed.
- Latest D1 snapshot: 4,971 articles, 4,971 identifiers, 4,992 versions and 297 sync runs. The cursor is `start-index=3301`, `backfill_complete=0`. Run #297 was still running at the 15:13 UTC check; the last completed run #296 saw 100 entries and created/updated zero records.
- The five-minute schedule remains active. Historical backfill is still in progress.


## Ingestion performance mitigation — 2 December 2026, 15:17 UTC

The live Blogger page at start-index 3301 with `max-results=100` was approximately 1.86 MB and the corresponding scheduled run #297 remained active beyond the normal 45–80 second range. To reduce Worker execution risk, PR #5 was merged and deployed:

- Blogger page size is now capped at 25 entries per invocation. The importer preserves the existing `start-index` and overrides only `max-results`.
- Cursor validation checks the next start-index against the actual entry count, so the new 25-entry pages advance by 25 and cannot silently skip a page.
- `/health` now reports a running ingestion as degraded after ten minutes; it returns HTTP 503 for a failed or stale run.
- The existing importer recovery threshold remains 15 minutes. A stale run is marked failed by the next scheduled invocation and the same committed cursor is retried.

Current deployed Worker version: `7ef86542-af47-430a-884d-0999119ea42f`; deployment ID: `7d45f1dc-5754-4d85-8223-61914cd270ca`. The D1 binding, data and five-minute cron remain unchanged. Run #297 was still active at the 15:17 UTC check; its cursor was not manually modified.

At 15:20:42 UTC, the public `/health` endpoint correctly changed to `status=degraded` and marked run #297 as `stale=true` after 602 seconds. The cursor remained at 3301. The scheduled importer recovery threshold is 15 minutes; the next eligible scheduled invocation should mark run #297 failed and retry the same cursor using the 25-entry page limit. No manual database update was made.


## Follow-up check — 2 December 2026, 15:25 UTC

- Current Worker version: `7ef86542-af47-430a-884d-0999119ea42f`; deployment: `7d45f1dc-5754-4d85-8223-61914cd270ca`.
- Cron configuration remains `*/5 * * * *`.
- D1 remains at 4,971 articles, 4,971 identifiers and 4,992 versions. The cursor is still `start-index=3301`, `backfill_complete=0`.
- Run #297 is still marked `running`, started at 15:10:40.285 UTC, with zero records seen. At 15:25 UTC it had exceeded the 15-minute stale-run recovery threshold.
- The public health endpoint returned HTTP 503 and `status=degraded`, correctly reporting run #297 as stale. No subsequent run was visible at the 15:25 UTC check. Automatic recovery is therefore **not yet verified**; no manual D1 cursor or status update was made.
- Cloudflare R2 bucket listing returned error 10042: R2 must first be enabled through the Cloudflare Dashboard. No existing R2 destination is available to this account session. No bucket was created and no storage or notification cost was incurred.
- Long-term backup retention and external alert delivery remain blocked on approved storage/retention and notification destinations. The existing one-off SQL export and recovery runbook remain the only verified backup safeguards.

### Scheduled recovery timing diagnosis — 2 December 2026, 15:28 UTC

Cloudflare persistent Worker telemetry confirms the five-minute Cron is firing normally. The 15:25:39.881 UTC scheduled invocation returned `status=skipped`, `reason=another ingestion is active`, `activeRunId=297`. Run #297 had started at 15:10:40.285 UTC, so this invocation occurred approximately 0.4 seconds before the importer's 15-minute stale threshold and correctly did not mark it failed. This is a timing boundary, not evidence that Cron stopped. The next scheduled invocation at approximately 15:30:39 UTC should cross the threshold, mark #297 failed and retry from the unchanged cursor. This retry remains to be verified. No D1 data or run status was manually changed.


## Automatic stale-run recovery verified — 2 December 2026, 15:30:51 UTC

- Scheduled invocation at 15:30:39.531 UTC automatically marked abandoned run #297 failed at 15:30:38.996 UTC with diagnostic `Recovered stale run after worker interruption`.
- The same scheduled invocation created run #298 and fetched the retried page at start-index 3301 using `max-results=25`.
- Run #298 completed at 15:30:51.411 UTC: 25 entries seen, 0 created, 0 updated, no error.
- The D1 continuation URL advanced monotonically from `start-index=3301` to `start-index=3326&max-results=25`; `backfill_complete=0` remains unchanged.
- Counts remain 4,971 articles, 4,971 identifiers and 4,992 versions. This is expected because the 25 source IDs were already represented in D1; successful progress is demonstrated by the cursor advance and completed run, not by record creation.
- Public `/health` returned HTTP 200 with `status=ok`, database connected, run #298 completed and `nextStartIndex=3326`.
- Recovery is verified. Continue the 5-minute schedule and do not restore the six-hour cadence until the source's terminal page and reconciliation checks are complete.


## Archive size and provisional reconciliation baseline — 2 December 2026, 15:33 UTC

- A live fetch of Blogger Atom at `start-index=3326&max-results=25` returned HTTP 200, 25 entry elements and `openSearch:totalResults=5218`.
- The response's `rel="next"` link advances to `start-index=3351&max-results=25`.
- D1 contains 4,971 Blogger articles and 4,971 distinct Blogger source IDs. The difference from the feed-reported total is 247 entries. This is a **provisional reconciliation gap**, not a conclusion that 247 published articles are missing: the feed total may include records that the importer correctly excludes, duplicates or records without the required ID/title/alternate URL.
- The importer has not reached the terminal page. Issue #8 tracks completion of pagination and a full source-ID/canonical-URL reconciliation. Do not set `backfill_complete=1` based only on this count comparison.

## Landing-page refresh deployment — 2 December 2026, 15:32:47 UTC

- PR #7 was merged after CI run #57 passed all eleven unit tests, local IPTC 2.36 XSD/Catalog 42 checks and live production endpoint validation.
- Worker version `2219d503-1c96-456f-8f43-cdc4fb9f6b54` (version number 26) was deployed; deployment ID `47840c7f-619f-4dc8-970f-eaddebc4be9f`.
- This was a code-content-only update to align the Worker-served landing page with verified operations status. Compatibility date `2026-12-01`, D1 binding `DB` (same database ID), `APP_ENV=prototype`, five-minute cron, observability and persistent invocation logs were verified unchanged.
- Post-deployment external smoke tests returned HTTP 200 for `/` and `/health`; `/article/1.xml` returned HTTP 200 with `application/vnd.iptc.g2.newsitem+xml`.
- Health remained `status=ok`, with run #298 completed and cursor `start-index=3326`.


## Final landing-page copy correction — 2 December 2026, 15:34 UTC

A post-deployment content review found two stale phrases in the landing page: recovery was still described as under investigation, and the run #47 test count was stated as ten. Both Worker-served and static landing-page sources now state that stale-run recovery was verified at 15:30:39 UTC and that run #47 passed eleven unit tests. The correction is documentation/UI copy only; ingestion logic is unchanged.

Current Worker version: `e3a02d79-2453-4bb8-b805-5f226ef476ce` (version 27); deployment ID: `dab77657-028c-4e1d-b9f0-4173a65cdaf1`.


## Backfill continuation and Worker version 28 — 2 December 2026, 15:36 UTC

- Run #299 started at 15:35:40.244 UTC and completed at 15:36:01.764 UTC.
- It processed 25 entries from `start-index=3326`, created 0 and updated 0 records, and advanced the persisted cursor to `start-index=3351&max-results=25`.
- D1 now contains 4,971 articles, 4,971 identifiers, 4,992 versions and 299 sync runs. `backfill_complete=0`.
- The public health endpoint returned HTTP 200/status=ok and reported run #299 completed, cursor 3351.
- The Worker landing-page copy correction was deployed as version `8595d320-abe6-4e5d-9fa1-da49e94ba539` (version number 28), deployment ID `ccf742fb-ea73-4c0e-8975-cc9595e1cdd6`. Five-minute cron, D1 binding, APP_ENV, compatibility date and observability settings were preserved.
- External smoke tests after deployment: `/` HTTP 200, `/health` HTTP 200, `/article/1.xml` HTTP 200 with the IPTC NewsML-G2 media type. The landing page no longer states that stale-run recovery is under investigation and now refers to all eleven tests.
- Historical backfill and the provisional 247-entry source reconciliation difference remain open under issue #8.


## Later backfill and integrity check — 2 December 2026, 15:45 UTC

- Run #301 completed at 15:45:54.139 UTC after processing 25 entries from start-index 3376; cursor advanced to 3401.
- Run #300 also completed successfully at 15:40:55.369 UTC after processing 25 entries from start-index 3351.
- D1 counts: 4,971 articles, 4,971 identifiers, 4,992 versions. No D1 data or cursor values were manually edited.
- Read-only integrity queries found zero duplicate source-ID groups, zero articles without an identifier, and zero orphan identifiers.
- Live Blogger Atom request for start-index 3401 returned HTTP 200, 25 entries, totalResults=5218 and a rel=next URL advancing to 3426.
- Production `/health` returned HTTP 200/status=ok and nextStartIndex=3401.
- PR #11 documentation has been refreshed to this snapshot; backfill/reconciliation remains open under issue #8.
