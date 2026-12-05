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
  nextId: 1,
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
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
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

export async function getStoredData(userId, stage = 'production') {
  const [state, chat, captures, appointments, medications] = await Promise.all([
    getState(userId, stage),
    listChat(userId, 'patient', stage).then(async (messages) => {
      if (messages.length) return messages
      // Keep older "rosa" session history visible after the rename.
      return listChat(userId, 'rosa', stage)
    }),
    listCaptures(userId, stage),
    listAppointments(userId, stage),
    listMedications(userId, stage),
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
    counts: {
      reminders: state.reminders?.length ?? 0,
      alerts: state.alerts?.length ?? 0,
      chat: chat.length,
      captures: captures.length,
      appointments: appointments.length,
      medications: medications.length,
    },
  }
}
