-- Baseline snapshot matching the provisioned IndraStra NewsML D1 database.
-- Do NOT apply to the live database: these objects already exist.
CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uuid TEXT NOT NULL UNIQUE,
  canonical_url TEXT NOT NULL UNIQUE,
  source_platform TEXT NOT NULL DEFAULT 'blogger',
  source_id TEXT,
  headline TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  publisher TEXT NOT NULL DEFAULT 'IndraStra Global',
  author TEXT,
  published_at TEXT,
  updated_at TEXT,
  content_type TEXT,
  status TEXT NOT NULL DEFAULT 'published',
  body_html TEXT,
  body_text TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  modified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_articles_published ON articles(status, published_at);
CREATE INDEX IF NOT EXISTS idx_articles_source ON articles(source_platform, source_id);

CREATE TABLE IF NOT EXISTS article_identifiers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  scheme TEXT NOT NULL,
  identifier TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(scheme, identifier),
  UNIQUE(article_id, scheme)
);

CREATE TABLE IF NOT EXISTS article_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  headline TEXT NOT NULL,
  body_html TEXT,
  body_text TEXT,
  metadata_json TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(article_id, version_number)
);

CREATE TABLE IF NOT EXISTS sync_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  started_at TEXT NOT NULL,
  completed_at TEXT,
  status TEXT NOT NULL,
  records_seen INTEGER NOT NULL DEFAULT 0,
  records_created INTEGER NOT NULL DEFAULT 0,
  records_updated INTEGER NOT NULL DEFAULT 0,
  error_message TEXT
);
