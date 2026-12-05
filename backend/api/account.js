import { getComplianceBundle, getMembership, saveCompliance, setMembership } from '../lib/db.js'
import { MEMBERSHIP_TIERS } from '../lib/defaults.js'
import {
  badRequest,
  enforceWriteRateLimit,
  json,
  readJson,
  requireViewer,
} from '../lib/http.js'

function kindFrom(request) {
  const path = new URL(request.url).pathname.replace(/\/+$/, '')
  if (path.endsWith('/membership')) return 'membership'
  if (path.endsWith('/compliance')) return 'compliance'
  const q = new URL(request.url).searchParams.get('kind')
  if (q === 'membership' || q === 'compliance') return q
  return 'compliance'
}

export async function GET(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const kind = kindFrom(request)

  if (kind === 'membership') {
    const membership = await getMembership(viewer.userId, viewer.stage)
    return json({
      membership: { ...membership, features: MEMBERSHIP_TIERS[membership.tier] },
      tiers: MEMBERSHIP_TIERS,
    })
  }

  const bundle = await getComplianceBundle(viewer.userId, viewer.stage)
  return json(bundle)
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const kind = kindFrom(request)
  const limited = enforceWriteRateLimit(viewer.userId, kind === 'membership' ? 'membership' : 'compliance')
  if (limited) return limited

  const body = await readJson(request)
  if (body instanceof Response) return body
  if (!body || typeof body !== 'object') return badRequest('Expected JSON body')

  if (kind === 'membership') {
    const tier = typeof body.tier === 'string' ? body.tier.trim() : ''
    if (!MEMBERSHIP_TIERS[tier]) return badRequest('invalid tier')
    try {
      const membership = await setMembership(viewer.userId, tier, viewer.stage)
      return json({ membership })
    } catch (err) {
      return badRequest(err?.message || 'failed')
    }
  }

  const patch = {}
  if (body.kycStatus) patch.kycStatus = String(body.kycStatus)
  if (body.amlStatus) patch.amlStatus = String(body.amlStatus)
  if (body.fincenReady != null) patch.fincenReady = Boolean(body.fincenReady)
  if (body.hipaaAck != null) patch.hipaaAck = Boolean(body.hipaaAck)
  if (body.encryptionAck != null) patch.encryptionAck = Boolean(body.encryptionAck)
  if (body.fullName != null) patch.fullName = String(body.fullName)
  if (body.country != null) patch.country = String(body.country)
  if (body.idType != null) patch.idType = String(body.idType)

  if (body.action === 'submit_kyc') {
    patch.kycStatus = 'pending'
    patch.amlStatus = 'pending'
    patch.fullName = String(body.fullName || '').slice(0, 120)
    patch.country = String(body.country || '').slice(0, 64)
    patch.idType = String(body.idType || 'national_id').slice(0, 64)
  }
  if (body.action === 'verify_demo') {
    patch.kycStatus = 'verified'
    patch.amlStatus = 'cleared'
    patch.fincenReady = true
  }

  if (!Object.keys(patch).length) return badRequest('No fields to update')
  const compliance = await saveCompliance(viewer.userId, patch, viewer.stage)
  const bundle = await getComplianceBundle(viewer.userId, viewer.stage)
  return json({ compliance, bundle })
}
