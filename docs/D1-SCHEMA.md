# Current D1 schema

The provisioned production database was inspected read-only on 2 December 2026. Its current tables are:

- `articles` — numeric ID, UUID, canonical URL, source platform/ID, headline, language, publisher, author, publication/update dates, status and body fields.
- `article_identifiers` — external identifier mappings, unique by scheme/identifier and article/scheme.
- `article_versions` — article-version snapshots, unique by article/version number.
- `sync_runs` — ingestion/synchronization audit records and failure details.
- `ingestion_state` — per-source continuation URL, backfill-complete flag and update timestamp.
- `_cf_KV` — Cloudflare-managed internal table; do not modify directly.

## Live row counts

Snapshot at 2 December 2026, approximately 14:51 UTC:

| Table | Rows |
|---|---:|
| `articles` | 4,971 |
| `article_identifiers` | 4,971 |
| `article_versions` | 4,992 |
| `sync_runs` | 293 |

`ingestion_state` currently contains one source row for `indrastra-blogger`, with `backfill_complete=0` and a continuation URL containing `start-index=3001`.

## Migration policy

**No destructive migration was applied.** The provisioned database and records must be preserved.

- Do not run the baseline migration against the live database as a reset.
- Future changes must be incremental SQL migrations.
- Test additive changes against a copy or staging database before production.
- Do not change existing article IDs, UUIDs, canonical URLs or identifier mappings.
- Do not manually advance or reset the ingestion cursor until the source pagination chain has been verified.

The baseline migration under `migrations/d1/0001_initial.sql` documents the original core tables; it is not a complete representation of later provisioned additions such as `ingestion_state`.
