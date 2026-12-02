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
- `/article/{id}.xml` — legacy NewsML-G2 2.33 implementation until PR #3 is merged and deployed

## Scheduled ingestion

- Current cron: `*/5 * * * *` (every five minutes, UTC) while historical backfill is in progress.
- The importer processes one feed page per scheduled run and persists its continuation URL in `ingestion_state`.
- After backfill completion, the importer checks only the newest feed page and retains `backfill_complete=1`; this behavior is covered by the remediation code.
- Restore the normal six-hour cron (`0 */6 * * *`) only after the historical archive is complete and reconciled.
- Do not report backfill completion without successful `sync_runs` records, monotonic cursor advancement and source-record reconciliation.

## Live operational snapshot — 2 December 2026

D1 inspection:
- 4,971 articles.
- 4,971 article identifiers.
- 4,992 article versions.
- 294 synchronization runs.
- No duplicate Blogger source IDs.
- No Blogger articles missing identifiers.
- No articles missing version records.
- No articles missing publication/update timestamps or body text.
- Current ingestion state: `backfill_complete=0`; `next_url` contains `start-index=3101`.

Run #294 processed the page at start-index 3001, saw 100 entries, created/updated zero because all 100 source IDs were already in D1, and completed successfully. The cursor advanced to 3101. The earlier recorded 3301 value could not be corroborated and is treated as stale/unverified.

Cloudflare configuration:
- Worker schedule is `*/5 * * * *`.
- Worker observability is enabled.
- The remediation branch adds safe ingestion telemetry to `/health` (backfill mode, next cursor and last run summary); the endpoint does not expose internal error messages.
- Persistent invocation logs are enabled.
- Trace persistence is enabled, while trace collection is disabled.

## NewsML-G2 2.36 remediation

PR #3 adds:
- NewsML-G2 2.36 Power XML generation.
- Official IPTC 2.36 Power XSD, its `xml.xsd` dependency and Catalog 42.
- Node unit tests, generated XML fixture and GitHub Actions schema/catalog validation.

GitHub Actions CI passed on 2 December 2026: all ten Node unit tests and the generated NewsItem XSD/Catalog checks succeeded. PR #3 remains open for final review/merge. These changes are not deployed yet. Production remains on the previous 2.33 XML implementation until deployment.

See the [recovery and backup runbook](RECOVERY-RUNBOOK.md) for failure triage, cursor recovery, backup/export and restore procedures.

## Deployment cautions

1. Never apply the original schema as a destructive reset. The D1 database and records must be preserved.
2. Use incremental SQL migrations only.
3. Keep public routes read-only. Add ingestion/write routes only after authentication and authorization design is complete.
4. Do not manually alter `ingestion_state.next_url`; allow the importer to advance it after successful page processing.
5. Do not change the active five-minute schedule until backfill completion and reconciliation.
6. Verify the public hostname, TLS, health, API and XML routes from an external client after deployments.
