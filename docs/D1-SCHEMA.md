# Current D1 schema

The provisioned database was inspected before applying any migration. It already contains the following tables:

- `articles` — numeric ID, UUID, canonical URL, headline, source, author, publication date, status and body fields.
- `article_identifiers` — external identifier mappings.
- `article_versions` — historical article versions.
- `sync_runs` — ingestion/synchronization audit records.

**No destructive migration was applied.** Worker code is aligned to the existing schema. Future changes must be incremental SQL migrations and should preserve current records and identifiers.

The initially proposed schema has been superseded by the provisioned D1 schema. Do not run the original schema against the live database.
