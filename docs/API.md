# IndraStra NewsML API

Base URL: `https://newsml.indrastra.com`

## Public read endpoints

- `GET /` — project landing page
- `GET /health` — service health and database binding status
- `GET /api/v1` — endpoint discovery
- `GET /api/v1/articles?limit=20` — list published articles (limit 1–100)
- `GET /api/v1/articles/{id}` — published article record by numeric ID
- `GET /article/{id}.xml` — NewsML-G2 XML prototype (not yet schema-validated)

## Content ingestion

- Source: IndraStra.com Blogger Atom feed
- Feed: `https://www.indrastra.com/feeds/posts/default?alt=atom&max-results=100`
- Scheduled frequency: every five minutes (UTC) during historical backfill
- Backfill importer: resumable pagination, one feed page per scheduled run to stay within Worker CPU limits
- Incremental mode: one feed page per scheduled run after backfill completion
- Cursor table: `ingestion_state`
- Deduplication: canonical URL or Blogger source ID
- Article versions: stored in `article_versions`
- Sync audit: `sync_runs`
- Write access: ingestion runs from the scheduled Worker handler; no public write endpoint is exposed

## Current operational status (2 December 2026, 10:41 UTC)

Eight consecutive scheduled runs (#236–#243) completed successfully, each processing 100 feed entries. The resumable cursor advanced to `start-index=3301`. Current D1 counts are 4,971 articles, 4,971 identifiers and 4,989 article versions. Historical backfill remains in progress and is not yet reconciled. Blogger feed metadata has reported 5,216 entries; this is not a verified count of unique eligible articles.


## Prototype limitations

- XML generation is a prototype mapping and is not yet validated against official IPTC NewsML-G2 2.36 schemas and Catalog 42.
- Article body is retained as source HTML; extracted plain text is stored separately.
- No public ingestion or administration endpoint is exposed.
