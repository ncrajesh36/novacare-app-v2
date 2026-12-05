-- Q1 deck gap: money transmission / remittance scaffolding (not a licensed transmitter)

CREATE TABLE IF NOT EXISTS remittance_transfers (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  usd_amount NUMERIC(12, 2) NOT NULL CHECK (usd_amount > 0),
  token_amount NUMERIC(12, 2) NOT NULL CHECK (token_amount > 0),
  corridor TEXT NOT NULL DEFAULT 'US→GT'
    CHECK (corridor IN ('US→GT', 'US→SV', 'CA→GT', 'CA→SV')),
  status TEXT NOT NULL DEFAULT 'initiated'
    CHECK (status IN ('initiated', 'compliance_check', 'funded', 'settled', 'failed', 'cancelled')),
  kyc_required BOOLEAN NOT NULL DEFAULT FALSE,
  kyc_cleared BOOLEAN NOT NULL DEFAULT FALSE,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS remittance_transfers_user_idx
  ON remittance_transfers (user_id, created_at DESC);
