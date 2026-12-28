-- Suhail points: earned on delivered orders, spent at checkout.
CREATE TABLE IF NOT EXISTS loyalty (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  order_id INTEGER,
  points INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_loyalty_customer ON loyalty(customer_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_loyalty_once ON loyalty(order_id, reason) WHERE order_id IS NOT NULL;
