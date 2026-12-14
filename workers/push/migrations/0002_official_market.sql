CREATE TABLE IF NOT EXISTS official_market_products (
  handle TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  product_url TEXT NOT NULL,
  available INTEGER NOT NULL CHECK (available IN (0, 1)),
  preorder INTEGER NOT NULL CHECK (preorder IN (0, 1)),
  made_to_order INTEGER NOT NULL CHECK (made_to_order IN (0, 1)),
  checked_at INTEGER NOT NULL,
  order_checked_at INTEGER,
  order_retry_after INTEGER,
  order_failures INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS official_market_events (
  id TEXT PRIMARY KEY,
  handle TEXT NOT NULL,
  title TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('stock', 'preorder', 'made_to_order', 'unlisted', 'listed', 'available')),
  checked_at INTEGER NOT NULL,
  product_url TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS official_market_events_checked_at ON official_market_events (checked_at DESC);

CREATE TABLE IF NOT EXISTS official_market_deliveries (
  event_id TEXT NOT NULL,
  subscription_id TEXT NOT NULL,
  delivered_at INTEGER NOT NULL,
  PRIMARY KEY (event_id, subscription_id)
);

CREATE TABLE IF NOT EXISTS official_market_delivery_attempts (
  event_id TEXT NOT NULL,
  subscription_id TEXT NOT NULL,
  attempts INTEGER NOT NULL,
  retry_after INTEGER NOT NULL,
  last_error TEXT NOT NULL,
  PRIMARY KEY (event_id, subscription_id)
);

CREATE TABLE IF NOT EXISTS official_market_subscriptions (
  id TEXT PRIMARY KEY,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  created INTEGER NOT NULL
);
