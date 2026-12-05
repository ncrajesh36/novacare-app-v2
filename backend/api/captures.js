import { LimitExceededError, addCapture, listCaptures } from '../lib/db.js'
import { MAX_CAPTURE_NOTE } from '../lib/defaults.js'
import {
  badRequest,
  enforceWriteRateLimit,
  json,
  readJson,
  requireJsonContentType,
  requireViewer,
} from '../lib/http.js'

const KINDS = new Set(['bp', 'glucose', 'prescription', 'voice'])

export async function GET(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const captures = await listCaptures(viewer.userId, viewer.stage)
  return json({ captures })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer

  const typeOk = requireJsonContentType(request)
  if (typeOk) return typeOk

  const limited = enforceWriteRateLimit(viewer.userId, 'captures')
  if (limited) return limited

  const body = await readJson(request)
  if (body instanceof Response) return body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequest('Expected JSON body')
  }

  const kind = typeof body.kind === 'string' ? body.kind.trim() : 'bp'
  if (!KINDS.has(kind)) return badRequest('invalid capture kind')

  let note = ''
  if (body.note != null) {
    if (typeof body.note !== 'string') return badRequest('note must be a string')
    note = body.note.trim().slice(0, MAX_CAPTURE_NOTE)
  }

  let systolic = 0
  let diastolic = 0
  let glucose = null

  if (kind === 'bp') {
    systolic = Number(body.systolic)
    diastolic = Number(body.diastolic)
    if (!Number.isInteger(systolic) || !Number.isInteger(diastolic)) {
      return badRequest('systolic and diastolic must be integers')
    }
    if (systolic < 60 || systolic > 250 || diastolic < 30 || diastolic > 150) {
      return badRequest('reading out of expected range')
    }
  } else if (kind === 'glucose') {
    glucose = Number(body.glucose)
    if (!Number.isFinite(glucose) || glucose < 40 || glucose > 600) {
      return badRequest('glucose out of expected range')
    }
  } else if (!note) {
    return badRequest('note is required for this capture kind')
  }

  const source =
    typeof body.source === 'string' && body.source.trim()
      ? body.source.trim().slice(0, 40)
      : `demo-${kind}`

  try {
    const capture = await addCapture(
      viewer.userId,
      { kind, systolic, diastolic, glucose, source, note },
      viewer.stage,
    )
    return json({ capture })
  } catch (err) {
    if (err instanceof LimitExceededError) {
      return badRequest(err.message)
    }
    throw err
  }
}
