import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import {
  DEFAULT_ALERTS,
  DEFAULT_BALANCE,
  DEFAULT_MEDICATIONS,
  DEFAULT_REMINDERS,
  MAX_ALERTS,
  MAX_APPOINTMENTS,
  MAX_CAPTURES,
  MAX_CHAT_HISTORY,
  MAX_CHAT_STORED,
  MAX_MEDICATIONS,
  MAX_REMINDERS,
  MAX_PHARMACY_ORDERS,
  MAX_REMITTANCES,
  MAX_REMITTANCE_USD,
  MEMBERSHIP_TIERS,
  PHARMACY_CATALOG,
  REMITTANCE_KYC_THRESHOLD_USD,
} from './defaults.js'

export class LimitExceededError extends Error {
  constructor(message) {
    super(message)
    this.name = 'LimitExceededError'
  }
}

const { Pool } = pg

const memory = {
  state: new Map(),
  chats: new Map(),
  captures: new Map(),
  appointments: new Map(),
  medications: new Map(),
  links: [],
  escalations: [],
  tokenLedger: [],
  pharmacyOrders: [],
  compliance: new Map(),
  audit: [],
  memberships: new Map(),
  telehealth: [],
  psychology: [],
  concierge: [],
  labs: [],
  remittances: [],
  nextId: 1,
}

function makeInviteCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return code
}

function mapLink(row) {
  return {
    id: Number(row.id),
    inviteCode: row.invite_code ?? row.inviteCode,
    sponsorUserId: row.sponsor_user_id ?? row.sponsorUserId,
    patientUserId: row.patient_user_id ?? row.patientUserId ?? null,
    status: row.status,
    createdAt: row.created_at || row.createdAt,
    linkedAt: row.linked_at || row.linkedAt || null,
  }
}

function mapEscalation(row) {
  return {
    id: Number(row.id),
    patientUserId: row.patient_user_id ?? row.patientUserId,
    sponsorUserId: row.sponsor_user_id ?? row.sponsorUserId,
    kind: row.kind,
    message: row.message,
    reminderLabel: row.reminder_label ?? row.reminderLabel ?? null,
    createdAt: row.created_at || row.createdAt,
    acknowledged: Boolean(row.acknowledged),
  }
}

function nextMemoryId() {
  memory.nextId += 1
  return memory.nextId
}

let pool = null
let schemaReady = false

function databaseUrl() {
  const url = process.env.DATABASE_URL
  return typeof url === 'string' && url.trim() ? url.trim() : ''
}

export function usingDatabase() {
  return Boolean(databaseUrl())
}

function getPool() {
  if (!usingDatabase()) return null
  if (!pool) {
    pool = new Pool({
      connectionString: databaseUrl(),
      max: 5,
      idleTimeoutMillis: 30_000,
    })
  }
  return pool
}

async function ensureSchema() {
  const p = getPool()
  if (!p || schemaReady) return p
  // backend/lib → repo root
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
  const migrationsDir = path.join(root, 'database', 'migrations')
  const files = fs
    .readdirSync(migrationsDir)
    .filter((name) => name.endsWith('.sql'))
    .sort()

  await p.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  for (const filename of files) {
    const { rows } = await p.query(
      `SELECT 1 FROM schema_migrations WHERE filename = $1`,
      [filename],
    )
    if (rows.length) continue
    const sql = fs.readFileSync(path.join(migrationsDir, filename), 'utf8')
    const client = await p.connect()
    try {
      await client.query('BEGIN')
      await client.query(sql)
      await client.query(`INSERT INTO schema_migrations (filename) VALUES ($1)`, [filename])
      await client.query('COMMIT')
    } catch (err) {
      try {
        await client.query('ROLLBACK')
      } catch {
        // ignore rollback errors
      }
      throw err
    } finally {
      client.release()
    }
  }

  schemaReady = true
  return p
}

/** Run fn(client) inside a single-connection transaction. fn(null) when memory mode. */
async function withTransaction(fn) {
  const p = await ensureSchema()
  if (!p) return fn(null)
  const client = await p.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    try {
      await client.query('ROLLBACK')
    } catch {
      // ignore rollback errors
    }
    throw err
  } finally {
    client.release()
  }
}

function memoryKey(userId, stage) {
  return `${stage}:${userId}`
}

function defaultState() {
  return {
    reminders: structuredClone(DEFAULT_REMINDERS),
    alerts: structuredClone(DEFAULT_ALERTS),
    balance: DEFAULT_BALANCE,
    sampleData: !usingDatabase(),
  }
}

function mapCapture(row) {
  return {
    id: Number(row.id),
    kind: row.kind || 'bp',
    systolic: row.systolic,
    diastolic: row.diastolic,
    glucose: row.glucose != null ? Number(row.glucose) : null,
    source: row.source,
    note: row.note || '',
    createdAt: row.created_at || row.createdAt,
  }
}

function mapMedication(row) {
  return {
    id: Number(row.id),
    name: row.name,
    scheduleLabel: row.schedule_label ?? row.scheduleLabel ?? '',
    active: Boolean(row.active),
    createdAt: row.created_at || row.createdAt,
  }
}

export async function getState(userId, stage = 'production', client = null) {
  const p = client || (await ensureSchema())
  if (!p) {
    const key = memoryKey(userId, stage)
    if (!memory.state.has(key)) memory.state.set(key, defaultState())
    return { ...memory.state.get(key), sampleData: true }
  }

  const { rows } = await p.query(
    `SELECT reminders, alerts, balance::float8 AS balance
     FROM app_state WHERE user_id = $1`,
    [userId],
  )
  if (!rows.length) {
    const seeded = defaultState()
    await p.query(
      `INSERT INTO app_state (user_id, reminders, alerts, balance)
       VALUES ($1, $2::jsonb, $3::jsonb, $4)
       ON CONFLICT (user_id) DO NOTHING`,
      [userId, JSON.stringify(seeded.reminders), JSON.stringify(seeded.alerts), seeded.balance],
    )
    return { ...seeded, sampleData: false }
  }
  return {
    reminders: rows[0].reminders,
    alerts: rows[0].alerts,
    balance: Number(rows[0].balance),
    sampleData: false,
  }
}

export async function saveState(userId, patch, stage = 'production', client = null) {
  const current = await getState(userId, stage, client)
  const next = {
    reminders: Array.isArray(patch.reminders)
      ? patch.reminders.slice(0, MAX_REMINDERS)
      : current.reminders,
    alerts: Array.isArray(patch.alerts) ? patch.alerts.slice(0, MAX_ALERTS) : current.alerts,
    balance:
      typeof patch.balance === 'number' && Number.isFinite(patch.balance)
        ? patch.balance
        : current.balance,
  }

  const p = client || (await ensureSchema())
  if (!p) {
    memory.state.set(memoryKey(userId, stage), { ...next, sampleData: true })
    return { ...next, sampleData: true }
  }

  await p.query(
    `INSERT INTO app_state (user_id, reminders, alerts, balance, updated_at)
     VALUES ($1, $2::jsonb, $3::jsonb, $4, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       reminders = EXCLUDED.reminders,
       alerts = EXCLUDED.alerts,
       balance = EXCLUDED.balance,
       updated_at = NOW()`,
    [userId, JSON.stringify(next.reminders), JSON.stringify(next.alerts), next.balance],
  )
  return { ...next, sampleData: false }
}

