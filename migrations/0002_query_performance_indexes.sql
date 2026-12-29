-- Query-performance indexes for the scheduled ingestion and public article listing.
-- These indexes support the exact predicates/orderings used by src/index.js.
CREATE INDEX IF NOT EXISTS idx_sync_runs_status_started_at
  ON sync_runs(status, started_at);

CREATE INDEX IF NOT EXISTS idx_articles_status_created_id
  ON articles(status, created_at DESC, id DESC);
