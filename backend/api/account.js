import { getCompliance, getComplianceBundle, getMembership, saveCompliance, setMembership, writeAudit } from '../lib/db.js'
import { MEMBERSHIP_TIERS, PAID_MEMBERSHIP_TIERS } from '../lib/defaults.js'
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
  if (path.endsWith('/membership')) return 'membership'
  if (path.endsWith('/compliance')) return 'compliance'
  const q = new URL(request.url).searchParams.get('kind')
  if (q === 'membership' || q === 'compliance') return q
  return 'compliance'
}

function demoComplianceAllowed(viewer) {
  return Boolean(viewer?.identity?.simulated) || process.env.ALLOW_COMPLIANCE_DEMO === '1'
}

function billingDemoAllowed(_viewer) {
  // Explicit opt-in only — simulated identity alone must not unlock paid tiers.
  return process.env.ALLOW_BILLING_DEMO === '1'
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
      billingRequired: true,
      selfServeTiers: ['essential'],
    })
  }

  const bundle = await getComplianceBundle(viewer.userId, viewer.stage)
  return json({
    ...bundle,
    demoVerifyEnabled: demoComplianceAllowed(viewer),
  })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer

  const typeOk = requireJsonContentType(request)
  if (typeOk) return typeOk

  const kind = kindFrom(request)
  const limited = enforceWriteRateLimit(
    viewer.userId,
    kind === 'membership' ? 'membership' : 'compliance',
  )
  if (limited) return limited

  const body = await readJson(request)
  if (body instanceof Response) return body
  if (!body || typeof body !== 'object') return badRequest('Expected JSON body')

  if (kind === 'membership') {
    const tier = typeof body.tier === 'string' ? body.tier.trim() : ''
    if (!MEMBERSHIP_TIERS[tier]) return badRequest('invalid tier')

    // Paid tiers cannot be self-activated without billing (or explicit billing demo).
    if (PAID_MEMBERSHIP_TIERS.has(tier) && !billingDemoAllowed(viewer)) {
      await writeAudit(viewer.userId, 'membership.upgrade_intent', tier, viewer.stage)
      return badRequest(
        'Paid plans require billing. Your upgrade intent was recorded; entitlements unlock after payment.',
      )
    }

    if (tier === 'total' || tier === 'family') {
      const compliance = await getCompliance(viewer.userId, viewer.stage)
      const ready =
        Boolean(compliance.hipaaAck) &&
        Boolean(compliance.encryptionAck) &&
        (compliance.kycStatus === 'pending' || compliance.kycStatus === 'verified')
      if (!ready) {
        return badRequest(
          'Total/Family Core require HIPAA + encryption acknowledgements and a submitted KYC profile (Plans → Compliance).',
        )
      }
    }
    try {
      const membership = await setMembership(viewer.userId, tier, viewer.stage)
      return json({ membership })
    } catch (err) {
      return badRequest(err?.message || 'failed')
    }
  }

  const patch = {}
  if (body.hipaaAck != null) patch.hipaaAck = Boolean(body.hipaaAck)
  if (body.encryptionAck != null) patch.encryptionAck = Boolean(body.encryptionAck)

  if (body.action === 'submit_kyc') {
    patch.kycStatus = 'pending'
    patch.amlStatus = 'pending'
    patch.fullName = String(body.fullName || '').slice(0, 120)
    patch.country = String(body.country || '').slice(0, 64)
    patch.idType = String(body.idType || 'national_id').slice(0, 64)
    if (!patch.fullName.trim()) return badRequest('fullName required')
  } else if (body.action === 'verify_demo') {
    if (!demoComplianceAllowed(viewer)) {
      return badRequest(
        'Demo verify is disabled on this host. Submit KYC for review, or enable ALLOW_COMPLIANCE_DEMO for local demos.',
      )
    }
    patch.kycStatus = 'verified'
    patch.amlStatus = 'cleared'
    patch.fincenReady = true
  } else if (!Object.keys(patch).length) {
    return badRequest('No allowed fields to update')
  }

  const compliance = await saveCompliance(viewer.userId, patch, viewer.stage)
  const bundle = await getComplianceBundle(viewer.userId, viewer.stage)
  return json({
    compliance,
    bundle: { ...bundle, demoVerifyEnabled: demoComplianceAllowed(viewer) },
  })
}
