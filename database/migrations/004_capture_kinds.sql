-- Support frictionless capture kinds from the NovaCare ecosystem
-- (BP OCR, glucose OCR, prescription OCR, voice NLP demos).
ALTER TABLE captures
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'bp';

ALTER TABLE captures
  ADD COLUMN IF NOT EXISTS glucose NUMERIC(6, 1);

ALTER TABLE captures
  DROP CONSTRAINT IF EXISTS captures_kind_check;

ALTER TABLE captures
  ADD CONSTRAINT captures_kind_check
  CHECK (kind IN ('bp', 'glucose', 'prescription', 'voice'));