export async function listChat(userId, sessionId = 'patient', stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    const key = memoryKey(`${userId}:${sessionId}`, stage)
    return memory.chats.get(key) ?? []
  }
  const { rows } = await p.query(
    `SELECT id, role, text, created_at
     FROM chat_messages
     WHERE user_id = $1 AND session_id = $2
     ORDER BY created_at ASC, id ASC
     LIMIT $3`,
    [userId, sessionId, MAX_CHAT_HISTORY],
  )
  return rows.map((r) => ({
    id: Number(r.id),
    from: r.role === 'user' ? 'user' : 'ai',
    text: r.text,
    createdAt: r.created_at,
  }))
}

export async function countChatMessages(userId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    let total = 0
    const prefix = `${stage}:${userId}:`
    for (const [key, list] of memory.chats.entries()) {
      if (key.startsWith(prefix)) total += list.length
    }
    return total
  }
  const { rows } = await p.query(
    `SELECT COUNT(*)::int AS n FROM chat_messages WHERE user_id = $1`,
    [userId],
  )
  return rows[0].n
}

export async function appendChat(userId, sessionId, role, text, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    const key = memoryKey(`${userId}:${sessionId}`, stage)
    const list = memory.chats.get(key) ?? []
    const total = await countChatMessages(userId, stage)
    if (total >= MAX_CHAT_STORED) {
      throw new LimitExceededError(`chat history full (max ${MAX_CHAT_STORED})`)
    }
    const row = {
      id: nextMemoryId(),
      from: role === 'user' ? 'user' : 'ai',
      text,
      createdAt: new Date().toISOString(),
    }
    list.push(row)
    memory.chats.set(key, list.slice(-MAX_CHAT_HISTORY))
    return row
  }

  const count = await countChatMessages(userId, stage)
  if (count >= MAX_CHAT_STORED) {
    throw new LimitExceededError(`chat history full (max ${MAX_CHAT_STORED})`)
  }

  const { rows } = await p.query(
    `INSERT INTO chat_messages (user_id, session_id, role, text)
     VALUES ($1, $2, $3, $4)
     RETURNING id, role, text, created_at`,
    [userId, sessionId, role, text],
  )
  return {
    id: Number(rows[0].id),
    from: rows[0].role === 'user' ? 'user' : 'ai',
    text: rows[0].text,
    createdAt: rows[0].created_at,
  }
}

export async function countCaptures(userId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    return (memory.captures.get(memoryKey(userId, stage)) ?? []).length
  }
  const { rows } = await p.query(
    `SELECT COUNT(*)::int AS n FROM captures WHERE user_id = $1`,
    [userId],
  )
  return rows[0].n
}

export async function addCapture(
  userId,
  {
    kind = 'bp',
    systolic = 0,
    diastolic = 0,
    glucose = null,
    source = 'demo',
    note = '',
  },
  stage = 'production',
) {
  const p = await ensureSchema()
  if (!p) {
    const key = memoryKey(userId, stage)
    const list = memory.captures.get(key) ?? []
    if (list.length >= MAX_CAPTURES) {
      throw new LimitExceededError(`too many captures (max ${MAX_CAPTURES})`)
    }
    const row = {
      id: nextMemoryId(),
      kind,
      systolic,
      diastolic,
      glucose,
      source,
      note: note || '',
      createdAt: new Date().toISOString(),
    }
    list.unshift(row)
    memory.captures.set(key, list.slice(0, MAX_CAPTURES))
    return row
  }

  const n = await countCaptures(userId, stage)
  if (n >= MAX_CAPTURES) {
    throw new LimitExceededError(`too many captures (max ${MAX_CAPTURES})`)
  }

  const { rows } = await p.query(
    `INSERT INTO captures (user_id, kind, systolic, diastolic, glucose, source, note)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, kind, systolic, diastolic, glucose, source, note, created_at`,
    [userId, kind, systolic, diastolic, glucose, source, note || ''],
  )
  return mapCapture(rows[0])
}

export async function listCaptures(userId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    return memory.captures.get(memoryKey(userId, stage)) ?? []
  }
  const { rows } = await p.query(
    `SELECT id, kind, systolic, diastolic, glucose, source, note, created_at
     FROM captures WHERE user_id = $1
     ORDER BY created_at DESC, id DESC
     LIMIT $2`,
    [userId, MAX_CAPTURES],
  )
  return rows.map(mapCapture)
}

export async function countAppointments(userId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    return (memory.appointments.get(memoryKey(userId, stage)) ?? []).length
  }
  const { rows } = await p.query(
    `SELECT COUNT(*)::int AS n FROM appointments WHERE user_id = $1`,
    [userId],
  )
  return rows[0].n
}

export async function addAppointment(userId, { symptoms, doctor, status = 'confirmed' }, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    const key = memoryKey(userId, stage)
    const list = memory.appointments.get(key) ?? []
    if (list.length >= MAX_APPOINTMENTS) {
      throw new LimitExceededError(`too many appointments (max ${MAX_APPOINTMENTS})`)
    }
    const row = {
      id: nextMemoryId(),
      symptoms,
      doctor,
      status,
      createdAt: new Date().toISOString(),
    }
    list.unshift(row)
    memory.appointments.set(key, list.slice(0, MAX_APPOINTMENTS))
    return row
  }

  const n = await countAppointments(userId, stage)
  if (n >= MAX_APPOINTMENTS) {
    throw new LimitExceededError(`too many appointments (max ${MAX_APPOINTMENTS})`)
  }

  const { rows } = await p.query(
    `INSERT INTO appointments (user_id, symptoms, doctor, status)
     VALUES ($1, $2, $3, $4)
     RETURNING id, symptoms, doctor, status, created_at`,
    [userId, symptoms, doctor, status],
  )
  return {
    id: Number(rows[0].id),
    symptoms: rows[0].symptoms,
    doctor: rows[0].doctor,
    status: rows[0].status,
    createdAt: rows[0].created_at,
  }
}

export async function listAppointments(userId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    return memory.appointments.get(memoryKey(userId, stage)) ?? []
  }
  const { rows } = await p.query(
    `SELECT id, symptoms, doctor, status, created_at
     FROM appointments WHERE user_id = $1
     ORDER BY created_at DESC, id DESC
     LIMIT $2`,
    [userId, MAX_APPOINTMENTS],
  )
  return rows.map((r) => ({
    id: Number(r.id),
    symptoms: r.symptoms,
    doctor: r.doctor,
    status: r.status,
    createdAt: r.created_at,
  }))
}

async function seedMedicationsIfEmpty(userId, stage) {
  const existing = await listMedications(userId, stage, { skipSeed: true })
  if (existing.length) return existing

  const seeded = []
  for (const med of DEFAULT_MEDICATIONS) {
    seeded.push(await addMedication(userId, med, stage))
  }
  return seeded
}

