import { createPharmacyOrder, listPharmacyOrders } from '../lib/db.js'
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
  const orders = await listPharmacyOrders(viewer.userId, viewer.stage)
  return json({ orders })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer

  const limited = enforceWriteRateLimit(viewer.userId, 'pharmacy')
  if (limited) return limited

  const body = await readJson(request)
  if (body instanceof Response) return body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequest('Expected JSON body')
  }

  try {
    const order = await createPharmacyOrder(
      viewer.userId,
      {
        medication: body.medication,
        country: body.country || 'Guatemala',
        tokensCost: body.tokensCost ?? 25,
        note: body.note || '',
      },
      viewer.stage,
    )
    return json({ order })
  } catch (err) {
    return badRequest(err?.message || 'order failed')
  }
}
