# Deployment and operations

## Cloudflare

Worker name: `indrastra-newsml`  
Custom domain: `newsml.indrastra.com`  
D1 database: `indrastra-newsml`  
Runtime: Cloudflare Workers  
D1 binding name: `DB`

The Worker is deployed via the Cloudflare API. The repository's `wrangler.toml` records the Worker entrypoint, D1 binding and scheduled trigger.

## Current deployed routes

- `/` — project landing page (HTML embedded in Worker build)
- `/health` — health JSON
- `/api/v1` — endpoint discovery
- `/api/v1/articles` — published articles
- `/api/v1/articles/{id}` — article detail
- `/article/{id}.xml` — deployed NewsML-G2 2.36 Power NewsItem XML

## Scheduled ingestion

- Current cron: `*/5 * * * *` (every five minutes, UTC) while historical backfill is in progress.
- The importer processes one feed page of up to 25 entries per scheduled run and persists its continuation URL in `ingestion_state`.
- After backfill completion, the importer checks only the newest feed page and retains `backfill_complete=1`; this behavior is covered by the remediation code.
- Restore the normal six-hour cron (`0 */6 * * *`) only after the historical archive is complete and reconciled.
- Do not report backfill completion without successful `sync_runs` records, monotonic cursor advancement and source-record reconciliation.

## Live operational snapshot — 2 December 2026

D1 inspection:
- 4,971 articles.
- 4,971 article identifiers.
- 4,992 article versions.
- 301 synchronization runs.
- No duplicate Blogger source IDs.
- No Blogger articles missing identifiers.
- No articles missing version records.
- No articles missing publication/update timestamps or body text.
- Current ingestion state: `backfill_complete=0`; `next_url` contains `start-index=3401&max-results=25`.

Run #294 processed the page at start-index 3001, saw 100 entries, created/updated zero because all 100 source IDs were already in D1, and completed successfully. The cursor advanced to 3101. The earlier recorded 3301 value could not be corroborated and is treated as stale/unverified.

Cloudflare configuration:
- Worker schedule is `*/5 * * * *`.
- Worker observability is enabled.
- The remediation branch adds safe ingestion telemetry to `/health` (backfill mode, next cursor and last run summary); the endpoint does not expose internal error messages.
- Persistent invocation logs are enabled.
- Trace persistence is enabled, while trace collection is disabled.

## NewsML-G2 2.36 production deployment

PR #3 is merged. Worker version `8595d320-abe6-4e5d-9fa1-da49e94ba539` (version number 28) was deployed on 2 December 2026; deployment ID `ccf742fb-ea73-4c0e-8975-cc9595e1cdd6`. This is the current release with the 25-entry page limit, stale-run health detection and refreshed production landing-page status.

- The production XML endpoint now emits NewsML-G2 2.36 Power NewsItems.
- The official IPTC 2.36 Power XSD, `xml.xsd` dependency and Catalog 42 are pinned in the repository.
- GitHub Actions run #47 passed all eleven Node unit tests and local schema/catalog validation.
- GitHub Actions run #49 passed live production health and NewsItem validation against the same pinned XSD and Catalog 42.
- Post-deployment checks confirmed `/health`, `/api/v1`, `/api/v1/articles/1` and `/article/1.xml` returned HTTP 200.
- The D1 binding, compatibility date, observability configuration and five-minute cron were preserved.

See the [recovery and backup runbook](RECOVERY-RUNBOOK.md) for failure triage, cursor recovery, backup/export and restore procedures.

A one-off D1 export was completed immediately before deployment. This is a deployment snapshot, not a configured long-term backup-retention policy. See the [recovery and backup runbook](RECOVERY-RUNBOOK.md).

## Deployment cautions