export async function listMedications(userId, stage = 'production', options = {}) {
  const p = await ensureSchema()
  if (!p) {
    const key = memoryKey(userId, stage)
    if (!memory.medications.has(key) && !options.skipSeed) {
      memory.medications.set(
        key,
        DEFAULT_MEDICATIONS.map((m) => ({
          id: nextMemoryId(),
          name: m.name,
          scheduleLabel: m.schedule_label,
          active: m.active,
          createdAt: new Date().toISOString(),
        })),
      )
    }
    return memory.medications.get(key) ?? []
  }

  const { rows } = await p.query(
    `SELECT id, name, schedule_label, active, created_at
     FROM medications WHERE user_id = $1
     ORDER BY active DESC, id ASC
     LIMIT $2`,
    [userId, MAX_MEDICATIONS],
  )
  if (!rows.length && !options.skipSeed) {
    return seedMedicationsIfEmpty(userId, stage)
  }
  return rows.map(mapMedication)
}

export async function addMedication(
  userId,
  { name, schedule_label = '', scheduleLabel = '', active = true },
  stage = 'production',
) {
  const label = schedule_label || scheduleLabel || ''
  const p = await ensureSchema()
  if (!p) {
    const key = memoryKey(userId, stage)
    const list = memory.medications.get(key) ?? []
    if (list.length >= MAX_MEDICATIONS) {
      throw new Error(`too many medications (max ${MAX_MEDICATIONS})`)
    }
    const row = {
      id: nextMemoryId(),
      name,
      scheduleLabel: label,
      active: Boolean(active),
      createdAt: new Date().toISOString(),
    }
    list.push(row)
    memory.medications.set(key, list)
    return row
  }

  const count = await p.query(`SELECT COUNT(*)::int AS n FROM medications WHERE user_id = $1`, [userId])
  if (count.rows[0].n >= MAX_MEDICATIONS) {
    throw new Error(`too many medications (max ${MAX_MEDICATIONS})`)
  }

  const { rows } = await p.query(
    `INSERT INTO medications (user_id, name, schedule_label, active)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, schedule_label, active, created_at`,
    [userId, name, label, Boolean(active)],
  )
  return mapMedication(rows[0])
}

export async function createSponsorInvite(sponsorUserId, stage = 'production') {
  const membership = await getMembership(sponsorUserId, stage)
  const max = MEMBERSHIP_TIERS[membership.tier]?.maxBeneficiaries ?? 1
  const existing = (await listLinksForUser(sponsorUserId, stage)).filter(
    (l) => l.sponsorUserId === sponsorUserId && (l.status === 'pending' || l.status === 'active'),
  )
  // Reuse an open pending invite instead of failing — common when Create is tapped twice.
  const pending = existing.find((l) => l.status === 'pending')
  if (existing.length >= max) {
    if (pending) return pending
    throw new Error(
      `Beneficiary limit reached for ${membership.tier} plan (max ${max}). Upgrade to Family Core for up to 3.`,
    )
  }

  const p = await ensureSchema()
  let inviteCode = makeInviteCode()

  if (!p) {
    // Avoid collisions in memory mode.
    while (memory.links.some((l) => l.inviteCode === inviteCode && l.status !== 'revoked')) {
      inviteCode = makeInviteCode()
    }
    const row = {
      id: nextMemoryId(),
      inviteCode,
      sponsorUserId,
      patientUserId: null,
      status: 'pending',
      createdAt: new Date().toISOString(),
      linkedAt: null,
      stage,
    }
    memory.links.unshift(row)
    return mapLink(row)
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const { rows } = await p.query(
        `INSERT INTO binomial_links (invite_code, sponsor_user_id, status)
         VALUES ($1, $2, 'pending')
         RETURNING id, invite_code, sponsor_user_id, patient_user_id, status, created_at, linked_at`,
        [inviteCode, sponsorUserId],
      )
      return mapLink(rows[0])
    } catch {
      inviteCode = makeInviteCode()
    }
  }
  throw new Error('could not create invite code')
}

export async function listLinksForUser(userId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    return memory.links
      .filter(
        (l) =>
          l.stage === stage &&
          l.status !== 'revoked' &&
          (l.sponsorUserId === userId || l.patientUserId === userId),
      )
      .map(mapLink)
  }
  const { rows } = await p.query(
    `SELECT id, invite_code, sponsor_user_id, patient_user_id, status, created_at, linked_at
     FROM binomial_links
     WHERE status <> 'revoked'
       AND (sponsor_user_id = $1 OR patient_user_id = $1)
     ORDER BY created_at DESC`,
    [userId],
  )
  return rows.map(mapLink)
}

export async function joinWithInviteCode(patientUserId, inviteCode, stage = 'production') {
  const code = String(inviteCode || '')
    .trim()
    .toUpperCase()
  if (!code) throw new Error('invite code required')

  const p = await ensureSchema()
  if (!p) {
    const link = memory.links.find(
      (l) => l.stage === stage && l.inviteCode === code && l.status === 'pending',
    )
    if (!link) throw new Error('invalid or used invite code')
    link.patientUserId = patientUserId
    link.status = 'active'
    link.linkedAt = new Date().toISOString()
    return mapLink(link)
  }

  const { rows } = await p.query(
    `UPDATE binomial_links
     SET patient_user_id = $1,
         status = 'active',
         linked_at = NOW()
     WHERE invite_code = $2
       AND status = 'pending'
       AND patient_user_id IS NULL
     RETURNING id, invite_code, sponsor_user_id, patient_user_id, status, created_at, linked_at`,
    [patientUserId, code],
  )
  if (!rows.length) throw new Error('invalid or used invite code')
  return mapLink(rows[0])
}

export async function revokeLink(userId, linkId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    const link = memory.links.find((l) => l.id === Number(linkId) && l.stage === stage)
    if (!link) throw new Error('link not found')
    if (link.sponsorUserId !== userId && link.patientUserId !== userId) {
      throw new Error('not allowed')
    }
    link.status = 'revoked'
    return mapLink(link)
  }

  const { rows } = await p.query(
    `UPDATE binomial_links
     SET status = 'revoked'
     WHERE id = $1
       AND (sponsor_user_id = $2 OR patient_user_id = $2)
     RETURNING id, invite_code, sponsor_user_id, patient_user_id, status, created_at, linked_at`,
    [linkId, userId],
  )
  if (!rows.length) throw new Error('link not found')
  return mapLink(rows[0])
}

export async function listActiveSponsorsForPatient(patientUserId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    return memory.links
      .filter((l) => l.stage === stage && l.status === 'active' && l.patientUserId === patientUserId)
      .map(mapLink)
  }
  const { rows } = await p.query(
    `SELECT id, invite_code, sponsor_user_id, patient_user_id, status, created_at, linked_at
     FROM binomial_links
     WHERE status = 'active' AND patient_user_id = $1`,
    [patientUserId],
  )
  return rows.map(mapLink)
}

