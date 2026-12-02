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
- `/article/{id}.xml` — NewsML-G2 prototype XML

## Scheduled ingestion

- Current cron: `*/5 * * * *` (every five minutes, UTC) while historical backfill is in progress.
- The importer processes one feed page per scheduled run and persists its continuation URL in `ingestion_state`.
- After backfill completion, the importer is intended to continue with one-page incremental checks.
- Restore the normal six-hour cron (`0 */6 * * *`) only after the historical archive is complete and reconciled.
- Do not report backfill progress or completion without successful `sync_runs` records, monotonic cursor advancement and source-record reconciliation.

## Live operational snapshot — 2 December 2026, 14:51 UTC

Cloudflare configuration inspection confirmed:
- The Worker schedule is `*/5 * * * *`.
- Worker observability is enabled.
- Persistent invocation logs are enabled.
- Trace persistence is enabled, while trace collection itself is disabled.

D1 inspection confirmed:
- 4,971 articles.
- 4,971 article identifiers.
- 4,992 article versions.
- 293 synchronization runs.
- Latest inspected run #293 completed at 14:51:33 UTC, saw 100 entries, and created/updated zero articles.
- Current ingestion state: `backfill_complete=0`; `next_url` contains `start-index=3001`.

An earlier recorded snapshot contained `start-index=3301`. The cursor discrepancy and repeated zero-create/zero-update runs must be investigated before any cursor repair or backfill-completion claim. See [live operations audit](OPERATIONS-AUDIT-2026-12-02.md).

## NewsML-G2 standards deployment gate

The target is NewsML-G2 2.36 and IPTC Catalog 42. The current deployed Worker still emits legacy 2.33 XML and the endpoint is a prototype. Do not promote or advertise the XML as standards-conformant until:
1. The official IPTC 2.36 Power XSD bundle and dependencies are pinned in the repository.
2. Catalog 42 is stored locally with source URL and checksum.
3. The generator is implemented against the 2.36 model.
4. Golden examples and generated output pass schema validation in automated tests.
5. The public endpoint is externally checked after deployment.

## Deployment cautions

1. Never apply the original schema as a destructive reset. The D1 database was inspected and its current schema is preserved.
2. Use incremental SQL migrations only.
3. Keep public routes read-only. Add ingestion/write routes only after authentication and authorization design is complete.
4. Do not manually alter `ingestion_state.next_url` until the source pagination chain has been verified.
5. Do not change the active five-minute schedule until the cursor issue is understood.
6. Verify the public hostname, TLS, health, API and XML routes from an external client after deployments.
