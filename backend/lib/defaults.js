export const DEFAULT_REMINDERS = [
  { id: 1, label: 'Morning pills', done: true },
  { id: 2, label: 'Check blood pressure', done: false },
  { id: 3, label: 'Evening pills', done: false },
]

export const DEFAULT_ALERTS = [
  { id: 1, text: 'Patient confirmed: Morning pills', time: '7:04 AM' },
]

export const DEFAULT_BALANCE = 84.5

export const DEFAULT_MEDICATIONS = [
  { name: 'Morning pills', schedule_label: 'Daily · 8:00 AM', active: true },
  { name: 'Blood pressure check', schedule_label: 'Daily · 9:00 AM', active: true },
  { name: 'Evening pills', schedule_label: 'Daily · 8:00 PM', active: true },
]

export const MAX_MESSAGE_LENGTH = 2000
export const MAX_CHAT_HISTORY = 200
export const MAX_CHAT_STORED = 400
export const MAX_ALERTS = 100
export const MAX_REMINDERS = 50
export const MAX_MEDICATIONS = 50
export const MAX_CAPTURES = 100
export const MAX_APPOINTMENTS = 50
export const MAX_SESSIONS = 200
export const MAX_BODY_BYTES = 32_768
export const MAX_REMINDER_LABEL = 120
export const MAX_ALERT_TEXT = 240
export const MAX_ALERT_TIME = 40
export const MAX_MED_NAME = 120
export const MAX_MED_SCHEDULE = 120
export const MAX_CAPTURE_NOTE = 240
export const WRITE_RATE_LIMIT = 30
export const WRITE_RATE_WINDOW_MS = 60_000
export const MAX_REMITTANCES = 40
export const REMITTANCE_KYC_THRESHOLD_USD = 100
export const MAX_REMITTANCE_USD = 2000
export const MAX_PHARMACY_ORDERS = 20

/** Server-side pharmacy catalog — client cannot set price. */
export const PHARMACY_CATALOG = {
  'Losartan 50mg': { country: 'Guatemala', tokensCost: 25 },
  'Metformin 500mg': { country: 'El Salvador', tokensCost: 20 },
  'Amlodipine 5mg': { country: 'Guatemala', tokensCost: 18 },
}

export const PAID_MEMBERSHIP_TIERS = new Set(['core', 'total', 'family'])

export const MEMBERSHIP_TIERS = {
  essential: { maxBeneficiaries: 1, esim: false, telehealth: false, psychology: false, concierge: false, paid: false },
  core: { maxBeneficiaries: 1, esim: true, telehealth: false, psychology: false, concierge: false, paid: true },
  total: { maxBeneficiaries: 1, esim: true, telehealth: true, psychology: true, concierge: false, paid: true },
  family: { maxBeneficiaries: 3, esim: true, telehealth: true, psychology: true, concierge: true, paid: true },
}

