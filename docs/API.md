# IndraStra NewsML API

Base URL: `https://newsml.indrastra.com`

## Public read endpoints

| Method and path | Purpose |
|---|---|
| `GET /` | Project landing page |
| `GET /health` | Service, database and ingestion health |
| `GET /api/v1` | API discovery |
| `GET /api/v1/articles?limit=100` | Published article list with cursor pagination |
| `GET /api/v1/articles/{id}` | Published article detail JSON |
| `GET /article/{id}.xml` | IPTC NewsML-G2 2.36 Power NewsItem XML |

All public endpoints are read-only. No registration or API key is required for basic access.

## Article archive pagination

The article-list endpoint uses keyset pagination. The default `limit` is 20 and the maximum is 100. Ordering is deterministic: `created_at DESC, id DESC`.

1. Request `GET /api/v1/articles?limit=100`.
2. If `pagination.hasMore` is `true`, pass `pagination.nextCursor` unchanged as the `cursor` query parameter on the next request.
3. Continue until `pagination.hasMore` is `false`.

The cursor is opaque. Clients must not decode, construct or modify it. The response contains `items`, `count` and `pagination` (`limit`, `hasMore`, `nextCursor`). Invalid cursors and limits return HTTP 400.

Example:

```javascript
const base = "https://newsml.indrastra.com/api/v1/articles";
let cursor = null;
const allArticles = [];

do {
  const url = new URL(base);
  url.searchParams.set("limit", "100");
  if (cursor) url.searchParams.set("cursor", cursor);

  const response = await fetch(url);
  if (!response.ok) throw new Error("NewsML API error: " + response.status);

  const page = await response.json();
  allArticles.push(...page.items);
  cursor = page.pagination.hasMore ? page.pagination.nextCursor : null;
} while (cursor);

console.log("Retrieved " + allArticles.length + " articles");
```

## Content ingestion

- Source: IndraStra.com Blogger Atom feed.
- Feed: `https://www.indrastra.com/feeds/posts/default?alt=atom&max-results=25`
- Production schedule: every five minutes while source reconciliation remains open.
- Historical importer: resumable Blogger pagination, up to 25 entries per scheduled invocation.
- Cursor state: `ingestion_state`.
- Deduplication: canonical URL or Blogger source ID.
- Version history: `article_versions`.
- Run audit: `sync_runs`.
- Write access: scheduled Worker handler only; no public ingestion or administration endpoint is exposed.

## Production snapshot — 3 December 2026

| Measure | Verified value |
|---|---:|
| Articles | 5,037 |
| Article identifiers | 5,037 |
| Article versions | 5,059 |
| Sync runs | 584 |
| Duplicate Blogger source-ID groups in D1 | 0 |
| Duplicate canonical-URL groups in D1 | 0 |
| Articles missing Blogger identifiers | 0 |
| Articles missing version records | 0 |

The production ingestion state is `backfill_complete=1` and `next_url=NULL`. Incremental ingestion is active. Latest observed run #584 completed successfully at 15:21:09 UTC, processing 25 entries without errors.

A live Blogger Atom request reported `openSearch:totalResults=5219`. Its terminal page at `start-index=5201` returned 19 entries and no next link; all 19 source IDs were found in D1. The difference between the feed-reported total and D1's 5,037 unique records is 182. The terminal-page check does not classify that difference across the complete source archive. A complete source-ID and canonical-URL set comparison remains open under [issue #8](https://github.com/indrastra/indrastra-newsml/issues/8).

See the [3 December historical archive reconciliation audit](HISTORICAL-ARCHIVE-RECONCILIATION-2026-12-03.md) for the verified findings and remaining acceptance criteria.

## NewsML-G2 version target

Production emits IPTC NewsML-G2 2.36 Power with IPTC Catalog 42. The generated XML is validated against the pinned official IPTC 2.36 Power XSD and Catalog 42 in CI.

## Known operational limitations

- The 182-record source-feed difference is not yet fully classified.
- Keep the five-minute ingestion schedule until the complete source-set reconciliation and incremental acceptance checks pass.
- External failure alerts and a verified recurring backup/restore process remain outstanding.

See the [recovery runbook](RECOVERY-RUNBOOK.md), [historical archive reconciliation audit](HISTORICAL-ARCHIVE-RECONCILIATION-2026-12-03.md) and [roadmap](ROADMAP.md).
