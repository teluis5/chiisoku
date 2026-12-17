CREATE TABLE IF NOT EXISTS ticket_notification_preferences (
  scope TEXT NOT NULL,
  id TEXT NOT NULL,
  label TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  enabled INTEGER NOT NULL CHECK(enabled IN (0, 1)),
  created INTEGER NOT NULL,
  expires_at INTEGER,
  PRIMARY KEY (scope, id)
);
CREATE INDEX IF NOT EXISTS ticket_notification_preferences_device ON ticket_notification_preferences(id);
