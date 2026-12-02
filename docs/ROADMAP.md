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
- [ ] Obtain and pin official IPTC 2.36 schema bundle and Catalog 42
- [ ] Implement XML generation against pinned schema
- [ ] Add schema-validation tests and golden XML fixtures
- [ ] Add controlled NewsCodes mapping
- [ ] Verify metadata/content mapping and date/time formats

## Milestone 3 — Ingestion
- [x] Blogger Atom feed parser
- [x] Stable source ID and canonical URL deduplication
- [x] Article content extraction and normalization
- [x] Import audit records
- [x] Initial feed import
- [x] Article version records
- [x] Resumable pagination importer implemented
- [x] Cursor persistence through the `ingestion_state` table
- [x] Verify successful historical backfill batches (runs #236–#243; 100 entries each)
- [x] Verify cursor advances across multiple scheduled runs (latest cursor: start-index=3301)
- [ ] Complete and reconcile historical archive backfill
- [ ] Verify incremental ingestion after backfill completion
- [ ] Robust update/correction handling tests
- [ ] Retry and failure-resilience improvements
- [ ] Add ingestion failure alerts
- [ ] Enrich and preserve Blogger labels/categories

**Operational note (2 December 2026, 10:41 UTC):** Eight consecutive scheduled runs (#236–#243) completed successfully, each processing 100 feed entries. The cursor advanced to `start-index=3301`. D1 contains 4,971 articles, 4,971 identifiers and 4,989 versions. The scheduled trigger is every five minutes (UTC), with one feed page per invocation following CPU-limit mitigation. The Blogger feed metadata has reported 5,216 entries; this is not a verified unique-article count. Full archive backfill and reconciliation remain pending.

## Milestone 4 — Operations and security
- [x] Protected-by-design ingestion (scheduled internal handler; no public write route)
- [ ] Admin authentication/authorization for future controls
- [ ] Rate limiting and abuse protection
- [x] Cloudflare Worker observability enabled
- [ ] Monitoring, logs and error alerting
- [ ] Backups and recovery runbook
- [ ] Production launch checklist and fresh external verification
- [ ] Restore normal six-hour schedule after historical backfill is complete and reconciled

## Milestone 5 — Launch readiness
- [ ] Automated parser/API tests
- [ ] XML schema validation
- [ ] API contract and error handling checks
- [ ] Feed backfill verified and reconciled
- [x] Scheduled ingestion verified with successful real runs and advancing cursor
- [ ] Monitoring and recovery procedures documented
- [ ] Final production readiness review
