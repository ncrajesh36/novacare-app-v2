-- HealthToken ledger and pharmacy order requests
CREATE TABLE IF NOT EXISTS token_ledger (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('credit', 'debit')),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS token_ledger_user_idx
  ON token_ledger (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS pharmacy_orders (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  medication TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Guatemala',
  tokens_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'funded', 'shipped', 'delivered', 'cancelled')),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS pharmacy_orders_user_idx
  ON pharmacy_orders (user_id, created_at DESC);
