-- Remittance statuses: client can only move toward provider queue, never self-settle/mint tokens.

ALTER TABLE remittance_transfers DROP CONSTRAINT IF EXISTS remittance_transfers_status_check;

ALTER TABLE remittance_transfers
  ADD CONSTRAINT remittance_transfers_status_check
  CHECK (status IN (
    'awaiting_payment',
    'compliance_hold',
    'queued_for_provider',
    'initiated',
    'compliance_check',
    'funded',
    'settled',
    'failed',
    'cancelled'
  ));
