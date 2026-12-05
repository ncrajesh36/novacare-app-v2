-- Patient–Sponsor binomial linking and escalation events
CREATE TABLE IF NOT EXISTS binomial_links (
  id BIGSERIAL PRIMARY KEY,
  invite_code TEXT NOT NULL UNIQUE,
  sponsor_user_id TEXT NOT NULL,
  patient_user_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'revoked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  linked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS binomial_links_sponsor_idx
  ON binomial_links (sponsor_user_id, status);

CREATE INDEX IF NOT EXISTS binomial_links_patient_idx
  ON binomial_links (patient_user_id, status);

CREATE INDEX IF NOT EXISTS binomial_links_code_idx
  ON binomial_links (invite_code);

CREATE TABLE IF NOT EXISTS escalation_events (
  id BIGSERIAL PRIMARY KEY,
  patient_user_id TEXT NOT NULL,
  sponsor_user_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'missed_dose',
  message TEXT NOT NULL,
  reminder_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  acknowledged BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS escalation_events_sponsor_idx
  ON escalation_events (sponsor_user_id, created_at DESC);
