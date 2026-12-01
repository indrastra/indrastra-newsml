# IndraStra NewsML

**Structured publishing. Standardized exchange.**

IndraStra NewsML is an independent structured publishing and content-exchange infrastructure developed by IndraStra Global. It is being built to describe, manage and distribute editorial content in machine-readable forms using the IPTC NewsML-G2 standard.

## Objectives

- Standardize editorial metadata and article descriptions.
- Generate NewsML-G2 XML aligned with IPTC schemas, catalogs and NewsCodes.
- Expose machine-readable article endpoints, JSON APIs and discovery feeds.
- Track article publication, updates, corrections and versions.
- Ingest content from IndraStra.com and support future source platforms.
- Maintain independent article references while permitting optional mappings to ARK, DOI and other identifiers.
- Support content interoperability, syndication and downstream research or information systems.

## Current status

**Prototype deployed; ingestion and standards conformance remain under development.**

- GitHub repository and project landing page source established.
- Cloudflare Worker deployed as `indrastra-newsml`.
- Custom domain binding enabled for `newsml.indrastra.com`.
- Cloudflare D1 database provisioned and inspected.
- Existing D1 schema preserved; no destructive migration was applied.
- Worker is bound to D1 and provides public read-only routes.
- Landing page HTML is served from the Worker root.
- Public network verification is pending; the available external verification tool could not retrieve the hostname.
- No article records have been ingested yet.
- NewsML-G2 XML output is a prototype and has not yet passed official IPTC schema validation.

## Architecture

- **Runtime:** Cloudflare Workers
- **Database:** Cloudflare D1
- **Optional services:** Workers KV and Cloudflare cache
- **Source ingestion:** Blogger Atom feed / supported Blogger APIs
- **Structured content standard:** IPTC NewsML-G2
- **Public service hostname:** `newsml.indrastra.com`

## Public API

- `GET /` — project landing page
- `GET /health` — health check
- `GET /api/v1` — endpoint discovery
- `GET /api/v1/articles?limit=20` — published articles
- `GET /api/v1/articles/{id}` — article detail
- `GET /article/{id}.xml` — NewsML-G2 XML prototype

See [API documentation](docs/API.md).

## Content ingestion

The initial Blogger Atom import has completed successfully: **59 articles** are stored in D1, with **59 article-version records** and **59 source-identifier records**. Scheduled synchronization is configured to run every six hours. The public API remains read-only; the scheduled Worker handler performs ingestion internally.

## Independence and identity

IndraStra NewsML is a standalone project. It does not require IndraStra ID, IndraStra MCP or the IndraStra Article Registry.

The current D1 model includes:
- Numeric article ID
- UUID
- Source platform and source record ID
- Canonical article URL
- Optional external identifier mappings
- Article version history
- Ingestion/synchronization audit records

External identifier mapping is an extension, not a launch dependency.

## Access model

The initial design provides public read access to published content, with no registration or API key required for basic reading. Ingestion and administrative write operations will be restricted to authorized operators. The deployed public API is currently read-only.

## Public project website

`https://newsml.indrastra.com/`  
Source: [site/index.html](site/index.html)

## Repository layout

```
src/                 Worker application
migrations/d1/       D1 schema baseline and incremental migrations
standards/           IPTC schemas, catalogs and mappings (planned)
tests/               Unit, integration and XML validation tests (planned)
docs/                Architecture, roadmap, API and operations
site/                Public project landing page source
wrangler.toml        Wrangler configuration
```

## Standards and documentation

- [IPTC](https://www.iptc.org/)
- [IPTC NewsML-G2](https://www.iptc.org/standards/newsml-g2/)
- [API](docs/API.md)
- [D1 schema](docs/D1-SCHEMA.md)
- [Roadmap](docs/ROADMAP.md)
- [Deployment](docs/DEPLOYMENT.md)

## Publisher and contact

**IndraStra Global Publishing Solutions Inc.**  
Publisher and project operator.  
Website: https://www.indrastra.com  
Technical support, collaboration and issue reports: [GitHub Issues](https://github.com/indrastra/indrastra-newsml/issues).

## License

MIT License. See [LICENSE](LICENSE).
