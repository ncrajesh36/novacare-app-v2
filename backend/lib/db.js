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
    await p.query('BEGIN')
    try {
      await p.query(sql)
      await p.query(`INSERT INTO schema_migrations (filename) VALUES ($1)`, [filename])
      await p.query('COMMIT')
    } catch (err) {
      await p.query('ROLLBACK')
      throw err
    }
  }

  schemaReady = true
  return p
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

export async function getState(userId, stage = 'production') {
  const p = await ensureSchema()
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

export async function saveState(userId, patch, stage = 'production') {
  const current = await getState(userId, stage)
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

  const p = await ensureSchema()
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
  const p = await ensureSchema()
  if (!p) {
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
  await p.query('BEGIN')
  try {
    const { rows } = await p.query(
      `INSERT INTO token_ledger (user_id, direction, amount, reason)
       VALUES ($1, 'credit', $2, $3)
       RETURNING id, user_id, direction, amount, reason, created_at`,
      [userId, value, reason],
    )
    const state = await getState(userId, stage)
    await saveState(userId, { balance: Number(state.balance || 0) + value }, stage)
    await p.query('COMMIT')
    return rows[0]
  } catch (err) {
    await p.query('ROLLBACK')
    throw err
  }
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

export async function createPharmacyOrder(
  userId,
  { medication, country = 'Guatemala', tokensCost = 25, note = '' },
  stage = 'production',
) {
  const med = String(medication || '').trim().slice(0, 120)
  if (!med) throw new Error('medication required')
  const cost = Number(tokensCost)
  if (!Number.isFinite(cost) || cost < 0) throw new Error('invalid token cost')

  const state = await getState(userId, stage)
  const balance = Number(state.balance || 0)
  if (balance < cost) throw new Error('insufficient HealthTokens')

  const p = await ensureSchema()
  const status = cost > 0 ? 'funded' : 'requested'

  if (!p) {
    await saveState(userId, { balance: balance - cost }, stage)
    if (cost > 0) {
      memory.tokenLedger.unshift({
        id: nextMemoryId(),
        userId,
        direction: 'debit',
        amount: cost,
        reason: `pharmacy:${med}`,
        createdAt: new Date().toISOString(),
        stage,
      })
    }
    const row = {
      id: nextMemoryId(),
      userId,
      medication: med,
      country: String(country).slice(0, 64),
      tokensCost: cost,
      status,
      note: String(note || '').slice(0, 240),
      createdAt: new Date().toISOString(),
      stage,
    }
    memory.pharmacyOrders.unshift(row)
    return row
  }

  await p.query('BEGIN')
  try {
    if (cost > 0) {
      await p.query(
        `INSERT INTO token_ledger (user_id, direction, amount, reason)
         VALUES ($1, 'debit', $2, $3)`,
        [userId, cost, `pharmacy:${med}`],
      )
      await saveState(userId, { balance: balance - cost }, stage)
    }
    const { rows } = await p.query(
      `INSERT INTO pharmacy_orders (user_id, medication, country, tokens_cost, status, note)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, medication, country, tokens_cost, status, note, created_at`,
      [userId, med, String(country).slice(0, 64), cost, status, String(note || '').slice(0, 240)],
    )
    await p.query('COMMIT')
    return rows[0]
  } catch (err) {
    await p.query('ROLLBACK')
    throw err
  }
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

export async function getStoredData(userId, stage = 'production') {
  const [state, chat, captures, appointments, medications, links, pharmacyOrders] = await Promise.all([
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
    counts: {
      reminders: state.reminders?.length ?? 0,
      alerts: state.alerts?.length ?? 0,
      chat: chat.length,
      captures: captures.length,
      appointments: appointments.length,
      medications: medications.length,
      links: links.length,
      pharmacyOrders: pharmacyOrders.length,
    },
  }
}
