# IndraStra NewsML

**Structured publishing. Standardized exchange.**

IndraStra NewsML is an independent structured publishing and content-exchange infrastructure developed by IndraStra Global. It is designed to describe, manage and distribute editorial content in machine-readable forms using the IPTC NewsML-G2 standard.

## Current status

**Core service deployed. Historical archive backfill is implemented but not yet operationally verified. IPTC NewsML-G2 conformance and production hardening remain in progress.**

- GitHub repository and project documentation established.
- Cloudflare Worker deployed as `indrastra-newsml`.
- Custom domain configured: [newsml.indrastra.com](https://newsml.indrastra.com/).
- Cloudflare D1 database provisioned and bound to the Worker.
- Existing D1 schema preserved; no destructive migration applied.
- Public read-only API routes implemented.
- Worker-served landing page implemented.
- Blogger Atom ingestion and resumable pagination importer implemented.
- Scheduled trigger is currently configured every 30 minutes (UTC) while historical ingestion is being verified.
- Latest operational check: 61 article records; no initialized historical backfill cursor and no successful historical page batch recorded.
- Blogger's feed metadata reports 5,216 entries. This is a source-reported count, not a verified count of unique eligible articles or successfully imported records.
- Article deduplication, version tracking and sync-run audit logging are implemented.
- NewsML-G2 XML endpoint is a prototype and has **not** passed official IPTC schema validation.

The importer must be proven through D1 audit records before historical ingestion can be described as progressing or complete. The current 30-minute schedule is a temporary operational setting; restore the normal six-hour schedule after the backfill is complete and reconciled.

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
- Historical backfill is intended to process up to two pages per scheduled run; incremental ingestion is intended to process one page per run after backfill completion.
- Current schedule: every 30 minutes (UTC) during backfill verification.
- Latest verified operational snapshot: 61 article records, no initialized `indrastra-blogger` cursor and no successful historical page batch.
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
