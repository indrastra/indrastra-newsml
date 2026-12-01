# Roadmap

## Milestone 0 — Foundation
- [x] Repository and project documentation
- [x] Landing page source
- [x] Cloudflare Worker/D1 direction
- [ ] Verify live domain and deployment
- [ ] Confirm D1 database binding and apply schema

## Milestone 1 — Read API
- [x] Worker route skeleton
- [x] Public health and discovery endpoints
- [x] D1-backed article listing and article lookup
- [x] XML route prototype
- [ ] Deploy and test against live Worker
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
- [ ] Monitoring, logs and error alerting
- [ ] Backups and recovery runbook
