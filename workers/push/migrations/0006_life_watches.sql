CREATE TABLE IF NOT EXISTS life_devices (
  id TEXT PRIMARY KEY,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  token_hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS life_topics (
  device_id TEXT NOT NULL REFERENCES life_devices(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  created INTEGER NOT NULL,
  PRIMARY KEY (device_id, topic)
);
CREATE INDEX IF NOT EXISTS life_topics_by_topic ON life_topics(topic, created);
CREATE TABLE IF NOT EXISTS life_deliveries (
  device_id TEXT NOT NULL REFERENCES life_devices(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL,
  claimed INTEGER NOT NULL,
  delivered INTEGER,
  attempts INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (device_id, event_id)
);
CREATE INDEX IF NOT EXISTS life_deliveries_by_claim ON life_deliveries(claimed);
