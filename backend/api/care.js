import {
  addPsychologyNote,
  advanceLabOrder,
  createConciergeTicket,
  createLabOrder,
  createTelehealth,
  listConcierge,
  listLabs,
  listPsychology,
  listTelehealth,
} from '../lib/db.js'
import {
  badRequest,
  enforceWriteRateLimit,
  json,
  readJson,
  requireJsonContentType,
  requireViewer,
} from '../lib/http.js'

function kindFrom(request) {
  const path = new URL(request.url).pathname.replace(/\/+$/, '')
  if (path.endsWith('/telehealth')) return 'telehealth'
  if (path.endsWith('/psychology')) return 'psychology'
  if (path.endsWith('/concierge')) return 'concierge'
  if (path.endsWith('/labs')) return 'labs'
  const q = new URL(request.url).searchParams.get('kind')
  if (['telehealth', 'psychology', 'concierge', 'labs'].includes(q)) return q
  return 'telehealth'
}

export async function GET(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const kind = kindFrom(request)

  if (kind === 'psychology') {
    return json({ notes: await listPsychology(viewer.userId, viewer.stage) })
  }
  if (kind === 'concierge') {
    return json({ tickets: await listConcierge(viewer.userId, viewer.stage) })
  }
  if (kind === 'labs') {
    return json({ orders: await listLabs(viewer.userId, viewer.stage) })
  }
  return json({ sessions: await listTelehealth(viewer.userId, viewer.stage) })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer

  const typeOk = requireJsonContentType(request)
  if (typeOk) return typeOk
  const kind = kindFrom(request)
  const limited = enforceWriteRateLimit(viewer.userId, kind)
  if (limited) return limited
  const body = await readJson(request)
  if (body instanceof Response) return body

  try {
    if (kind === 'telehealth') {
      const session = await createTelehealth(
        viewer.userId,
        { specialty: body?.specialty, country: body?.country, slotLabel: body?.slotLabel },
        viewer.stage,
      )
      return json({ session })
    }
    if (kind === 'psychology') {
      const note = await addPsychologyNote(
        viewer.userId,
        { mood: body?.mood, note: body?.note },
        viewer.stage,
      )
      return json({ note })
    }
    if (kind === 'concierge') {
      if (!body?.subject) return badRequest('subject required')
      const ticket = await createConciergeTicket(
        viewer.userId,
        { subject: body.subject, patientUserId: body.patientUserId || null },
        viewer.stage,
      )
      return json({ ticket })
    }
    if (kind === 'labs') {
      if (body?.action === 'advance') {
        const order = await advanceLabOrder(viewer.userId, Number(body.orderId), viewer.stage)
        return json({ order })
      }
      if (!body?.panel) return badRequest('panel required')
      const order = await createLabOrder(
        viewer.userId,
        { panel: body.panel, country: body.country || 'Guatemala' },
        viewer.stage,
      )
      return json({ order })
    }
    return badRequest('unknown care kind')
  } catch (err) {
    return badRequest(err?.message || 'failed')
  }
}
