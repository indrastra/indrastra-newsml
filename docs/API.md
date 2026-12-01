# IndraStra NewsML API (prototype)

Base URL: `https://newsml.indrastra.com`

## Read endpoints

- `GET /health` — service health and DB binding visibility
- `GET /api/v1` — endpoint discovery
- `GET /api/v1/articles?limit=20` — published article listing (limit 1–100)
- `GET /api/v1/articles/{public_id}` — published article record
- `GET /article/{public_id}.xml` — XML prototype response

## Status and limitations

These endpoints are read-only. The XML response is a mapping prototype, not yet validated against official IPTC NewsML-G2 schemas. Database endpoints require a correctly bound D1 database and migration.

No ingestion or administrative write endpoint is exposed publicly at this stage.
