# IndraStra NewsML

**Structured publishing. Standardized exchange.**

IndraStra NewsML is an independent structured publishing and content-exchange infrastructure developed by IndraStra Global. It is designed to describe, manage and distribute editorial content in machine-readable forms using the IPTC NewsML-G2 standard.

## Current status

**Core service deployed; historical backfill and standards conformance are not yet complete.**

The production Worker, custom domain, D1 database and public read-only API are deployed. The live Cloudflare/D1 audit on 2 December 2026 found:

- Worker: `indrastra-newsml`; custom hostname: `newsml.indrastra.com`.
- Scheduled Blogger Atom ingestion: every five minutes (UTC).
- Worker observability and persistent invocation logs are enabled.
- D1 contains 4,971 articles, 4,971 article identifiers and 4,992 article versions.
- There are 293 synchronization-run records. The latest inspected run (#293) completed at 14:51:33 UTC, saw 100 feed entries, and created or updated no articles.
- The current `ingestion_state.next_url` points to Blogger `start-index=3001`, with `backfill_complete=0`.
- This cursor differs from the previously documented `start-index=3301`. Cursor regression or a stale/repeated pagination link must be investigated before claiming continued backfill progress.
- The Blogger feed's reported total-entry metadata is not a verified count of unique, eligible articles.
- The current Worker source still emits `standardversion="2.33"` and uses a version-specific namespace, despite the project target being NewsML-G2 2.36.
- The XML endpoint is a prototype and has not passed validation against the official IPTC 2.36 Power schema and Catalog 42.
- Automated regression tests, schema validation, failure alerting, recovery runbook and production-readiness review remain outstanding.

Do not describe historical backfill as complete, or XML as standards-conformant, until the checks above have passed against live data and the pinned official IPTC resources.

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
- **Structured content standard:** IPTC NewsML-G2 2.36
- **Target IPTC catalog:** Catalog 42
- **Public hostname:** `newsml.indrastra.com`

## Public API

- `GET /` — project landing page
- `GET /health` — health check
- `GET /api/v1` — endpoint discovery
- `GET /api/v1/articles?limit=20` — list published articles
- `GET /api/v1/articles/{id}` — published article record
- `GET /article/{id}.xml` — NewsML-G2 XML prototype (not yet schema-validated)

See [API documentation](docs/API.md).

## Content ingestion

Source feed:

`https://www.indrastra.com/feeds/posts/default?alt=atom&max-results=100`

- The importer follows Blogger pagination and stores a resumable cursor in `ingestion_state`.
- Historical backfill processes one page per scheduled run to stay within Worker CPU limits.
- Incremental ingestion is intended to continue after backfill completion.
- Deduplication uses canonical URL or Blogger source ID.
- Version history and synchronization audit are stored in `article_versions` and `sync_runs`.
- Public API is read-only; ingestion is performed by the scheduled Worker handler. No public write endpoint is exposed.

**Backfill warning:** the live cursor was `start-index=3001` at the 2 December 2026 audit, while an earlier snapshot recorded `start-index=3301`. Recent runs were completing but created/updated no records. Investigate pagination and verify monotonic cursor movement before treating these runs as evidence of backfill progress.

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

- [IPTC NewsML-G2 2.36 release](https://www.iptc.org/std/NewsML-G2/2.36/)
- [IPTC NewsML-G2 2.36 specification](https://www.iptc.org/std/NewsML-G2/2.36/specification/NewsML-G2-2.36-specification.html)
- [IPTC NewsML-G2 2.36 release announcement](https://iptc.org/news/newsml-g2-2-36-released-adding-properties-to-describe-the-use-of-ai/)
- [API](docs/API.md)
- [D1 schema](docs/D1-SCHEMA.md)
- [Roadmap](docs/ROADMAP.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Live operations audit](docs/OPERATIONS-AUDIT-2026-12-02.md)

## Publisher

**IndraStra Global Publishing Solutions Inc.**  
Website: https://www.indrastra.com  
Issues and support: [GitHub Issues](https://github.com/indrastra/indrastra-newsml/issues)

## License

MIT License. See [LICENSE](LICENSE).
