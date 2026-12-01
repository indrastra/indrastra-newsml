# Roadmap

## Milestone 0 — Foundation
- [x] Repository and project documentation
- [x] Landing page source and Worker-served page
- [x] Cloudflare Worker/D1 infrastructure
- [x] Custom domain binding enabled for newsml.indrastra.com
- [x] D1 database inspected and preserved
- [x] Worker deployment and D1 binding verified through Cloudflare API
- [ ] External DNS/TLS/public endpoint verification

## Milestone 1 — Read API
- [x] Worker route skeleton
- [x] Public health and discovery endpoints
- [x] D1-backed article listing and article lookup
- [x] XML route prototype
- [x] Worker deployed
- [ ] External live endpoint testing
- [ ] Add automated tests

## Milestone 2 — NewsML-G2 conformance
- [ ] Confirm target NewsML-G2 version
- [ ] Obtain official IPTC schema bundle and catalog
- [ ] Implement XML generation against schema
- [ ] Add schema validation tests
- [ ] Add controlled NewsCodes mapping

## Milestone 3 — Ingestion
- [ ] Blogger Atom feed parser
- [ ] Stable source ID and canonical URL deduplication
- [ ] Article content extraction and normalization
- [ ] Import audit records
- [ ] Incremental feed ingestion

## Milestone 4 — Operations and security
- [ ] Protected ingestion endpoint
- [ ] Admin authentication/authorization
- [ ] Rate limiting and abuse protection
- [x] Cloudflare Worker observability enabled
- [ ] Monitoring, logs and error alerting
- [ ] Backups and recovery runbook
