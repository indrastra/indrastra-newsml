# IndraStra NewsML API

Base URL: `https://newsml.indrastra.com`

## Public read endpoints

- `GET /` — project landing page
- `GET /health` — service/database health, backfill mode, next cursor and latest synchronization summary; returns HTTP 503 when the database is unavailable, the latest run failed or a running run is older than ten minutes
- `GET /api/v1` — endpoint discovery
- `GET /api/v1/articles?limit=100` — list published articles (limit 1–100), newest first, with opaque keyset cursor pagination
- `GET /api/v1/articles/{id}` — published article record by numeric ID
- `GET /article/{id}.xml` — deployed NewsML-G2 2.36 Power NewsItem XML

## Article archive pagination\n\nThe list endpoint uses keyset pagination to let consumers traverse the full archive without unstable page offsets. The default `limit` is 20 and the maximum is 100. Ordering is deterministic: immutable `created_at DESC, id DESC`.\n\nStart with `GET /api/v1/articles?limit=100`. When `pagination.hasMore` is true, pass `pagination.nextCursor` unchanged as the `cursor` query parameter on the next request: `GET /api/v1/articles?limit=100&cursor={nextCursor}`. Continue until `hasMore` is false. The response contains `items`, `count`, and `pagination` (`limit`, `hasMore`, `nextCursor`). Cursors are opaque; clients must not construct or modify them. Invalid cursors and limits return HTTP 400. Article detail JSON and NewsML-G2 XML endpoints are unchanged.\n\n## Content ingestion

- Source: IndraStra.com Blogger Atom feed
- Feed: `https://www.indrastra.com/feeds/posts/default?alt=atom&max-results=100`
- Scheduled frequency: every five minutes (UTC) during historical backfill
- Backfill importer: resumable pagination, one feed page of up to 25 entries per scheduled run
- Cursor table: `ingestion_state`
- Deduplication: canonical URL or Blogger source ID
- Article versions: stored in `article_versions`
- Sync audit: `sync_runs`
- Write access: scheduled Worker handler; no public ingestion or administration endpoint is exposed

## Live operational snapshot — 3 December 2026

| Table | Rows |
|---|---:|
| Articles | 4,971 |
| Article identifiers | 4,971 |
| Article versions | 4,992 |
| Sync runs | 297 |

Integrity checks returned zero duplicate Blogger source IDs, zero Blogger articles missing identifiers, zero articles missing version records, zero articles missing publication/update timestamps and zero articles missing body text.

Current ingestion state:
- Source: `indrastra-blogger`
- `backfill_complete`: `0`
- `next_url`: Blogger feed URL containing `start-index=3301`

Run #294 processed the page at start-index 3001, saw 100 entries, created 0 and updated 0. All 100 source IDs were already in D1. The run completed successfully and advanced the cursor to 3101. The earlier documentation snapshot containing 3301 could not be corroborated and is treated as stale/unverified, not as evidence of a current cursor regression.

## NewsML-G2 version target

The production service now emits IPTC NewsML-G2 2.36 Power with IPTC Catalog 42. PR #3 is merged and the Worker deployment is complete. GitHub Actions run #47 passed all ten Node unit tests and local schema/catalog validation. Run #49 validated the live production `/article/1.xml` response against the pinned official 2.36 Power XSD and Catalog 42.

## Known limitations

- Historical archive backfill is incomplete.
- Incremental ingestion after backfill completion has not yet been verified in production.
- Monitoring alerts, backup/restore runbook and final production readiness review remain outstanding.

See [3 December historical archive reconciliation audit](HISTORICAL-ARCHIVE-RECONCILIATION-2026-12-03.md), [live operations audit](OPERATIONS-AUDIT-2026-12-02.md) and [roadmap](ROADMAP.md).
