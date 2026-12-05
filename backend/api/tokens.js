import {
  advancePharmacyOrder,
  advanceRemittance,
  createPharmacyOrder,
  createRemittance,
  getState,
  listPharmacyOrders,
  listRemittances,
  listTokenLedger,
} from '../lib/db.js'
import { REMITTANCE_KYC_THRESHOLD_USD } from '../lib/defaults.js'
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
  if (path.endsWith('/pharmacy')) return 'pharmacy'
  if (path.endsWith('/remittance')) return 'remittance'
  const q = new URL(request.url).searchParams.get('kind')
  if (q === 'pharmacy' || q === 'remittance') return q
  return 'tokens'
}

export async function GET(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const kind = kindFrom(request)

  if (kind === 'pharmacy') {
    const orders = await listPharmacyOrders(viewer.userId, viewer.stage)
    return json({ orders })
  }

  if (kind === 'remittance') {
    const transfers = await listRemittances(viewer.userId, viewer.stage)
    return json({
      transfers,
      kycThresholdUsd: REMITTANCE_KYC_THRESHOLD_USD,
      note: 'Operational remittance scaffolding only — not a licensed money transmitter.',
    })
  }

  const state = await getState(viewer.userId, viewer.stage)
  const ledger = await listTokenLedger(viewer.userId, viewer.stage)
  const transfers = await listRemittances(viewer.userId, viewer.stage, 8)
  return json({
    balance: state.balance,
    tokens: Math.round(Number(state.balance || 0)),
    ledger,
    remittances: transfers,
    kycThresholdUsd: REMITTANCE_KYC_THRESHOLD_USD,
  })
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
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequest('Expected JSON body')
  }

  try {
    if (kind === 'pharmacy') {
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
    }

    if (kind === 'remittance' || body?.action === 'remit' || body?.action === 'advance_remit') {
      if (body?.action === 'advance' || body?.action === 'advance_remit') {
        const transfer = await advanceRemittance(
          viewer.userId,
          Number(body.transferId || body.id),
          viewer.stage,
        )
        const state = await getState(viewer.userId, viewer.stage)
        return json({
          transfer,
          balance: state.balance,
          tokens: Math.round(Number(state.balance || 0)),
        })
      }
      const transfer = await createRemittance(
        viewer.userId,
        {
          usdAmount: body.usdAmount ?? body.amount,
          corridor: body.corridor || 'US→GT',
          note: body.note || '',
        },
        viewer.stage,
      )
      return json({ transfer })
    }

    // Direct ledger credit removed — Q1 deck path is remittance rails only.
    return badRequest(
      'Use remittance rails: POST /api/remittance with usdAmount (Fund with USD flow).',
    )
  } catch (err) {
    return badRequest(err?.message || 'request failed')
  }
}
