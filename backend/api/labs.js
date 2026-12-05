import { advanceLabOrder, createLabOrder, listLabs } from '../lib/db.js'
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
  const orders = await listLabs(viewer.userId, viewer.stage)
  return json({ orders })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const limited = enforceWriteRateLimit(viewer.userId, 'labs')
  if (limited) return limited
  const body = await readJson(request)
  if (body instanceof Response) return body

  try {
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
  } catch (err) {
    return badRequest(err?.message || 'failed')
  }
}