export async function listActivePatientsForSponsor(sponsorUserId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    return memory.links
      .filter((l) => l.stage === stage && l.status === 'active' && l.sponsorUserId === sponsorUserId)
      .map(mapLink)
  }
  const { rows } = await p.query(
    `SELECT id, invite_code, sponsor_user_id, patient_user_id, status, created_at, linked_at
     FROM binomial_links
     WHERE status = 'active' AND sponsor_user_id = $1`,
    [sponsorUserId],
  )
  return rows.map(mapLink)
}

export async function addEscalation(
  { patientUserId, sponsorUserId, kind = 'missed_dose', message, reminderLabel = null },
  stage = 'production',
) {
  const p = await ensureSchema()
  if (!p) {
    const row = {
      id: nextMemoryId(),
      patientUserId,
      sponsorUserId,
      kind,
      message,
      reminderLabel,
      createdAt: new Date().toISOString(),
      acknowledged: false,
      stage,
    }
    memory.escalations.unshift(row)
    memory.escalations = memory.escalations.slice(0, 200)
    return mapEscalation(row)
  }
  const { rows } = await p.query(
    `INSERT INTO escalation_events (patient_user_id, sponsor_user_id, kind, message, reminder_label)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, patient_user_id, sponsor_user_id, kind, message, reminder_label, created_at, acknowledged`,
    [patientUserId, sponsorUserId, kind, message, reminderLabel],
  )
  return mapEscalation(rows[0])
}

export async function listEscalationsForSponsor(sponsorUserId, stage = 'production', limit = 50) {
  const p = await ensureSchema()
  if (!p) {
    return memory.escalations
      .filter((e) => e.stage === stage && e.sponsorUserId === sponsorUserId)
      .slice(0, limit)
      .map(mapEscalation)
  }
  const { rows } = await p.query(
    `SELECT id, patient_user_id, sponsor_user_id, kind, message, reminder_label, created_at, acknowledged
     FROM escalation_events
     WHERE sponsor_user_id = $1
     ORDER BY created_at DESC, id DESC
     LIMIT $2`,
    [sponsorUserId, limit],
  )
  return rows.map(mapEscalation)
}

/**
 * When a patient has open (not done) reminders, notify linked sponsors.
 * Creates at most one "open_misses" escalation per evaluation burst for the current open set.
 */
export async function evaluateAdherenceEscalations(patientUserId, reminders, stage = 'production') {
  const open = (reminders || []).filter((r) => !r.done)
  if (!open.length) return []

  const links = await listActiveSponsorsForPatient(patientUserId, stage)
  if (!links.length) return []

  const labels = open.map((r) => r.label).join(', ')
  const kind = open.length >= 2 ? 'streak_miss' : 'missed_dose'
  const message =
    open.length >= 2
      ? `Escalation: ${open.length} open adherence items (${labels}). Check in before this becomes urgent.`
      : `Missed / open dose: ${labels}. Patient has not confirmed yet.`

  const created = []
  for (const link of links) {
    const event = await addEscalation(
      {
        patientUserId,
        sponsorUserId: link.sponsorUserId,
        kind,
        message,
        reminderLabel: open[0]?.label || null,
      },
      stage,
    )
    created.push(event)

    // Also mirror into sponsor alerts list for the existing Alerts UI.
    const sponsorState = await getState(link.sponsorUserId, stage)
    const nextAlerts = [
      { id: Date.now() + created.length, text: message, time: 'just now' },
      ...(sponsorState.alerts || []),
    ].slice(0, MAX_ALERTS)
    await saveState(link.sponsorUserId, { alerts: nextAlerts }, stage)
  }
  return created
}

export async function getBinomialOverview(sponsorUserId, stage = 'production') {
  const links = await listLinksForUser(sponsorUserId, stage)
  const asSponsor = links.filter((l) => l.sponsorUserId === sponsorUserId)
  const active = asSponsor.filter((l) => l.status === 'active' && l.patientUserId)
  const pending = asSponsor.filter((l) => l.status === 'pending')
  const escalations = await listEscalationsForSponsor(sponsorUserId, stage, 20)

  const patients = []
  for (const link of active) {
    const state = await getState(link.patientUserId, stage)
    const reminders = state.reminders || []
    const total = reminders.length
    const done = reminders.filter((r) => r.done).length
    patients.push({
      linkId: link.id,
      patientUserId: link.patientUserId,
      selfLink: link.patientUserId === sponsorUserId,
      reminders,
      alerts: (state.alerts || []).slice(0, 5),
      total,
      done,
      missed: Math.max(0, total - done),
      adherence: total ? Math.round((done / total) * 100) : 0,
    })
  }

  return {
    links: asSponsor,
    pending,
    patients,
    escalations,
    sampleData: !usingDatabase(),
  }
}

export async function creditTokens(userId, amount, reason = 'sponsor_funding', stage = 'production') {
  const value = Number(amount)
  if (!Number.isFinite(value) || value <= 0) throw new Error('amount must be positive')
  return withTransaction(async (client) => {
    if (!client) {
      const row = {
        id: nextMemoryId(),
        userId,
        direction: 'credit',
        amount: value,
        reason,
        createdAt: new Date().toISOString(),
        stage,
      }
      memory.tokenLedger.unshift(row)
      const state = await getState(userId, stage)
      await saveState(userId, { balance: Number(state.balance || 0) + value }, stage)
      return row
    }
    const { rows } = await client.query(
      `INSERT INTO token_ledger (user_id, direction, amount, reason)
       VALUES ($1, 'credit', $2, $3)
       RETURNING id, user_id, direction, amount, reason, created_at`,
      [userId, value, reason],
    )
    const state = await getState(userId, stage, client)
    await saveState(userId, { balance: Number(state.balance || 0) + value }, stage, client)
    return rows[0]
  })
}

export async function listTokenLedger(userId, stage = 'production', limit = 20) {
  const p = await ensureSchema()
  if (!p) {
    return memory.tokenLedger
      .filter((r) => r.stage === stage && r.userId === userId)
      .slice(0, limit)
  }
  const { rows } = await p.query(
    `SELECT id, user_id, direction, amount, reason, created_at
     FROM token_ledger WHERE user_id = $1
     ORDER BY created_at DESC, id DESC LIMIT $2`,
    [userId, limit],
  )
  return rows
}

