import { createTelehealth, listTelehealth } from '../lib/db.js'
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
  const sessions = await listTelehealth(viewer.userId, viewer.stage)
  return json({ sessions })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const limited = enforceWriteRateLimit(viewer.userId, 'telehealth')
  if (limited) return limited
  const body = await readJson(request)
  if (body instanceof Response) return body
  try {
    const session = await createTelehealth(
      viewer.userId,
      {
        specialty: body?.specialty,
        country: body?.country,
        slotLabel: body?.slotLabel,
      },
      viewer.stage,
    )
    return json({ session })
  } catch (err) {
    return badRequest(err?.message || 'failed')
  }
}
