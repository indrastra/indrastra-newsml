# IndraStra NewsML API

Base URL: `https://newsml.indrastra.com`

## Public read endpoints

- `GET /` — project landing page
- `GET /health` — service health and database binding status
- `GET /api/v1` — endpoint discovery
- `GET /api/v1/articles?limit=20` — list published articles (limit 1–100)
- `GET /api/v1/articles/{id}` — published article record by numeric ID
- `GET /article/{id}.xml` — NewsML-G2 XML prototype; not yet schema-validated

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

## Live operational snapshot — 2 December 2026, 14:51 UTC

D1 counts:

| Table | Rows |
|---|---:|
| Articles | 4,971 |
| Article identifiers | 4,971 |
| Article versions | 4,992 |
| Sync runs | 293 |

The latest inspected run (#293) completed successfully, processed 100 entries, and created or updated no articles. The current cursor is `start-index=3001` and `backfill_complete=0`.

An earlier recorded snapshot reported `start-index=3301`. This discrepancy must be investigated. Successful run status alone does not prove that the cursor is advancing or that the historical archive is complete.

## NewsML-G2 version target

The target is IPTC NewsML-G2 2.36 with IPTC Catalog 42. The current XML endpoint is still a prototype and must not be treated as standards-conformant. The repository Worker currently emits legacy 2.33 metadata. A 2.36 implementation must use the official IPTC Power schema and a locally pinned Catalog 42 before the prototype warning can be removed.

## Known limitations

- XML generation is not yet validated against official IPTC NewsML-G2 2.36 Power schemas and Catalog 42.
- The article body is retained as source HTML; extracted plain text is stored separately.
- The API has no automated contract or regression tests.
- No public ingestion or administration endpoint is exposed.

See [live operations audit](OPERATIONS-AUDIT-2026-12-02.md) and [roadmap](ROADMAP.md).