export async function createPharmacyOrder(userId, { medication, note = '' }, stage = 'production') {
  const med = String(medication || '').trim().slice(0, 120)
  const catalog = PHARMACY_CATALOG[med]
  if (!catalog) throw new Error('medication not in pharmacy catalog')
  const cost = Number(catalog.tokensCost)
  const country = catalog.country
  if (!Number.isFinite(cost) || cost <= 0) throw new Error('invalid catalog price')

  const existing = await listPharmacyOrders(userId, stage, MAX_PHARMACY_ORDERS + 1)
  if (existing.length >= MAX_PHARMACY_ORDERS) {
    throw new LimitExceededError(`too many pharmacy orders (max ${MAX_PHARMACY_ORDERS})`)
  }

  const state = await getState(userId, stage)
  const balance = Number(state.balance || 0)
  if (balance < cost) throw new Error('insufficient HealthTokens')

  const status = 'funded'

  return withTransaction(async (client) => {
    if (!client) {
      await saveState(userId, { balance: balance - cost }, stage)
      memory.tokenLedger.unshift({
        id: nextMemoryId(),
        userId,
        direction: 'debit',
        amount: cost,
        reason: `pharmacy:${med}`,
        createdAt: new Date().toISOString(),
        stage,
      })
      const row = {
        id: nextMemoryId(),
        userId,
        medication: med,
        country,
        tokensCost: cost,
        status,
        note: String(note || '').slice(0, 240),
        createdAt: new Date().toISOString(),
        stage,
      }
      memory.pharmacyOrders.unshift(row)
      return row
    }

    const live = await getState(userId, stage, client)
    const liveBalance = Number(live.balance || 0)
    if (liveBalance < cost) throw new Error('insufficient HealthTokens')

    await client.query(
      `INSERT INTO token_ledger (user_id, direction, amount, reason)
       VALUES ($1, 'debit', $2, $3)`,
      [userId, cost, `pharmacy:${med}`],
    )
    await saveState(userId, { balance: liveBalance - cost }, stage, client)
    const { rows } = await client.query(
      `INSERT INTO pharmacy_orders (user_id, medication, country, tokens_cost, status, note)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, medication, country, tokens_cost, status, note, created_at`,
      [userId, med, country, cost, status, String(note || '').slice(0, 240)],
    )
    return rows[0]
  })
}

export async function listPharmacyOrders(userId, stage = 'production', limit = 20) {
  const p = await ensureSchema()
  if (!p) {
    return memory.pharmacyOrders
      .filter((r) => r.stage === stage && r.userId === userId)
      .slice(0, limit)
  }
  const { rows } = await p.query(
    `SELECT id, user_id, medication, country, tokens_cost, status, note, created_at
     FROM pharmacy_orders WHERE user_id = $1
     ORDER BY created_at DESC, id DESC LIMIT $2`,
    [userId, limit],
  )
  return rows
}

const PHARMACY_FLOW = ['requested', 'funded', 'shipped', 'delivered']

export async function advancePharmacyOrder(userId, orderId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    const row = memory.pharmacyOrders.find(
      (o) => o.stage === stage && o.userId === userId && o.id === Number(orderId),
    )
    if (!row) throw new Error('order not found')
    const idx = PHARMACY_FLOW.indexOf(row.status)
    if (idx < 0 || idx >= PHARMACY_FLOW.length - 1) throw new Error('order cannot advance')
    row.status = PHARMACY_FLOW[idx + 1]
    if (row.status === 'delivered') {
      const state = await getState(userId, stage)
      const text = `Pharmacy delivered: ${row.medication} (${row.country}) — logged to adherence`
      await saveState(
        userId,
        {
          alerts: [{ id: Date.now(), text, time: 'just now' }, ...(state.alerts || [])].slice(
            0,
            MAX_ALERTS,
          ),
        },
        stage,
      )
      const sponsors = await listActiveSponsorsForPatient(userId, stage)
      for (const link of sponsors) {
        await addEscalation(
          {
            patientUserId: userId,
            sponsorUserId: link.sponsorUserId,
            kind: 'pharmacy_delivery',
            message: text,
            reminderLabel: row.medication,
          },
          stage,
        )
      }
    }
    return row
  }

  const cur = await p.query(
    `SELECT id, user_id, medication, country, tokens_cost, status, note, created_at
     FROM pharmacy_orders WHERE id = $1 AND user_id = $2`,
    [orderId, userId],
  )
  if (!cur.rows.length) throw new Error('order not found')
  const row = cur.rows[0]
  const idx = PHARMACY_FLOW.indexOf(row.status)
  if (idx < 0 || idx >= PHARMACY_FLOW.length - 1) throw new Error('order cannot advance')
  const next = PHARMACY_FLOW[idx + 1]
  const { rows } = await p.query(
    `UPDATE pharmacy_orders SET status = $1
     WHERE id = $2 AND user_id = $3
     RETURNING id, user_id, medication, country, tokens_cost, status, note, created_at`,
    [next, orderId, userId],
  )
  const updated = rows[0]
  if (updated.status === 'delivered') {
    const state = await getState(userId, stage)
    const text = `Pharmacy delivered: ${updated.medication} (${updated.country}) — logged to adherence`
    await saveState(
      userId,
      {
        alerts: [{ id: Date.now(), text, time: 'just now' }, ...(state.alerts || [])].slice(
          0,
          MAX_ALERTS,
        ),
      },
      stage,
    )
    const sponsors = await listActiveSponsorsForPatient(userId, stage)
    for (const link of sponsors) {
      await addEscalation(
        {
          patientUserId: userId,
          sponsorUserId: link.sponsorUserId,
          kind: 'pharmacy_delivery',
          message: text,
          reminderLabel: updated.medication,
        },
        stage,
      )
    }
  }
  return updated
}

function defaultCompliance() {
  return {
    kycStatus: 'not_started',
    amlStatus: 'not_started',
    fincenReady: false,
    hipaaAck: false,
    encryptionAck: false,
    fullName: '',
    country: '',
    idType: '',
  }
}

function mapCompliance(row) {
  return {
    kycStatus: row.kyc_status ?? row.kycStatus,
    amlStatus: row.aml_status ?? row.amlStatus,
    fincenReady: Boolean(row.fincen_ready ?? row.fincenReady),
    hipaaAck: Boolean(row.hipaa_ack ?? row.hipaaAck),
    encryptionAck: Boolean(row.encryption_ack ?? row.encryptionAck),
    fullName: row.full_name ?? row.fullName ?? '',
    country: row.country ?? '',
    idType: row.id_type ?? row.idType ?? '',
    updatedAt: row.updated_at || row.updatedAt || null,
  }
}

export async function writeAudit(userId, action, detail = '', stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    memory.audit.unshift({
      id: nextMemoryId(),
      userId,
      action,
      detail: String(detail).slice(0, 500),
      createdAt: new Date().toISOString(),
      stage,
    })
    memory.audit = memory.audit.slice(0, 500)
    return
  }
  await p.query(
    `INSERT INTO audit_events (user_id, action, detail) VALUES ($1, $2, $3)`,
    [userId, String(action).slice(0, 120), String(detail).slice(0, 500)],
  )
}

