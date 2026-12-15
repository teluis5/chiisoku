CREATE TABLE IF NOT EXISTS community_posts (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  published_at TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'published', 'rejected', 'deleted')),
  nickname TEXT NOT NULL,
  message TEXT NOT NULL,
  product_id TEXT,
  stock_status TEXT CHECK (stock_status IS NULL OR stock_status IN ('available', 'low', 'sold-out')),
  stock_location TEXT,
  photo_data BLOB,
  photo_type TEXT
);

CREATE INDEX IF NOT EXISTS community_posts_public_idx
  ON community_posts(status, published_at DESC);

CREATE INDEX IF NOT EXISTS community_posts_review_idx
  ON community_posts(status, created_at ASC);
