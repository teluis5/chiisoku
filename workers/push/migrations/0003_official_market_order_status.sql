ALTER TABLE official_market_products ADD COLUMN order_status TEXT
  CHECK (order_status IN ('confirmed', 'not_indicated', 'unknown'));
