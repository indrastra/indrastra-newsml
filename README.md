# IndraStra NewsML

**Structured publishing. Standardized exchange.**

IndraStra NewsML is an independent structured publishing and content-exchange infrastructure developed by IndraStra Global. It is designed to describe, manage and distribute editorial content in machine-readable forms using the IPTC NewsML-G2 standard.

## Current status

**Core service deployed; historical backfill in progress; NewsML-G2 2.36 implementation validated in CI and awaiting merge/deployment.**

The production Worker, custom domain, D1 database and public read-only API are deployed. Scheduled Blogger Atom ingestion is active every five minutes.

Live D1 audit on 2 December 2026:

- 4,971 articles, 4,971 article identifiers and 4,992 article versions.
- 294 synchronization-run records.
- No duplicate Blogger source IDs.
- No Blogger articles missing their identifier.
- No articles missing a version record.
- The current continuation URL is `start-index=3101`, with `backfill_complete=0`.
- Run #294 processed the page at `start-index=3001`: 100 entries seen, 0 created and 0 updated. All 100 source IDs were already present in D1. The run completed successfully and advanced the cursor to 3101.
- The earlier documentation snapshot showing `start-index=3301` could not be corroborated against the live sync history and is treated as an unverified stale snapshot, not proof of a live cursor regression.

The public health endpoint now exposes safe ingestion telemetry, including backfill state, next cursor and the latest run summary. It returns a degraded status when the latest sync run failed. The five-minute ingestion schedule remains active. The historical backfill is not complete and must be reconciled before the normal six-hour schedule is restored.

### NewsML-G2 2.36 upgrade

The production Worker still serves the previous 2.33 XML implementation. PR #3 contains the 2.36 Power generator, official IPTC 2.36 Power XSD and `xml.xsd` dependency, Catalog 42, cursor protections, unit tests and schema/catalog validation.

**GitHub Actions CI passed** on 2 December 2026 (run #31): all eight Node unit tests passed, and the generated NewsItem passed the official IPTC 2.36 Power XSD and Catalog 42 alias validation. The PR remains open for final review and merge. Production deployment and external endpoint verification remain pending.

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
- **Target structured content standard:** IPTC NewsML-G2 2.36 Power
- **Target IPTC catalog:** Catalog 42
- **Public hostname:** `newsml.indrastra.com`

## Public API

- `GET /` — project landing page
- `GET /health` — service/database health, backfill mode, cursor and last synchronization summary (without exposing internal error details)
- `GET /api/v1` — endpoint discovery
- `GET /api/v1/articles?limit=20` — list published articles
- `GET /api/v1/articles/{id}` — published article record
- `GET /article/{id}.xml` — currently deployed 2.33 XML implementation; 2.36 upgrade pending deployment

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
- Forward-only cursor validation, page-size progression checks, feed identity validation and compare-and-swap cursor updates are included in PR #3; production deployment is pending.

## Standards resources

Official IPTC resources are pinned under [standards/](standards/README.md):

- NewsML-G2 2.36 Power XSD
- XML namespace dependency
- IPTC Catalog 42

The generated NewsItem passes the local XSD and Catalog 42 alias checks in CI. The official IPTC standard is published under CC BY 4.0; source attribution and notices are retained.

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
standards/           Pinned IPTC schemas, catalog and mappings
tests/               Automated tests and generated validation fixtures
scripts/             Schema and catalog validation
docs/                Architecture, roadmap, API and operations
site/                Public landing page source
.github/workflows/   GitHub Actions CI
wrangler.toml        Wrangler configuration
package.json         Node test commands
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
- [Recovery and backup runbook](docs/RECOVERY-RUNBOOK.md)
- [Standards resources and validation](standards/README.md)

## Publisher

**IndraStra Global Publishing Solutions Inc.**  
Website: https://www.indrastra.com  
Issues and support: [GitHub Issues](https://github.com/indrastra/indrastra-newsml/issues)

## License

MIT License. See [LICENSE](LICENSE). The vendored IPTC standards files retain their own source notices and licensing terms.