1. Never apply the original schema as a destructive reset. The D1 database and records must be preserved.
2. Use incremental SQL migrations only.
3. Keep public routes read-only. Add ingestion/write routes only after authentication and authorization design is complete.
4. Do not manually alter `ingestion_state.next_url`; allow the importer to advance it after successful page processing.
5. Do not change the active five-minute schedule until backfill completion and reconciliation.
6. Verify the public hostname, TLS, health, API and XML routes from an external client after deployments.


## Backfill recovery and archive baseline — 2 December 2026, 15:33 UTC

- Run #297 was automatically recovered as failed after the 15-minute stale threshold; run #298 successfully processed 25 entries and advanced the cursor to 3326.
- Public `/health` is HTTP 200/status=ok. The five-minute schedule remains active.
- Blogger reports `openSearch:totalResults=5218`; D1 has 4,971 distinct Blogger source IDs. The provisional 247-entry difference must be explained through terminal pagination and source reconciliation; see [issue #8](https://github.com/indrastra/indrastra-newsml/issues/8).
- Do not change to the six-hour cron until backfill completion and reconciliation are verified.


## Latest backfill progress — 2 December 2026, 15:36 UTC

- Run #299 completed at 15:36:01.764 UTC after fetching 25 entries from start-index 3326.
- The continuation cursor advanced to `start-index=3351&max-results=25`; `backfill_complete=0`.
- Current D1 counts: 4,971 articles, 4,971 identifiers, 4,992 versions and 299 sync runs.
- Run #299 created/updated zero records because all 25 source IDs already existed. The cursor advancement and completed run confirm successful page progression.
- The public health endpoint returned HTTP 200/status=ok. Continue the five-minute cron and do not restore the six-hour schedule before terminal-page reconciliation.


## Backfill progress update — 2 December 2026, 15:45 UTC

- Runs #300 and #301 completed successfully, each processing 25 entries and advancing the cursor.
- Latest persisted cursor: `start-index=3401&max-results=25`; `backfill_complete=0`.
- D1 totals remain 4,971 articles, 4,971 identifiers and 4,992 versions.
- Read-only integrity checks returned zero duplicate source-ID groups, zero articles missing an identifier and zero orphan identifiers.
- Blogger Atom still reports 5,218 total results; at cursor 3401, 25 entries and a next link to 3426 were confirmed. The feed count difference remains provisional pending terminal-page reconciliation.

## Daily D1 backups to private R2

The backup implementation is being introduced behind the `0 2 * * *` UTC scheduled event. It is separate from the five-minute Blogger ingestion cron.

Required Worker configuration:
- D1 binding: `DB` (existing).
- R2 binding: `BACKUPS` → `indrastra-newsml-backups`.
- Secret: `D1_EXPORT_TOKEN` (Cloudflare API token with Account D1 Edit permission).
- Variables: `CLOUDFLARE_ACCOUNT_ID`, `D1_DATABASE_ID`, `D1_DATABASE_NAME`.

The scheduled backup acquires an R2 coordination lock, waits for any active ingestion run to finish, starts a D1-compatible SQL export, and polls the export API until completion. It then streams the signed export URL to the private R2 bucket. Ingestion checks the lock before and immediately after creating its run record, so a backup starting at the same time does not knowingly overlap ingestion. An abandoned lock expires after 20 minutes.

Objects are written under `d1/`; the bucket lifecycle policy expires that prefix after 30 days. The backup checks existing object storage and projected object size before upload. At 6 GiB it logs a storage warning; at 8 GiB it refuses a new upload. The limit is a project-level safeguard, not a Cloudflare billing cap. It does not measure account-wide R2 usage or Class A/B operation usage.

The implementation verifies the uploaded object's size against the export response's Content-Length and writes a JSON manifest. It does not claim a cryptographic SHA-256 verification. Backup failures and storage warnings are currently emitted to Worker logs; email notification is not enabled until the recipient and sending channel are verified.

**Activation rule:** do not enable the daily cron in production until CI passes, the R2 binding and variables are verified, and a first backup has been created and checked. The existing five-minute ingestion cron must remain active during backfill.