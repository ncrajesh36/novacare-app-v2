import {
  advancePharmacyOrder,
  createPharmacyOrder,
  creditTokens,
  getState,
  listPharmacyOrders,
  listTokenLedger,
} from '../lib/db.js'
import {
  badRequest,
  enforceWriteRateLimit,
  json,
  readJson,
  requireViewer,
} from '../lib/http.js'

function isPharmacy(request) {
  const path = new URL(request.url).pathname.replace(/\/+$/, '')
  if (path.endsWith('/pharmacy')) return true
  return new URL(request.url).searchParams.get('kind') === 'pharmacy'
}

export async function GET(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer

  if (isPharmacy(request)) {
    const orders = await listPharmacyOrders(viewer.userId, viewer.stage)
    return json({ orders })
  }

  const state = await getState(viewer.userId, viewer.stage)
  const ledger = await listTokenLedger(viewer.userId, viewer.stage)
  return json({
    balance: state.balance,
    tokens: Math.round(Number(state.balance || 0)),
    ledger,
  })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer

  if (isPharmacy(request)) {
    const limited = enforceWriteRateLimit(viewer.userId, 'pharmacy')
    if (limited) return limited
    const body = await readJson(request)
    if (body instanceof Response) return body
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return badRequest('Expected JSON body')
    }
    try {
      if (body?.action === 'advance') {
        const order = await advancePharmacyOrder(viewer.userId, Number(body.orderId), viewer.stage)
        return json({ order })
      }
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

  const limited = enforceWriteRateLimit(viewer.userId, 'tokens')
  if (limited) return limited

  const body = await readJson(request)
  if (body instanceof Response) return body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequest('Expected JSON body')
  }

  const amount = Number(body.amount)
  if (!Number.isFinite(amount) || amount <= 0 || amount > 5000) {
    return badRequest('amount must be between 1 and 5000')
  }

  try {
    const entry = await creditTokens(
      viewer.userId,
      amount,
      typeof body.reason === 'string' ? body.reason.slice(0, 120) : 'sponsor_funding',
      viewer.stage,
    )
    const state = await getState(viewer.userId, viewer.stage)
    return json({
      entry,
      balance: state.balance,
      tokens: Math.round(Number(state.balance || 0)),
    })
  } catch (err) {
    return badRequest(err?.message || 'funding failed')
  }
}
