# IndraStra NewsML API

Base URL: `https://newsml.indrastra.com`

## Public read endpoints

- `GET /` — project landing page
- `GET /health` — service health and database binding status
- `GET /api/v1` — endpoint discovery
- `GET /api/v1/articles?limit=20` — list published articles (limit 1–100)
- `GET /api/v1/articles/{id}` — published article record by numeric ID
- `GET /article/{id}.xml` — currently deployed NewsML-G2 2.33 prototype; the 2.36 upgrade is under review

## Content ingestion

- Source: IndraStra.com Blogger Atom feed
- Feed: `https://www.indrastra.com/feeds/posts/default?alt=atom&max-results=100`
- Scheduled frequency: every five minutes (UTC) during historical backfill
- Backfill importer: resumable pagination, one feed page per scheduled run
- Cursor table: `ingestion_state`
- Deduplication: canonical URL or Blogger source ID
- Article versions: stored in `article_versions`
- Sync audit: `sync_runs`
- Write access: scheduled Worker handler; no public ingestion or administration endpoint is exposed

## Live operational snapshot — 2 December 2026

| Table | Rows |
|---|---:|
| Articles | 4,971 |
| Article identifiers | 4,971 |
| Article versions | 4,992 |
| Sync runs | 294 |

Integrity checks returned zero duplicate Blogger source IDs, zero Blogger articles missing identifiers and zero articles missing version records.

Current ingestion state:
- Source: `indrastra-blogger`
- `backfill_complete`: `0`
- `next_url`: Blogger feed URL containing `start-index=3101`

Run #294 processed the page at start-index 3001, saw 100 entries, created 0 and updated 0. All 100 source IDs were already in D1. The run completed successfully and advanced the cursor to 3101. The earlier documentation snapshot containing 3301 could not be corroborated and is treated as stale/unverified, not as evidence of a current cursor regression.

## NewsML-G2 version target

The target is IPTC NewsML-G2 2.36 Power with IPTC Catalog 42. The production XML route remains on the legacy 2.33 implementation until the remediation branch passes CI, is reviewed and is deployed.

The branch `fix/backfill-newsml-236` contains the 2.36 NewsItem generator, pinned official Power XSD and XML dependency, Catalog 42, generated fixture and schema/catalog validation. See [standards resources](../standards/README.md).

## Known limitations

- Historical archive backfill is incomplete.
- Incremental ingestion after backfill completion has not yet been verified.
- Production XML endpoint has not yet been upgraded to the 2.36 generator.
- CI and schema validation must pass before deployment.
- Monitoring alerts, backup/restore runbook and final production readiness review remain outstanding.

See [live operations audit](OPERATIONS-AUDIT-2026-12-02.md) and [roadmap](ROADMAP.md).
