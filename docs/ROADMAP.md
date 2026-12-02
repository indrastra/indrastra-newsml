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
- [x] Node unit test harness and GitHub Actions workflow added on remediation branch
- [ ] CI green on the remediation branch

## Milestone 2 — NewsML-G2 conformance
- [x] Target release decision: NewsML-G2 2.36 Power
- [x] Official IPTC 2.36 Power XSD and XML dependency vendored
- [x] Official IPTC Catalog 42 vendored
- [x] Implement NewsItem generator using News Architecture namespace
- [x] Add generated XML fixture and schema/catalog validation script
- [ ] Pass XSD and Catalog 42 validation in CI
- [ ] Review and merge the remediation branch
- [ ] Deploy the 2.36 generator and verify the public XML endpoint
- [ ] Verify all generated records and metadata mappings in production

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
- [x] Add forward-only cursor validation and compare-and-swap cursor writes on remediation branch
- [ ] Complete and reconcile historical archive backfill
- [ ] Verify incremental ingestion after backfill completion
- [ ] Robust update/correction handling tests against staging D1
- [ ] Retry and failure-resilience integration tests
- [ ] Add ingestion failure and no-progress alerts
- [ ] Enrich and preserve Blogger labels/categories

**Live snapshot (2 December 2026):** D1 contains 4,971 articles, 4,971 identifiers and 4,992 versions. There are 294 sync runs. The live cursor is start-index=3101 and backfill_complete=0. Run #294 processed the preceding page at start-index=3001, saw 100 entries, created/updated zero because all 100 source IDs were already present, and advanced the cursor to 3101. An earlier snapshot recorded 3301 but could not be corroborated; it is treated as stale/unverified. The backfill remains active.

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
- [x] Automated Node unit tests added
- [x] XML schema/catalog validation pipeline added
- [ ] CI green and reviewed
- [ ] XML schema validation passes against pinned IPTC 2.36 Power XSD
- [ ] API contract and error handling checks
- [ ] Feed backfill verified and reconciled
- [x] Scheduled ingestion has recorded successful real runs and a verified cursor advance from 3001 to 3101
- [ ] Scheduled ingestion proven to advance through the full archive
- [ ] Monitoring and recovery procedures documented
- [ ] Final production readiness review

## Release gate

Do not mark production-ready until the backfill is complete and reconciled, the 2.36 generator passes the pinned official Power XSD and Catalog 42 checks, CI is green, the public routes are externally verified after deployment, and operations/recovery controls are documented.
