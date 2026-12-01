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

- Current cron: `*/30 * * * *` (every 30 minutes, UTC) while historical backfill is being verified.
- The importer is designed to process up to two feed pages per backfill run and persist its continuation URL in `ingestion_state`.
- After backfill completion, the importer is designed to return to one-page incremental checks.
- Restore the normal six-hour cron (`0 */6 * * *`) only after the historical archive is complete and reconciled.
- Do not report backfill progress or completion without successful `sync_runs` records and a verified advancing cursor.

Latest checked operational snapshot: 61 article records, no initialized `indrastra-blogger` cursor and no successful historical page batch. Blogger feed metadata reports 5,216 entries, which is not yet reconciled against unique eligible records.

## Deployment cautions

1. Never apply the original schema as a destructive reset. The D1 database was inspected and its current schema is preserved.
2. Use incremental SQL migrations only.
3. Keep public routes read-only. Add ingestion/write routes only after authentication and authorization design is complete.
4. XML output must not be described as IPTC schema-valid until tests validate it against official IPTC schemas.
5. Verify the public hostname and TLS from an external client after deployments.
