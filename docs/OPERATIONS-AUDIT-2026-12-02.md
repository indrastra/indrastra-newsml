# Live operations audit — 2 December 2026

## Scope

Read-only inspection of the Cloudflare Worker configuration and production D1 database, plus a live fetch of the Blogger Atom page at the persisted continuation URL. The audit did not alter production records, cursor values, schedules or Worker settings.

## Verified live configuration

| Item | Observed value |
|---|---|
| Worker | `indrastra-newsml` |
| D1 database | `indrastra-newsml` |
| D1 binding | `DB` |
| Cron | `*/5 * * * *` |
| Observability | Enabled |
| Persistent invocation logs | Enabled |
| Trace persistence | Enabled; trace collection disabled |

## D1 snapshot

| Table | Rows |
|---|---:|
| `articles` | 4,971 |
| `article_identifiers` | 4,971 |
| `article_versions` | 4,992 |
| `sync_runs` | 294 |

Data-integrity checks:

- Duplicate Blogger source IDs: 0.
- Blogger articles missing a Blogger identifier: 0.
- Articles missing an article-version row: 0.

## Backfill cursor verification

At the first live audit point, `ingestion_state.next_url` pointed to Blogger `start-index=3001`, with `backfill_complete=0`.

A live fetch of that exact Atom URL returned:
- 100 entry elements.
- A `rel="next"` link whose exact continuation URL contains `start-index=3101`.
- A `rel="previous"` link containing `start-index=2901`.

All 100 Blogger source IDs from page 3001 were found in production D1. This explains why processing that page did not create or update article records: it was an already-imported page.

Sync run #294 then completed:
- Started: 2026-12-02 14:55:40 UTC
- Completed: 2026-12-02 14:56:58 UTC
- Status: `completed`
- Entries seen: 100
- Articles created: 0
- Articles updated: 0
- Error: none

Immediately after run #294, production D1 showed `next_url=start-index=3101` and `backfill_complete=0`. The cursor therefore advanced from 3001 to 3101 after the page was fully processed.

An earlier documentation snapshot reported `start-index=3301`. That value could not be corroborated against the live sync history during this audit. It is treated as an unverified/stale snapshot, not proof of a current cursor regression. The backfill remains in progress.

## Code and standards findings

The production Worker still runs the previous XML generator, which emits NewsML-G2 2.33. The project target is NewsML-G2 2.36 with IPTC Catalog 42.

The remediation branch `fix/backfill-newsml-236` now contains:
- Forward-only pagination cursor validation.
- Validation that continuation URLs remain on the same approved feed identity.
- Repeated-page URL detection.
- Compare-and-swap D1 cursor updates so stale or concurrent invocations cannot overwrite a newer cursor.
- A NewsML-G2 2.36 Power generator using the News Architecture namespace.
- Pinned official IPTC 2.36 Power XSD, its `xml.xsd` dependency and Catalog 42.
- Node unit tests, an XML fixture generator, XSD/catalog validation and a GitHub Actions workflow.

These changes are in the repository branch and are not yet deployed to production. The public XML endpoint remains on the existing 2.33 implementation until the branch passes CI, is reviewed and is deployed.

## Required remaining work

### P0 — Backfill
- [x] Verify the exact live Blogger `rel="next"` link at the current cursor.
- [x] Verify the 100 entries at cursor 3001 already exist in D1.
- [x] Verify run #294 completed and advanced the cursor to 3101.
- [x] Add forward-only cursor checks and compare-and-swap cursor writes on the remediation branch.
- [ ] Continue historical backfill to the terminal page.
- [ ] Reconcile unique source IDs and canonical URLs against the completed source archive.
- [ ] Verify incremental ingestion after backfill completion.

### P1 — NewsML-G2 2.36
- [x] Pin the official IPTC 2.36 Power schema and its XML schema dependency.
- [x] Pin IPTC Catalog 42.
- [x] Implement a 2.36 Power NewsItem generator on the remediation branch.
- [x] Add a generated XML fixture and validation scripts.
- [ ] Pass GitHub Actions and schema validation.
- [ ] Review and merge the remediation branch.
- [ ] Deploy the updated Worker and verify public XML output.

### P2 — Automated quality and operations
- [x] Add parser/pagination and XML generator unit tests.
- [x] Add GitHub Actions CI.
- [ ] Add ingestion integration tests against a staging D1 database.
- [ ] Add failure and no-progress alerts.
- [ ] Document backup/export and restore procedures.
- [ ] Verify all public routes externally after deployment.

## Safety constraints

- No destructive D1 migration or reset.
- No manual cursor change was made.
- The five-minute schedule was left unchanged.
- Production Worker deployment is held until CI and review pass.
- Do not claim backfill completion or standards conformance before the relevant live checks pass.
