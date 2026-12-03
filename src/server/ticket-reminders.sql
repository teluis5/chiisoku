CREATE TABLE IF NOT EXISTS ticket_reminders_v2 (event_id TEXT NOT NULL, id TEXT NOT NULL, endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, token_hash TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (event_id, id));
CREATE TABLE IF NOT EXISTS ticket_deliveries_v2 (job_id TEXT NOT NULL, subscription_id TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (job_id, subscription_id));
CREATE TABLE IF NOT EXISTS ticket_test_limits (id TEXT PRIMARY KEY, last_sent INTEGER NOT NULL);
