# Operations recovery runbook

## Scope and safety

This runbook covers the Cloudflare Worker and D1-backed Blogger ingestion service.

**Never reset or recreate the production D1 database to repair an ingestion issue.** Preserve article IDs, UUIDs, canonical URLs, external identifiers and version history. Do not manually move `ingestion_state.next_url` unless the source pagination chain has been independently verified and the recovery change has been reviewed.

## Routine health checks

Inspect the public service:
- `GET /health`
- `GET /api/v1`
- `GET /api/v1/articles?limit=5`

Inspect Cloudflare:
- Worker `indrastra-newsml` invocation logs and exceptions.
- Worker observability and persistent invocation logs.
- Cron schedule. During backfill it must remain `*/5 * * * *`.

Inspect D1:
- `articles`
- `article_identifiers`
- `article_versions`
- `sync_runs`
- `ingestion_state`

Useful read-only queries:

```sql
SELECT source, next_url, backfill_complete, updated_at
FROM ingestion_state;

SELECT id, started_at, completed_at, status,
       records_seen, records_created, records_updated, error_message
FROM sync_runs
ORDER BY id DESC
LIMIT 20;

SELECT COUNT(*) AS duplicate_source_ids
FROM (
  SELECT source_platform, source_id, COUNT(*) AS n
  FROM articles
  WHERE source_id IS NOT NULL
  GROUP BY source_platform, source_id
  HAVING COUNT(*) > 1
);
```

A run with entries seen and zero created/updated is not automatically a failure. The source page may already be represented in D1. Verify that the next-page URL advances and that its source IDs are not missing before diagnosing no progress.

## Failed or interrupted ingestion

1. Read the failed `sync_runs.error_message` and Worker invocation log for the same timestamp.
2. Read `ingestion_state.next_url`. Treat it as the next page to fetch, not the page just completed.
3. Fetch the exact Blogger URL and inspect the Atom `rel="next"` link.
4. Compare current and next `start-index` values. Confirm that the next index advances by the number of Atom entries in the current page.
5. Confirm whether the current page's Blogger source IDs already exist in `articles`.
6. Correct the importer code or upstream feed issue; do not bypass the cursor checks.
7. Allow the next scheduled invocation to retry from the last committed cursor.

The health endpoint reports a running run as degraded after ten minutes. The importer requests up to 25 entries per Blogger page to reduce response size and execution time. The public health endpoint reports a run as degraded after ten minutes; the importer marks abandoned runs older than 15 minutes as failed on a later invocation. The cursor is committed only after a page has been processed. The deployed implementation uses compare-and-swap updates so stale/concurrent invocations cannot overwrite a newer cursor.

If a page contains malformed or unsupported entries, the run fails and the cursor is left unchanged. Correct the parser or handle the exceptional entry explicitly before retrying.

## Cursor recovery

The current implementation protects against:
- A repeated or lower `start-index`.
- A next link that changes feed identity or hostname.
- A repeated pagination URL.
- A cursor jump that does not match the number of entries in the page.
- A stale/concurrent invocation overwriting a newer cursor.

If the cursor is suspected to be wrong:
1. Stop any manual cursor edits.
2. Capture the exact current cursor and last 20 `sync_runs`.
3. Fetch the current page and next page from Blogger.
4. Compare all source IDs with D1.
5. Record the verified page boundary and the reason the stored cursor is wrong.
6. Take a D1 export before any approved correction.
7. Apply only a reviewed, parameterized cursor update and record it in an incident note.

Do not set `backfill_complete=1` merely because a feed page returns no entries. Confirm the terminal pagination state and reconcile the archive first.

## Backup and restore

### Before schema or production changes

1. Export the production D1 database using Cloudflare's D1 database export operation.
2. Retain the complete SQL export outside GitHub in encrypted, access-controlled storage.
3. Record the export timestamp, database name, file size and SHA-256 checksum.
4. Confirm the export can be imported into a separate staging D1 database.
5. Run row-count and integrity checks on the restored staging database.

