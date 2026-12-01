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

## Project status

**Early prototype / active development.** A Cloudflare Worker and an independent Cloudflare D1 database have been provisioned. Prototype routes use demonstration fixtures. The production ingestion pipeline, database-backed public records, comprehensive NewsML-G2 generation and official IPTC schema validation remain in development. Demonstration content must not be treated as genuine editorial output.

## Architecture

- **Runtime:** Cloudflare Workers
- **Database:** Cloudflare D1
- **Optional services:** Workers KV and Cloudflare cache
- **Source ingestion:** Blogger Atom feed / supported Blogger APIs
- **Structured content standard:** IPTC NewsML-G2
- **Public service hostname:** `newsml.indrastra.com` (custom-domain binding provisioned; DNS/TLS activation may still be pending)

## Independence and identity

IndraStra NewsML is a standalone project. It does not require IndraStra ID, IndraStra MCP or the IndraStra Article Registry.

The planned data model separates:
- Internal UUID (database primary key)
- Public numeric NewsML article ID
- Source platform and source record ID
- Canonical article URL
- Optional external identifiers (ARK, DOI, etc.)

External identifier mapping is supported as a future extension, not a launch dependency.

## Access model

The initial design provides public read access to published content, with no registration or API key required for basic reading. Ingestion and administrative write operations are restricted to authorized operators.

## Public project website

The service landing page is served at `https://newsml.indrastra.com/` after DNS and certificate activation. Its source is maintained in [site/index.html](site/index.html).

## Repository layout

```
src/                 Worker application
migrations/d1/       D1 schema migrations
standards/           IPTC schemas, catalogs and mappings
tests/               Unit, integration and XML validation tests
docs/                Architecture, roadmap and operational guides
site/                Public service landing page
wrangler.toml        Wrangler configuration
```

## Standards and documentation

- [IPTC](https://www.iptc.org/)
- [IPTC NewsML-G2](https://www.iptc.org/standards/newsml-g2/)
- [Project architecture](docs/ARCHITECTURE.md)
- [Development roadmap](docs/ROADMAP.md)
- [Deployment guide](docs/DEPLOYMENT.md)

## Publisher and contact

**IndraStra Global Publishing Solutions Inc.**  
Publisher and project operator.  
Website: https://www.indrastra.com  
Technical support, collaboration and issue reports: [GitHub Issues](https://github.com/indrastra/indrastra-newsml/issues).

## License

MIT License. See [LICENSE](LICENSE).
