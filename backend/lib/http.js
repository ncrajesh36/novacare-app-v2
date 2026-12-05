import { requireIdentity } from '../../cursor/identity.js'
import { MAX_BODY_BYTES, WRITE_RATE_LIMIT, WRITE_RATE_WINDOW_MS } from './defaults.js'
import { checkRateLimit } from './rateLimit.js'

export function json(data, status = 200, extraHeaders = {}) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  })
}

export function badRequest(message) {
  return json({ error: message }, 400)
}

export function payloadTooLarge(message = 'Request body too large') {
  return json({ error: message }, 413)
}

export function tooManyRequests(retryAfterSec = 60) {
  return json(
    { error: 'rate_limited', retryAfterSec },
    429,
    { 'Retry-After': String(retryAfterSec) },
  )
}

/** @returns {Promise<{ identity: object, userId: string, stage: string } | Response>} */
export async function requireViewer(request) {
  const identity = await requireIdentity(request)
  if (identity instanceof Response) {
    // Normalize platform / helper 401 bodies so the UI can guide sign-in.
    try {
      const clone = identity.clone()
      const body = await clone.json().catch(() => null)
      const reason = body?.reason || body?.error || 'sign_in_required'
      if (body?.error === 'sign_in_required' || identity.status === 401) {
        return json({ error: 'unauthorized', reason: String(reason) }, 401)
      }
    } catch {
      // fall through to original response
    }
    return identity
  }
  const userId =
    (typeof identity.sub === 'string' && identity.sub) ||
    (identity.userId != null && Number(identity.userId) > 0 ? `user:${identity.userId}` : '')
  if (!userId) return json({ error: 'unauthorized', reason: 'missing_user' }, 401)
  return {
    identity,
    userId,
    stage: identity.stage === 'preview' ? 'preview' : 'production',
  }
}

/**
 * Parse JSON with a hard body-size cap.
 * @returns {Promise<object | null | Response>}
 */
export async function readJson(request, maxBytes = MAX_BODY_BYTES) {
  const declared = request.headers.get('content-length')
  if (declared != null) {
    const length = Number(declared)
    if (!Number.isFinite(length) || length < 0) return badRequest('Invalid Content-Length')
    if (length > maxBytes) return payloadTooLarge()
  }

  const buffer = await request.arrayBuffer()
  if (buffer.byteLength > maxBytes) return payloadTooLarge()
  if (buffer.byteLength === 0) return null

  try {
    return JSON.parse(new TextDecoder().decode(buffer))
  } catch {
    return null
  }
}

/** Enforce per-user write rate limit. Returns a Response on limit, otherwise null. */
export function enforceWriteRateLimit(userId, action) {
  const result = checkRateLimit(`write:${action}:${userId}`, {
    limit: WRITE_RATE_LIMIT,
    windowMs: WRITE_RATE_WINDOW_MS,
  })
  if (!result.ok) return tooManyRequests(result.retryAfterSec)
  return null
}
