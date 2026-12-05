-- Compliance, membership, telehealth, concierge, labs (Phase 1 remaining PPTX gaps)

CREATE TABLE IF NOT EXISTS compliance_profiles (
  user_id TEXT PRIMARY KEY,
  kyc_status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (kyc_status IN ('not_started', 'pending', 'verified', 'rejected')),
  aml_status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (aml_status IN ('not_started', 'pending', 'cleared', 'flagged')),
  fincen_ready BOOLEAN NOT NULL DEFAULT FALSE,
  hipaa_ack BOOLEAN NOT NULL DEFAULT FALSE,
  encryption_ack BOOLEAN NOT NULL DEFAULT FALSE,
  full_name TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  id_type TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_events (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS audit_events_user_idx
  ON audit_events (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS memberships (
  user_id TEXT PRIMARY KEY,
  tier TEXT NOT NULL DEFAULT 'essential'
    CHECK (tier IN ('essential', 'core', 'total', 'family')),
  esim_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  max_beneficiaries INT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS telehealth_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  specialty TEXT NOT NULL DEFAULT 'General Physician',
  country TEXT NOT NULL DEFAULT 'Guatemala',
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'scheduled', 'completed', 'cancelled')),
  slot_label TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS telehealth_sessions_user_idx
  ON telehealth_sessions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS psychology_notes (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  mood TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS psychology_notes_user_idx
  ON psychology_notes (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS concierge_tickets (
  id BIGSERIAL PRIMARY KEY,
  sponsor_user_id TEXT NOT NULL,
  patient_user_id TEXT,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_progress', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS concierge_tickets_sponsor_idx
  ON concierge_tickets (sponsor_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS lab_orders (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  panel TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Guatemala',
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'collected', 'resulted', 'cancelled')),
  result_summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS lab_orders_user_idx
  ON lab_orders (user_id, created_at DESC);
