# IndraStra NewsML

**Structured publishing. Standardized exchange.**

IndraStra NewsML is an independent structured publishing and content-exchange infrastructure developed by IndraStra Global. It is designed to describe, manage and distribute editorial content in machine-readable forms using the IPTC NewsML-G2 standard.

## Current status

**Production operational — NewsML-G2 2.36 live; historical pagination complete; incremental ingestion active.**

The production Worker, custom domain, D1 database and public read-only API are deployed. Scheduled Blogger Atom ingestion is active every five minutes.

Production verification on 3 December 2026:

- D1 contains 5,037 articles, 5,037 article identifiers and 5,059 article versions.
- `ingestion_state.backfill_complete=1` and `next_url=NULL`; the importer has reached the terminal pagination page and is operating in incremental mode.
- Latest synchronization run #584 completed successfully at 15:21:09 UTC, fetching 25 entries with no errors.
- Integrity checks: zero duplicate Blogger source-ID groups, zero duplicate canonical-URL groups, zero articles missing Blogger identifiers, zero orphan identifiers and zero articles missing version records.
- Production smoke tests returned HTTP 200 for `/`, `/health`, `/api/v1`, `/api/v1/articles?limit=1`, `/api/v1/articles/1` and `/article/1.xml`.
- A live Blogger feed check on 3 December reports `openSearch:totalResults=5219`. The terminal page contains 19 entries, all matched in D1; the 182-record difference from 5,037 unique D1 records is not yet fully classified. See the [3 December reconciliation audit](docs/HISTORICAL-ARCHIVE-RECONCILIATION-2026-12-03.md) and [issue #8](https://github.com/indrastra/indrastra-newsml/issues/8).
- The five-minute schedule remains active pending that source-count reconciliation. Do not change it to six-hour cadence until issue #8's remaining acceptance checks pass.
- Recurring backups and external alert delivery are not configured. The private R2 bucket has a 30-day lifecycle rule, but no verified backup object or restore test exists.

### NewsML-G2 2.36 upgrade

The production Worker now serves NewsML-G2 2.36 Power. PR #3 has been merged, and the Worker was deployed on 2 December 2026 (version `8595d320-abe6-4e5d-9fa1-da49e94ba539` (deployment `ccf742fb-ea73-4c0e-8975-cc9595e1cdd6`)). GitHub Actions run #57 passed all eleven Node unit tests, local XSD/Catalog validation and live production validation. Run #49 additionally validated the live production `/health` and `/article/1.xml` responses against the pinned IPTC 2.36 Power XSD and Catalog 42. The production XML endpoint returns HTTP 200 with `application/vnd.iptc.g2.newsitem+xml` and `standardversion="2.36"`.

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
- `GET /api/v1/articles?limit=100` — list published articles with keyset cursor pagination (maximum 100 per request)
- `GET /api/v1/articles/{id}` — published article record
- `GET /article/{id}.xml` — deployed NewsML-G2 2.36 Power NewsItem XML

Pass the opaque `pagination.nextCursor` as `cursor` on the next request until `hasMore=false`. Ordering is deterministic by immutable `created_at DESC, id DESC`. See [API documentation](docs/API.md).

## Content ingestion

Source feed:

`https://www.indrastra.com/feeds/posts/default?alt=atom&max-results=25`

- The importer follows Blogger pagination and stores a resumable cursor in `ingestion_state`.
- Historical backfill processes one page per scheduled run to stay within Worker CPU limits.
- Incremental ingestion is intended to continue after backfill completion.
- Deduplication uses canonical URL or Blogger source ID.
- Version history and synchronization audit are stored in `article_versions` and `sync_runs`.
- Public API is read-only; ingestion is performed by the scheduled Worker handler. No public write endpoint is exposed.
- Forward-only cursor validation, exact page-size progression checks, feed identity validation and compare-and-swap cursor updates are deployed.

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
- [Live operations audit](docs/OPERATIONS-AUDIT-2026-12-02.md)\n- [Historical archive reconciliation audit — 3 December 2026](docs/HISTORICAL-ARCHIVE-RECONCILIATION-2026-12-03.md)
- [Historical backfill and archive reconciliation issue #8](https://github.com/indrastra/indrastra-newsml/issues/8)
- [Recovery and backup runbook](docs/RECOVERY-RUNBOOK.md)
- [Standards resources and validation](standards/README.md)

## Publisher

**IndraStra Global Publishing Solutions Inc.**  
Website: https://www.indrastra.com  
Issues and support: [GitHub Issues](https://github.com/indrastra/indrastra-newsml/issues)

## License

MIT License. See [LICENSE](LICENSE). The vendored IPTC standards files retain their own source notices and licensing terms.
