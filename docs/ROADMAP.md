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
- [ ] Pin official IPTC 2.36 Power schema bundle and dependencies
- [ ] Pin official IPTC Catalog 42 with checksum
- [ ] Implement XML generation against pinned schema
- [ ] Add schema-validation tests and golden XML fixtures
- [ ] Add controlled NewsCodes mapping
- [ ] Verify metadata/content mapping and date/time formats
- [ ] Verify the AI provenance fields available in 2.36 and define editorial policy for their use

## Milestone 3 — Ingestion
- [x] Blogger Atom feed parser
- [x] Stable source ID and canonical URL deduplication
- [x] Article content extraction and normalization
- [x] Import audit records
- [x] Initial feed import
- [x] Article version records
- [x] Resumable pagination importer implemented
- [x] Cursor persistence through the `ingestion_state` table
- [ ] Resolve live cursor discrepancy/regression (current live cursor start-index=3001; previous recorded cursor start-index=3301)
- [ ] Verify monotonic cursor advancement and Blogger next-link semantics
- [ ] Complete and reconcile historical archive backfill
- [ ] Verify incremental ingestion after backfill completion
- [ ] Robust update/correction handling tests
- [ ] Retry and failure-resilience improvements
- [ ] Add ingestion failure and no-progress alerts
- [ ] Enrich and preserve Blogger labels/categories

**Live audit (2 December 2026, 14:51 UTC):** D1 contains 4,971 articles, 4,971 identifiers and 4,992 versions. There are 293 sync runs. Latest inspected run #293 completed successfully, saw 100 entries, and created/updated zero articles. The current ingestion cursor is start-index=3001 and backfill_complete=0. An earlier project snapshot recorded start-index=3301. This is a material discrepancy; do not claim backfill progress until the source pagination chain and cursor movement have been verified.

## Milestone 4 — Operations and security
- [x] Protected-by-design ingestion (scheduled internal handler; no public write route)
- [ ] Admin authentication/authorization for future controls
- [ ] Rate limiting and abuse protection
- [x] Cloudflare Worker observability enabled
- [ ] Monitoring, logs and error/no-progress alerting
- [ ] Backups and recovery runbook
- [ ] Production launch checklist and fresh external verification
- [ ] Restore normal six-hour schedule after historical backfill is complete and reconciled

## Milestone 5 — Launch readiness
- [ ] Automated parser/API/ingestion tests
- [ ] XML schema validation against pinned IPTC 2.36 Power XSD
- [ ] API contract and error handling checks
- [ ] Feed backfill verified and reconciled
- [x] Scheduled ingestion has recorded successful runs
- [ ] Scheduled ingestion proven to advance monotonically through the archive
- [ ] Monitoring and recovery procedures documented
- [ ] Final production readiness review

## Release gate

IndraStra NewsML must not be marked production-ready until all Milestone 2 and Milestone 5 checks are complete, the historical backfill is reconciled, and the live public XML output passes the pinned official IPTC 2.36 Power schema.
