import { createConciergeTicket, listConcierge } from '../lib/db.js'
import {
  badRequest,
  enforceWriteRateLimit,
  json,
  readJson,
  requireViewer,
} from '../lib/http.js'

export async function GET(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const tickets = await listConcierge(viewer.userId, viewer.stage)
  return json({ tickets })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const limited = enforceWriteRateLimit(viewer.userId, 'concierge')
  if (limited) return limited
  const body = await readJson(request)
  if (body instanceof Response) return body
  if (!body?.subject) return badRequest('subject required')
  try {
    const ticket = await createConciergeTicket(
      viewer.userId,
      { subject: body.subject, patientUserId: body.patientUserId || null },
      viewer.stage,
    )
    return json({ ticket })
  } catch (err) {
    return badRequest(err?.message || 'failed')
  }
}
