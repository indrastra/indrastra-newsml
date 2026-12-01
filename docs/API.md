# IndraStra NewsML API

Base URL: `https://newsml.indrastra.com`

## Public read endpoints

- `GET /` — project landing page
- `GET /health` — service health and database binding status
- `GET /api/v1` — endpoint discovery
- `GET /api/v1/articles?limit=20` — list published articles (limit 1–100)
- `GET /api/v1/articles/{id}` — published article record by numeric ID
- `GET /article/{id}.xml` — NewsML-G2 XML prototype

## Content ingestion

- Source: IndraStra.com Blogger Atom feed
- Feed: `https://www.indrastra.com/feeds/posts/default?alt=atom&max-results=100`
- Scheduled frequency: every six hours (UTC cron: `0 */6 * * *`)
- Current initial import: 59 articles
- Deduplication: canonical URL or Blogger source ID
- Article versions: version 1 recorded for each imported item
- Sync audit: `sync_runs` table
- Write access: ingestion runs from the scheduled Worker handler; no public write endpoint is exposed

## Prototype limitations

- XML generation is a prototype mapping and is not yet validated against official IPTC NewsML-G2 schemas.
- Initial ingestion covers the current feed batch; deeper historical backfill and feed pagination are future work.
- Article body is retained as source HTML; extracted plain text is stored separately.
- No public ingestion or administration endpoint is exposed.
