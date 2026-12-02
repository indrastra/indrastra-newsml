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
- [x] Node unit test harness and GitHub Actions workflow
- [x] CI green on PR #3

## Milestone 2 — NewsML-G2 conformance
- [x] Target release decision: NewsML-G2 2.36 Power
- [x] Official IPTC 2.36 Power XSD and XML dependency vendored
- [x] Official IPTC Catalog 42 vendored
- [x] Implement NewsItem generator using News Architecture namespace
- [x] Add generated XML fixture and schema/catalog validation script
- [x] Pass official 2.36 Power XSD and Catalog 42 validation in CI
- [x] Final review and merge PR #3
- [x] Deploy the 2.36 generator and verify the public XML endpoint
- [x] Validate live production NewsItem against the pinned 2.36 Power XSD and Catalog 42

## Milestone 3 — Ingestion
- [x] Blogger Atom feed parser
- [x] Stable source ID and canonical URL deduplication
- [x] Article content extraction and normalization
- [x] Import audit records
- [x] Initial feed import
- [x] Article version records
- [x] Resumable pagination importer implemented
- [x] Cursor persistence through the `ingestion_state` table
- [x] Verify live Blogger next-link at cursor 3001 (next page 3101)
- [x] Verify all 100 source IDs on page 3001 already existed in D1
- [x] Verify run #294 completed and advanced cursor to 3101
- [x] Add forward-only cursor validation, exact page progression and compare-and-swap cursor writes
- [x] Correct incremental mode so a completed backfill remains complete
- [x] Reduce Blogger page size to 25 entries after verifying 100-entry pages can exceed 1.8 MB
- [x] Mark ingestion health degraded when a run remains active beyond ten minutes
- [ ] Complete and reconcile historical archive backfill
- [ ] Verify incremental ingestion after backfill completion
- [ ] Robust update/correction handling tests against staging D1
- [ ] Retry and failure-resilience integration tests
- [ ] Add ingestion failure and no-progress alert delivery
- [ ] Enrich and preserve Blogger labels/categories

**Live snapshot (2 December 2026):** D1 contains 4,971 articles, 4,971 identifiers and 4,992 versions. There are 297 sync runs. The live cursor is start-index=3301 and backfill_complete=0. Run #294 processed the preceding page at start-index=3001, saw 100 entries, created/updated zero because all 100 source IDs were already present, and advanced the cursor to 3101. The earlier 3301 snapshot could not be corroborated and is treated as stale/unverified. The backfill remains active.

## Milestone 4 — Operations and security
- [x] Protected-by-design ingestion (scheduled internal handler; no public write route)
- [ ] Admin authentication/authorization for future controls
- [ ] Rate limiting and abuse protection
- [x] Cloudflare Worker observability enabled
- [x] Persistent invocation logs enabled
- [ ] Monitoring, logs and error/no-progress alert delivery
- [x] Recovery and backup procedures documented in `docs/RECOVERY-RUNBOOK.md`
- [ ] Configure and verify an actual D1 backup/export retention schedule
- [ ] Production launch checklist and fresh external verification
- [ ] Restore normal six-hour schedule after historical backfill is complete and reconciled

## Milestone 5 — Launch readiness
- [x] Automated Node unit tests
- [x] XML schema/catalog validation pipeline
- [x] CI green (all eleven Node unit tests and NewsML-G2 2.36 XSD/Catalog validation passed)
- [ ] API contract and error handling checks
- [ ] Feed backfill verified and reconciled
- [x] Scheduled ingestion has recorded successful real runs and a verified cursor advance from 3001 to 3101
- [ ] Scheduled ingestion proven to advance through the full archive
- [ ] Monitoring and recovery procedures documented
- [ ] Final production readiness review

## Release gate

Do not mark production-ready until the backfill is complete and reconciled, the 2.36 generator passes the pinned official Power XSD and Catalog 42 checks, PR #3 is merged, the public routes are externally verified after deployment, and operations/recovery controls are documented.
