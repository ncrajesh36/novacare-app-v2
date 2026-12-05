import { getMembership, setMembership } from '../lib/db.js'
import { MEMBERSHIP_TIERS } from '../lib/defaults.js'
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
  const membership = await getMembership(viewer.userId, viewer.stage)
  return json({
    membership: { ...membership, features: MEMBERSHIP_TIERS[membership.tier] },
    tiers: MEMBERSHIP_TIERS,
  })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const limited = enforceWriteRateLimit(viewer.userId, 'membership')
  if (limited) return limited
  const body = await readJson(request)
  if (body instanceof Response) return body
  const tier = typeof body?.tier === 'string' ? body.tier.trim() : ''
  if (!MEMBERSHIP_TIERS[tier]) return badRequest('invalid tier')
  try {
    const membership = await setMembership(viewer.userId, tier, viewer.stage)
    return json({ membership })
  } catch (err) {
    return badRequest(err?.message || 'failed')
  }
}
