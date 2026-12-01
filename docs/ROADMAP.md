# Roadmap

## Milestone 0 — Foundation
- [x] Repository and project documentation
- [x] Landing page source and Worker-served page
- [x] Cloudflare Worker/D1 infrastructure
- [x] Custom domain binding enabled for newsml.indrastra.com
- [x] D1 database inspected and preserved
- [x] Worker deployment and D1 binding verified
- [x] Public hostname and TLS externally verified during deployment
- [x] Public API endpoints verified during deployment

## Milestone 1 — Read API
- [x] Worker route skeleton
- [x] Public health and discovery endpoints
- [x] D1-backed article listing and article lookup
- [x] XML route prototype
- [x] Worker deployed
- [x] Public endpoint testing
- [ ] Automated tests

## Milestone 2 — NewsML-G2 conformance
- [x] Target release decision: NewsML-G2 2.36
- [ ] Obtain/pin official IPTC 2.36 schema bundle and catalog version 42
- [ ] Implement XML generation against pinned schema
- [ ] Add schema-validation tests and golden XML fixtures
- [ ] Add controlled NewsCodes mapping
- [ ] Verify metadata/content mapping and date/time formats

## Milestone 3 — Ingestion
- [x] Blogger Atom feed parser
- [x] Stable source ID and canonical URL deduplication
- [x] Article content extraction and normalization
- [x] Import audit records
- [x] Initial feed import (59 articles)
- [x] Incremental scheduled ingestion every six hours
- [x] Article version records
- [ ] Historical feed pagination/backfill
- [ ] Robust update/correction handling tests
- [ ] Retry and failure-resilience improvements
- [ ] Add ingestion failure alerts
- [ ] Enrich and preserve Blogger labels/categories

## Milestone 4 — Operations and security
- [x] Protected-by-design ingestion (scheduled internal handler; no public write route)
- [ ] Admin authentication/authorization for future controls
- [ ] Rate limiting and abuse protection
- [x] Cloudflare Worker observability enabled
- [ ] Monitoring, logs and error alerting
- [ ] Backups and recovery runbook
- [ ] Production launch checklist and fresh external verification

## Milestone 5 — Launch readiness
- [ ] Automated parser/API tests
- [ ] XML schema validation
- [ ] API contract and error handling checks
- [ ] Feed backfill verified and reconciled
- [ ] Scheduled ingestion verified with a real run
- [ ] Monitoring and recovery procedures documented
- [ ] Final production readiness review
