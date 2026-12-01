# IndraStra NewsML API

Base URL: `https://newsml.indrastra.com`

## Public read endpoints

- `GET /` — project landing page
- `GET /health` — service health and database binding status
- `GET /api/v1` — API endpoint discovery
- `GET /api/v1/articles?limit=20` — list published articles (limit 1–100)
- `GET /api/v1/articles/{id}` — published article record by numeric database ID
- `GET /article/{id}.xml` — NewsML-G2 XML prototype output

## Prototype limitations

- The API is read-only; no public ingestion or administration endpoint is exposed.
- XML generation is a prototype mapping and is not yet validated against the official IPTC NewsML-G2 schemas.
- No articles have been ingested into the database yet.
- The initial ingestion source is planned to be IndraStra.com Blogger Atom.

