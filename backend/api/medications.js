import { addMedication, listMedications } from '../lib/db.js'
import { MAX_MED_NAME, MAX_MED_SCHEDULE, MAX_MEDICATIONS } from '../lib/defaults.js'
import { badRequest, json, readJson, requireJsonContentType, requireViewer } from '../lib/http.js'

export async function GET(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const medications = await listMedications(viewer.userId, viewer.stage)
  return json({ medications })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer

  const typeOk = requireJsonContentType(request)
  if (typeOk) return typeOk

  const body = await readJson(request)
  if (body instanceof Response) return body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequest('Expected JSON body')
  }
  if (typeof body.name !== 'string' || !body.name.trim()) {
    return badRequest('name is required')
  }
  const name = body.name.trim()
  if (name.length > MAX_MED_NAME) {
    return badRequest(`name too long (max ${MAX_MED_NAME})`)
  }
  const scheduleLabel =
    typeof body.scheduleLabel === 'string'
      ? body.scheduleLabel.trim().slice(0, MAX_MED_SCHEDULE)
      : typeof body.schedule_label === 'string'
        ? body.schedule_label.trim().slice(0, MAX_MED_SCHEDULE)
        : ''

  try {
    const medication = await addMedication(
      viewer.userId,
      { name, scheduleLabel, active: body.active !== false },
      viewer.stage,
    )
    return json({ medication })
  } catch (err) {
    if (String(err.message || '').includes('too many medications')) {
      return badRequest(`too many medications (max ${MAX_MEDICATIONS})`)
    }
    throw err
  }
}
