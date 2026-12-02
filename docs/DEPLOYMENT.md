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
- The importer processes one feed page per scheduled run and persists its continuation URL in `ingestion_state`. This limit was applied to reduce CPU-limit risk.
- After backfill completion, the importer continues with one-page incremental checks.
- Restore the normal six-hour cron (`0 */6 * * *`) only after the historical archive is complete and reconciled.
- Do not report backfill progress or completion without successful `sync_runs` records and a verified advancing cursor.

Latest verified operational snapshot (2 December 2026, 10:41 UTC): runs #236–#243 completed successfully, processing 100 entries each. The cursor advanced to `start-index=3301`. D1 contains 4,971 articles, 4,971 identifiers and 4,989 versions. Backfill is still in progress. Blogger feed metadata has reported 5,216 entries, which is not yet reconciled against unique eligible records.

## Deployment cautions

1. Never apply the original schema as a destructive reset. The D1 database was inspected and its current schema is preserved.
2. Use incremental SQL migrations only.
3. Keep public routes read-only. Add ingestion/write routes only after authentication and authorization design is complete.
4. XML output must not be described as IPTC schema-valid until tests validate it against official IPTC schemas.
5. Verify the public hostname and TLS from an external client after deployments.
