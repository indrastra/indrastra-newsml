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
- Scheduled frequency: every 30 minutes (UTC) during historical backfill verification
- Backfill importer: resumable pagination, intended to process up to two pages per scheduled run
- Incremental mode: intended to process one page per scheduled run after backfill completion
- Cursor table: `ingestion_state`
- Deduplication: canonical URL or Blogger source ID
- Article versions: stored in `article_versions`
- Sync audit: `sync_runs`
- Write access: ingestion runs from the scheduled Worker handler; no public write endpoint is exposed

## Current operational caveat

The latest checked D1 state contained 61 article records, no initialized `indrastra-blogger` cursor and no successful historical page batch. Blogger's feed metadata reports 5,216 entries, but this is not yet a verified count of unique eligible articles or imported records. Do not assume that historical backfill is progressing until D1 shows successful runs and cursor advancement.

## Prototype limitations

- XML generation is a prototype mapping and is not yet validated against official IPTC NewsML-G2 2.36 schemas and Catalog 42.
- Article body is retained as source HTML; extracted plain text is stored separately.
- No public ingestion or administration endpoint is exposed.