export async function listAudit(userId, stage = 'production', limit = 30) {
  const p = await ensureSchema()
  if (!p) {
    return memory.audit.filter((a) => a.stage === stage && a.userId === userId).slice(0, limit)
  }
  const { rows } = await p.query(
    `SELECT id, user_id, action, detail, created_at FROM audit_events
     WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [userId, limit],
  )
  return rows.map((r) => ({
    id: Number(r.id),
    userId: r.user_id,
    action: r.action,
    detail: r.detail,
    createdAt: r.created_at,
  }))
}

export async function getCompliance(userId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    return memory.compliance.get(memoryKey(userId, stage)) || defaultCompliance()
  }
  const { rows } = await p.query(`SELECT * FROM compliance_profiles WHERE user_id = $1`, [userId])
  if (!rows.length) return defaultCompliance()
  return mapCompliance(rows[0])
}

export async function saveCompliance(userId, patch, stage = 'production') {
  const current = await getCompliance(userId, stage)
  const next = {
    ...current,
    ...patch,
    fullName: String(patch.fullName ?? current.fullName).slice(0, 120),
    country: String(patch.country ?? current.country).slice(0, 64),
    idType: String(patch.idType ?? current.idType).slice(0, 64),
  }
  const p = await ensureSchema()
  if (!p) {
    memory.compliance.set(memoryKey(userId, stage), next)
    await writeAudit(userId, 'compliance.update', Object.keys(patch || {}).join(','), stage)
    return next
  }
  await p.query(
    `INSERT INTO compliance_profiles
      (user_id, kyc_status, aml_status, fincen_ready, hipaa_ack, encryption_ack, full_name, country, id_type, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       kyc_status = EXCLUDED.kyc_status,
       aml_status = EXCLUDED.aml_status,
       fincen_ready = EXCLUDED.fincen_ready,
       hipaa_ack = EXCLUDED.hipaa_ack,
       encryption_ack = EXCLUDED.encryption_ack,
       full_name = EXCLUDED.full_name,
       country = EXCLUDED.country,
       id_type = EXCLUDED.id_type,
       updated_at = NOW()`,
    [
      userId,
      next.kycStatus,
      next.amlStatus,
      next.fincenReady,
      next.hipaaAck,
      next.encryptionAck,
      next.fullName,
      next.country,
      next.idType,
    ],
  )
  await writeAudit(userId, 'compliance.update', Object.keys(patch || {}).join(','), stage)
  return next
}

export async function getMembership(userId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    return (
      memory.memberships.get(memoryKey(userId, stage)) || {
        tier: 'essential',
        esimEnabled: false,
        maxBeneficiaries: 1,
      }
    )
  }
  const { rows } = await p.query(`SELECT * FROM memberships WHERE user_id = $1`, [userId])
  if (!rows.length) {
    return { tier: 'essential', esimEnabled: false, maxBeneficiaries: 1 }
  }
  return {
    tier: rows[0].tier,
    esimEnabled: Boolean(rows[0].esim_enabled),
    maxBeneficiaries: Number(rows[0].max_beneficiaries),
  }
}

export async function setMembership(userId, tier, stage = 'production') {
  const cfg = MEMBERSHIP_TIERS[tier]
  if (!cfg) throw new Error('invalid tier')
  const row = {
    tier,
    esimEnabled: cfg.esim,
    maxBeneficiaries: cfg.maxBeneficiaries,
  }
  const p = await ensureSchema()
  if (!p) {
    memory.memberships.set(memoryKey(userId, stage), row)
    await writeAudit(userId, 'membership.set', tier, stage)
    return { ...row, features: cfg }
  }
  await p.query(
    `INSERT INTO memberships (user_id, tier, esim_enabled, max_beneficiaries, updated_at)
     VALUES ($1,$2,$3,$4,NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       tier = EXCLUDED.tier,
       esim_enabled = EXCLUDED.esim_enabled,
       max_beneficiaries = EXCLUDED.max_beneficiaries,
       updated_at = NOW()`,
    [userId, tier, cfg.esim, cfg.maxBeneficiaries],
  )
  await writeAudit(userId, 'membership.set', tier, stage)
  return { ...row, features: cfg }
}

export async function createTelehealth(userId, { specialty, country, slotLabel }, stage = 'production') {
  const m = await getMembership(userId, stage)
  if (!MEMBERSHIP_TIERS[m.tier]?.telehealth) {
    throw new Error('Telehealth requires Total Core or Family Core')
  }
  const p = await ensureSchema()
  const payload = {
    specialty: String(specialty || 'General Physician').slice(0, 80),
    country: String(country || 'Guatemala').slice(0, 64),
    slotLabel: String(slotLabel || 'Next available').slice(0, 80),
    status: 'requested',
  }
  if (!p) {
    const row = { id: nextMemoryId(), userId, ...payload, createdAt: new Date().toISOString(), stage }
    memory.telehealth.unshift(row)
    await writeAudit(userId, 'telehealth.request', payload.specialty, stage)
    return row
  }
  const { rows } = await p.query(
    `INSERT INTO telehealth_sessions (user_id, specialty, country, status, slot_label)
     VALUES ($1,$2,$3,'requested',$4)
     RETURNING id, user_id, specialty, country, status, slot_label, created_at`,
    [userId, payload.specialty, payload.country, payload.slotLabel],
  )
  await writeAudit(userId, 'telehealth.request', payload.specialty, stage)
  return rows[0]
}

export async function listTelehealth(userId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) return memory.telehealth.filter((t) => t.stage === stage && t.userId === userId)
  const { rows } = await p.query(
    `SELECT id, user_id, specialty, country, status, slot_label, created_at
     FROM telehealth_sessions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20`,
    [userId],
  )
  return rows
}

export async function addPsychologyNote(userId, { mood, note }, stage = 'production') {
  const m = await getMembership(userId, stage)
  if (!MEMBERSHIP_TIERS[m.tier]?.psychology) {
    throw new Error('Psychology module requires Total Core or Family Core')
  }
  const p = await ensureSchema()
  if (!p) {
    const row = {
      id: nextMemoryId(),
      userId,
      mood: String(mood || '').slice(0, 40),
      note: String(note || '').slice(0, 400),
      createdAt: new Date().toISOString(),
      stage,
    }
    memory.psychology.unshift(row)
    await writeAudit(userId, 'psychology.note', row.mood, stage)
    return row
  }
  const { rows } = await p.query(
    `INSERT INTO psychology_notes (user_id, mood, note)
     VALUES ($1,$2,$3)
     RETURNING id, user_id, mood, note, created_at`,
    [userId, String(mood || '').slice(0, 40), String(note || '').slice(0, 400)],
  )
  await writeAudit(userId, 'psychology.note', rows[0].mood, stage)
  return rows[0]
}

export async function listPsychology(userId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) return memory.psychology.filter((t) => t.stage === stage && t.userId === userId)
  const { rows } = await p.query(
    `SELECT id, user_id, mood, note, created_at FROM psychology_notes
     WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20`,
    [userId],
  )
  return rows
}

export async function createConciergeTicket(
  sponsorUserId,
  { subject, patientUserId = null },
  stage = 'production',
) {
  const m = await getMembership(sponsorUserId, stage)
  if (!MEMBERSHIP_TIERS[m.tier]?.concierge) {
    throw new Error('Care Concierge requires Family Core')
  }
  const p = await ensureSchema()
  if (!p) {
    const row = {
      id: nextMemoryId(),
      sponsorUserId,
      patientUserId,
      subject: String(subject || '').slice(0, 160),
      status: 'open',
      createdAt: new Date().toISOString(),
      stage,
    }
    memory.concierge.unshift(row)
    await writeAudit(sponsorUserId, 'concierge.open', row.subject, stage)
    return row
  }
  const { rows } = await p.query(
    `INSERT INTO concierge_tickets (sponsor_user_id, patient_user_id, subject, status)
     VALUES ($1,$2,$3,'open')
     RETURNING id, sponsor_user_id, patient_user_id, subject, status, created_at`,
    [sponsorUserId, patientUserId, String(subject || '').slice(0, 160)],
  )
  await writeAudit(sponsorUserId, 'concierge.open', rows[0].subject, stage)
  return rows[0]
}

export async function listConcierge(sponsorUserId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    return memory.concierge.filter((t) => t.stage === stage && t.sponsorUserId === sponsorUserId)
  }
  const { rows } = await p.query(
    `SELECT id, sponsor_user_id, patient_user_id, subject, status, created_at
     FROM concierge_tickets WHERE sponsor_user_id = $1
     ORDER BY created_at DESC LIMIT 20`,
    [sponsorUserId],
  )
  return rows
}

export async function createLabOrder(userId, { panel, country }, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    const row = {
      id: nextMemoryId(),
      userId,
      panel: String(panel || '').slice(0, 120),
      country: String(country || 'Guatemala').slice(0, 64),
      status: 'requested',
      resultSummary: '',
      createdAt: new Date().toISOString(),
      stage,
    }
    memory.labs.unshift(row)
    await writeAudit(userId, 'lab.request', row.panel, stage)
    return row
  }
  const { rows } = await p.query(
    `INSERT INTO lab_orders (user_id, panel, country, status)
     VALUES ($1,$2,$3,'requested')
     RETURNING id, user_id, panel, country, status, result_summary, created_at`,
    [userId, String(panel || '').slice(0, 120), String(country || 'Guatemala').slice(0, 64)],
  )
  await writeAudit(userId, 'lab.request', rows[0].panel, stage)
  return rows[0]
}

const LAB_FLOW = ['requested', 'collected', 'resulted']

export async function advanceLabOrder(userId, orderId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) {
    const row = memory.labs.find((l) => l.stage === stage && l.userId === userId && l.id === Number(orderId))
    if (!row) throw new Error('lab order not found')
    const idx = LAB_FLOW.indexOf(row.status)
    if (idx < 0 || idx >= LAB_FLOW.length - 1) throw new Error('cannot advance')
    row.status = LAB_FLOW[idx + 1]
    if (row.status === 'resulted') {
      row.resultSummary = `${row.panel}: within expected range (pilot stub result)`
      const state = await getState(userId, stage)
      await saveState(
        userId,
        {
          alerts: [
            { id: Date.now(), text: `Lab result ready: ${row.panel}`, time: 'just now' },
            ...(state.alerts || []),
          ].slice(0, MAX_ALERTS),
        },
        stage,
      )
    }
    await writeAudit(userId, 'lab.advance', `${orderId}:${row.status}`, stage)
    return row
  }
  const cur = await p.query(`SELECT * FROM lab_orders WHERE id = $1 AND user_id = $2`, [orderId, userId])
  if (!cur.rows.length) throw new Error('lab order not found')
  const row = cur.rows[0]
  const idx = LAB_FLOW.indexOf(row.status)
  if (idx < 0 || idx >= LAB_FLOW.length - 1) throw new Error('cannot advance')
  const next = LAB_FLOW[idx + 1]
  const summary =
    next === 'resulted' ? `${row.panel}: within expected range (pilot stub result)` : row.result_summary
  const { rows } = await p.query(
    `UPDATE lab_orders SET status = $1, result_summary = $2
     WHERE id = $3 AND user_id = $4
     RETURNING id, user_id, panel, country, status, result_summary, created_at`,
    [next, summary, orderId, userId],
  )
  if (next === 'resulted') {
    const state = await getState(userId, stage)
    await saveState(
      userId,
      {
        alerts: [
          { id: Date.now(), text: `Lab result ready: ${row.panel}`, time: 'just now' },
          ...(state.alerts || []),
        ].slice(0, MAX_ALERTS),
      },
      stage,
    )
  }
  await writeAudit(userId, 'lab.advance', `${orderId}:${next}`, stage)
  return rows[0]
}

export async function listLabs(userId, stage = 'production') {
  const p = await ensureSchema()
  if (!p) return memory.labs.filter((l) => l.stage === stage && l.userId === userId)
  const { rows } = await p.query(
    `SELECT id, user_id, panel, country, status, result_summary, created_at
     FROM lab_orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20`,
    [userId],
  )
  return rows
}

export async function getComplianceBundle(userId, stage = 'production') {
  const [compliance, audit, membership] = await Promise.all([
    getCompliance(userId, stage),
    listAudit(userId, stage, 20),
    getMembership(userId, stage),
  ])
  return {
    compliance,
    audit,
    membership: { ...membership, features: MEMBERSHIP_TIERS[membership.tier] },
    posture: {
      hipaa: Boolean(compliance.hipaaAck),
      encryptionAtRestDeclared: Boolean(compliance.encryptionAck),
      kyc: compliance.kycStatus,
      aml: compliance.amlStatus,
      fincenScaffold: Boolean(compliance.fincenReady),
      note: 'Operational scaffolding only — not a formal HIPAA/SOC2/FinCEN certification.',
    },
  }
}

// Client-driven flow never reaches a token-minting settle — payment provider required.
const REMIT_FLOW = ['awaiting_payment', 'compliance_hold', 'queued_for_provider']
const REMIT_CORRIDORS = new Set(['US→GT', 'US→SV', 'CA→GT', 'CA→SV'])

function mapRemittance(row) {
  return {
    id: Number(row.id),
    userId: row.user_id ?? row.userId,
    usdAmount: Number(row.usd_amount ?? row.usdAmount),
    tokenAmount: Number(row.token_amount ?? row.tokenAmount),
    corridor: row.corridor,
    status: row.status,
    kycRequired: Boolean(row.kyc_required ?? row.kycRequired),
    kycCleared: Boolean(row.kyc_cleared ?? row.kycCleared),
    note: row.note || '',
    createdAt: row.created_at || row.createdAt || null,
    updatedAt: row.updated_at || row.updatedAt || null,
  }
}

export async function createRemittance(
  userId,
  { usdAmount, corridor = 'US→GT', note = '' },
  stage = 'production',
) {
  const usd = Number(usdAmount)
  if (!Number.isFinite(usd) || usd <= 0 || usd > MAX_REMITTANCE_USD) {
    throw new Error(`usdAmount must be between 1 and ${MAX_REMITTANCE_USD}`)
  }
  const path = String(corridor || 'US→GT')
  if (!REMIT_CORRIDORS.has(path)) throw new Error('invalid corridor')

  const compliance = await getCompliance(userId, stage)
  const kycRequired = usd >= REMITTANCE_KYC_THRESHOLD_USD
  const kycCleared =
    compliance.kycStatus === 'verified' &&
    compliance.amlStatus === 'cleared' &&
    Boolean(compliance.fincenReady)

  if (kycRequired && compliance.kycStatus === 'not_started') {
    throw new Error(
      `KYC/AML required for transfers ≥ $${REMITTANCE_KYC_THRESHOLD_USD}. Submit KYC under Plans → Compliance first.`,
    )
  }

  const existing = await listRemittances(userId, stage, MAX_REMITTANCES + 1)
  if (existing.length >= MAX_REMITTANCES) {
    throw new LimitExceededError(`too many remittances (max ${MAX_REMITTANCES})`)
  }

  const payload = {
    usdAmount: Math.round(usd * 100) / 100,
    tokenAmount: Math.round(usd * 100) / 100,
    corridor: path,
    // Always start awaiting real payment — never mint tokens from this path.
    status: 'awaiting_payment',
    kycRequired,
    kycCleared: Boolean(kycCleared),
    note: String(note || '').slice(0, 240),
  }

  const p = await ensureSchema()
  if (!p) {
    const row = {
      id: nextMemoryId(),
      userId,
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      stage,
    }
    memory.remittances.unshift(row)
    await writeAudit(userId, 'remittance.create', `${payload.corridor}:${payload.usdAmount}`, stage)
    return mapRemittance(row)
  }

  const { rows } = await p.query(
    `INSERT INTO remittance_transfers
      (user_id, usd_amount, token_amount, corridor, status, kyc_required, kyc_cleared, note)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING *`,
    [
      userId,
      payload.usdAmount,
      payload.tokenAmount,
      payload.corridor,
      payload.status,
      payload.kycRequired,
      payload.kycCleared,
      payload.note,
    ],
  )
  await writeAudit(userId, 'remittance.create', `${payload.corridor}:${payload.usdAmount}`, stage)
  return mapRemittance(rows[0])
}

export async function advanceRemittance(userId, transferId, stage = 'production') {
  const p = await ensureSchema()
  let row
  if (!p) {
    row = memory.remittances.find(
      (r) => r.stage === stage && r.userId === userId && r.id === Number(transferId),
    )
    if (!row) throw new Error('remittance not found')
    const mapped = mapRemittance(row)
    // Map legacy statuses into the non-minting client flow.
    let status = mapped.status
    if (status === 'initiated' || status === 'compliance_check' || status === 'funded') {
      status = 'awaiting_payment'
      row.status = status
    }
    if (status === 'settled') throw new Error('transfer already settled by payment provider')
    const idx = REMIT_FLOW.indexOf(status)
    if (idx < 0 || idx >= REMIT_FLOW.length - 1) {
      throw new Error('remittance cannot advance further without a payment provider')
    }
    if (mapped.kycRequired && !mapped.kycCleared && status === 'awaiting_payment') {
      const compliance = await getCompliance(userId, stage)
      const cleared =
        compliance.kycStatus === 'verified' &&
        compliance.amlStatus === 'cleared' &&
        Boolean(compliance.fincenReady)
      if (!cleared) {
        throw new Error('Complete KYC/AML before moving this transfer to compliance hold')
      }
      row.kycCleared = true
    }
    // Never credit tokens here — settlement requires a licensed payment webhook.
    row.status = REMIT_FLOW[idx + 1]
    row.updatedAt = new Date().toISOString()
    await writeAudit(userId, 'remittance.advance', `${row.id}:${row.status}`, stage)
    return mapRemittance(row)
  }

  const cur = await p.query(`SELECT * FROM remittance_transfers WHERE id = $1 AND user_id = $2`, [
    transferId,
    userId,
  ])
  if (!cur.rows.length) throw new Error('remittance not found')
  row = cur.rows[0]
  let status = row.status
  if (status === 'initiated' || status === 'compliance_check' || status === 'funded') {
    status = 'awaiting_payment'
  }
  if (status === 'settled') throw new Error('transfer already settled by payment provider')
  const idx = REMIT_FLOW.indexOf(status)
  if (idx < 0 || idx >= REMIT_FLOW.length - 1) {
    throw new Error('remittance cannot advance further without a payment provider')
  }

  let kycCleared = Boolean(row.kyc_cleared)
  if (row.kyc_required && !kycCleared && status === 'awaiting_payment') {
    const compliance = await getCompliance(userId, stage)
    kycCleared =
      compliance.kycStatus === 'verified' &&
      compliance.amlStatus === 'cleared' &&
      Boolean(compliance.fincenReady)
    if (!kycCleared) {
      throw new Error('Complete KYC/AML before moving this transfer to compliance hold')
    }
  }

  const next = REMIT_FLOW[idx + 1]
  const { rows } = await p.query(
    `UPDATE remittance_transfers
     SET status = $1, kyc_cleared = $2, updated_at = NOW()
     WHERE id = $3 AND user_id = $4
     RETURNING *`,
    [next, kycCleared || Boolean(row.kyc_cleared), transferId, userId],
  )
  await writeAudit(userId, 'remittance.advance', `${rows[0].id}:${rows[0].status}`, stage)
  return mapRemittance(rows[0])
}

export async function listRemittances(userId, stage = 'production', limit = 20) {
  const p = await ensureSchema()
  if (!p) {
    return memory.remittances
      .filter((r) => r.stage === stage && r.userId === userId)
      .slice(0, limit)
      .map(mapRemittance)
  }
  const { rows } = await p.query(
    `SELECT * FROM remittance_transfers WHERE user_id = $1
     ORDER BY created_at DESC, id DESC LIMIT $2`,
    [userId, limit],
  )
  return rows.map(mapRemittance)
}

export async function getStoredData(userId, stage = 'production') {
  const [
    state,
    chat,
    captures,
    appointments,
    medications,
    links,
    pharmacyOrders,
    membership,
    compliance,
    telehealth,
    psychology,
    labs,
    concierge,
    remittances,
  ] = await Promise.all([
    getState(userId, stage),
    listChat(userId, 'patient', stage).then(async (messages) => {
      if (messages.length) return messages
      // Keep older "rosa" session history visible after the rename.
      return listChat(userId, 'rosa', stage)
    }),
    listCaptures(userId, stage),
    listAppointments(userId, stage),
    listMedications(userId, stage),
    listLinksForUser(userId, stage),
    listPharmacyOrders(userId, stage),
    getMembership(userId, stage),
    getCompliance(userId, stage),
    listTelehealth(userId, stage),
    listPsychology(userId, stage),
    listLabs(userId, stage),
    listConcierge(userId, stage),
    listRemittances(userId, stage),
  ])

  return {
    sampleData: Boolean(state.sampleData) || !usingDatabase(),
    usingDatabase: usingDatabase(),
    state: {
      reminders: state.reminders,
      alerts: state.alerts,
      balance: state.balance,
    },
    chat,
    captures,
    appointments,
    medications,
    links,
    pharmacyOrders,
    membership,
    compliance,
    telehealth,
    psychology,
    labs,
    concierge,
    remittances,
    counts: {
      reminders: state.reminders?.length ?? 0,
      alerts: state.alerts?.length ?? 0,
      chat: chat.length,
      captures: captures.length,
      appointments: appointments.length,
      medications: medications.length,
      links: links.length,
      pharmacyOrders: pharmacyOrders.length,
      telehealth: telehealth.length,
      psychology: psychology.length,
      labs: labs.length,
      concierge: concierge.length,
      remittances: remittances.length,
    },
  }
}