Never store production database exports, personal data or API credentials in this repository.

### Restore procedure

1. Preserve the current production database; do not overwrite it in place.
2. Create a separate recovery D1 database.
3. Import the verified backup into the recovery database.
4. Reconcile article, identifier, version and sync-run counts.
5. Verify public API responses against the recovery database in staging.
6. Obtain operator approval before changing the Worker D1 binding.
7. Keep the original database intact until the recovered service has been externally verified.

Worker code rollback and D1 data rollback are separate operations. Roll back the Worker version first for a code regression; do not roll back D1 data unless there is confirmed data corruption and a reviewed recovery plan.

## Deployment and rollback

Before deploying:
- Confirm GitHub Actions CI is green.
- Confirm the PR has been reviewed and merged.
- Capture a D1 export.
- Verify the Worker metadata/bindings and active cron schedule.
- Deploy the Worker without changing D1 bindings or cron triggers.
- Verify `/health`, API discovery, article list, article detail and NewsML XML externally.
- Confirm the next scheduled ingestion run succeeds and the cursor moves as expected.

If the Worker deployment causes an error:
1. Restore the previous Worker version using Cloudflare's deployment/version rollback controls.
2. Leave D1 records and the cursor untouched unless a separate data issue is proven.
3. Verify all public endpoints and the next scheduled ingestion run.
4. Record the failed deployment and rollback versions.

## Alerting status

Worker observability and persistent invocation logs are enabled. The application records failures in `sync_runs`, and cursor validation converts repeated/regressed pagination into a failed run instead of silently advancing or overwriting state.

External alert delivery is not configured yet. The destination (for example, an email distribution address or webhook) must be selected before enabling notification delivery. Recommended alert conditions:
- Any ingestion run with status `failed`.
- No completed ingestion run within two scheduled intervals.
- Cursor unchanged across two consecutive successful runs while the feed still advertises a next page.
- `backfill_complete=1` unexpectedly reset to zero.
- Worker unhandled exception or repeated HTTP 5xx responses.

## Backfill completion

Only restore the six-hour schedule (`0 */6 * * *`) after:
- Blogger pagination reaches its terminal page.
- All eligible source IDs and canonical URLs have been reconciled.
- Duplicate and missing identifier checks pass.
- Article version integrity checks pass.
- Incremental ingestion has been verified.

### Automated R2 backup operation

- Private bucket: `indrastra-newsml-backups`.
- Prefix: `d1/`.
- Scheduled event: `0 2 * * *` UTC (07:30 IST).
- Retention: 30 days through the bucket lifecycle rule.
- Storage warning: 6 GiB; new-upload hard stop: 8 GiB projected bucket usage.
- Required Worker secret: `D1_EXPORT_TOKEN`; required R2 binding: `BACKUPS`.

The Worker coordinates with ingestion using a short-lived R2 lock. It waits for a running `sync_runs` entry to finish before starting the D1 export. Ingestion checks the lock both before and immediately after creating a run record. The D1 export API must be polled continuously; the database may be unavailable while the export runs. Do not manually remove an unexpired lock while an export is active.

After each run, inspect Worker logs for `NewsML daily D1 backup completed`. Confirm the SQL object and adjacent `.manifest.json` exist under `d1/`, and that the manifest's byte count matches the R2 object's size. The implementation's current integrity check is size verification, not cryptographic SHA-256 validation.

If the backup fails, do not change the ingestion cursor or delete previous backups. Inspect the export API error and Worker logs. A new run is attempted at the next daily schedule. If storage reaches 8 GiB, the Worker intentionally stops creating new backups; investigate storage usage and retention before changing the ceiling. Do not delete the newest successful backup merely to make room.

Email alert delivery is not active. Until an email sending channel and recipient verification are completed, rely on Worker logs and operational checks for backup failures and threshold warnings.