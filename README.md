# IndraStra NewsML

**Structured publishing. Standardized exchange.**

IndraStra NewsML is an independent structured publishing and content-exchange infrastructure developed by IndraStra Global. It is designed to describe, manage and distribute editorial content in machine-readable forms using the IPTC NewsML-G2 standard.

## Current status

**Core service deployed; scheduled historical backfill is in progress.** The production Worker, custom domain, D1 database and public read-only API are deployed.

- Scheduled Blogger Atom ingestion is active every five minutes (UTC).
- Each scheduled invocation processes one feed page to stay within Worker CPU limits.
- Latest verified check: 2 December 2026, 10:41 UTC.
- Eight consecutive runs (#236–#243) completed successfully, each processing 100 feed entries.
- The resumable Blogger cursor advanced to `start-index=3301`.
- Current D1 counts: 4,971 articles, 4,971 article identifiers and 4,989 article versions.
- Blogger feed metadata has reported 5,216 entries; this is a source-reported count, not a verified count of unique eligible articles.
- The historical archive backfill is not complete and must continue to be reconciled.
- The NewsML-G2 XML route is a prototype and has not passed validation against official IPTC 2.36 schemas and Catalog 42.
- Automated tests, schema validation, monitoring/alerting, recovery procedures and final production-readiness review remain outstanding.

The latest run data demonstrates successful scheduled page processing and cursor advancement, but does not establish that the full archive has been imported.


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
- **Source ingestion:** IndraStra.com Blogger Atom feed
- **Structured content standard:** IPTC NewsML-G2
- **Target NewsML-G2 release:** 2.36
- **Target IPTC catalog:** Catalog 42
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

- The Blogger feed's first response returned 59 entries and exposed a pagination link.
- Blogger feed metadata reported 5,216 total entries. This count is not yet reconciled against unique, eligible article records.
- The importer follows Blogger pagination and stores a resumable cursor in the `ingestion_state` table.
- Historical backfill processes one page per scheduled run to stay within Worker CPU limits; incremental ingestion also processes one page per run after backfill completion.
- Current schedule: every five minutes (UTC) while backfill is in progress.
- Latest verified operational snapshot (2 December 2026, 10:41 UTC): runs #236–#243 completed successfully, 100 feed entries each; cursor advanced to `start-index=3301`.
- Current D1 counts: 4,971 articles, 4,971 identifiers and 4,989 versions. The full backfill remains incomplete.
- Deduplication: canonical URL or Blogger source ID.
- Version history and synchronization audit: `article_versions` and `sync_runs`.
- Public API is read-only; ingestion is performed by the scheduled Worker handler. No public write endpoint is exposed.

Do not treat the backfill as active or complete until a scheduled run is recorded as completed, D1 shows the cursor advancing, and new records are reconciled.

## Independence and identity

IndraStra NewsML is a standalone project. It does not require IndraStra ID, IndraStra MCP or the IndraStra Article Registry.

The D1 model includes numeric article IDs, UUIDs, source platform/record IDs, canonical URLs, optional external identifiers, article version history and ingestion audit records. External identifier mapping is an extension, not a launch dependency.

## Access model

Published content is intended to be publicly readable without registration or API keys. Ingestion and administrative write operations are restricted to authorized operators; no public write endpoint is exposed.

## Project website

- Website: https://newsml.indrastra.com/
- Landing page source: [site/index.html](site/index.html)
- Worker-served landing page: `src/index.js`

## Repository layout

```
src/                 Worker application
migrations/d1/       D1 schema baseline and incremental migrations
standards/           IPTC schemas, catalogs and mappings
tests/               Automated tests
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
