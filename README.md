# IndraStra NewsML

**Structured publishing. Standardized exchange.**

IndraStra NewsML is an independent structured publishing and content-exchange infrastructure developed by IndraStra Global. It is designed to describe, manage and distribute editorial content in machine-readable forms using the IPTC NewsML-G2 standard.

## Current status

**Core infrastructure deployed. Ingestion is operationally configured. IPTC NewsML-G2 conformance and production hardening remain in progress.**

- GitHub repository and project documentation established.
- Cloudflare Worker deployed as `indrastra-newsml`.
- Custom domain configured: `newsml.indrastra.com`.
- Cloudflare D1 database provisioned and bound to the Worker.
- Existing D1 schema preserved; no destructive migration applied.
- Public read-only API routes implemented.
- Worker-served landing page implemented.
- Blogger Atom ingestion code implemented and scheduled every six hours (UTC).
- Initial import recorded as **59 articles**, with **59 article-version records** and **59 source-identifier records**.
- Article deduplication, version tracking, and sync-run audit logging implemented.
- XML endpoint is currently a prototype and has **not** passed official IPTC NewsML-G2 schema validation.

External endpoint checks from the current assistant environment could not retrieve the public hostname, so live availability is not re-certified in this README update. The infrastructure and ingestion status above reflect project deployment and operational records; a fresh external verification is still recommended.

## Objectives

- Standardize editorial metadata and article descriptions.
- Generate NewsML-G2 XML aligned with IPTC schemas, catalogs and NewsCodes.
- Expose machine-readable article endpoints, JSON APIs and discovery feeds.
- Track publication, updates, corrections and versions.
- Ingest content from IndraStra.com and support future source platforms.
- Maintain independent article references while permitting optional mappings to ARK, DOI and other identifiers.
- Support interoperability, syndication and downstream research or information systems.

## Architecture

- **Runtime:** Cloudflare Workers
- **Database:** Cloudflare D1
- **Source ingestion:** Blogger Atom feed
- **Structured content standard:** IPTC NewsML-G2
- **Public hostname:** `newsml.indrastra.com`

## Public API

- `GET /` — project landing page
- `GET /health` — health check
- `GET /api/v1` — endpoint discovery
- `GET /api/v1/articles?limit=20` — list published articles
- `GET /api/v1/articles/{id}` — published article record
- `GET /article/{id}.xml` — NewsML-G2 XML prototype

See [API documentation](docs/API.md).

## Content ingestion

Source feed:

`https://www.indrastra.com/feeds/posts/default?alt=atom&max-results=100`

- Scheduled frequency: every six hours.
- Initial import: 59 records.
- Deduplication: canonical URL or Blogger source ID.
- Version records: initial version stored for imported records.
- Audit trail: `sync_runs` table.
- Public API is read-only; ingestion is performed by the scheduled Worker handler.

Historical feed pagination/backfill, update/correction test coverage, retry resilience and failure alerts remain planned work.

## Independence and identity

IndraStra NewsML is a standalone project. It does not require IndraStra ID, IndraStra MCP or the IndraStra Article Registry.

The D1 model includes numeric article IDs, UUIDs, source platform/record IDs, canonical URLs, optional external identifiers, article version history and ingestion audit records. External identifier mapping is an extension, not a launch dependency.

## Access model

Published content is intended to be publicly readable without registration or API keys. Ingestion and administrative write operations are restricted to authorized operators; no public write endpoint is exposed.

## Project website

- Website: https://newsml.indrastra.com/
- Source: [site/index.html](site/index.html)

## Repository layout

```
src/                 Worker application
migrations/d1/       D1 schema baseline and incremental migrations
standards/           IPTC schemas, catalogs and mappings (planned)
tests/               Automated tests (planned/in progress)
docs/                Architecture, roadmap, API and operations
site/                Public landing page source
wrangler.toml        Wrangler configuration
```

## Standards and documentation

- [IPTC](https://www.iptc.org/)
- [IPTC NewsML-G2](https://www.iptc.org/standards/newsml-g2/)
- [API](docs/API.md)
- [D1 schema](docs/D1-SCHEMA.md)
- [Roadmap](docs/ROADMAP.md)
- [Deployment](docs/DEPLOYMENT.md)

## Publisher

**IndraStra Global Publishing Solutions Inc.**  
Website: https://www.indrastra.com  
Issues and support: [GitHub Issues](https://github.com/indrastra/indrastra-newsml/issues)

## License

MIT License. See [LICENSE](LICENSE).
