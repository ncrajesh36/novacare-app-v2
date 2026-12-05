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

/** Reject non-JSON state-changing bodies (CSRF hardening for cookie-auth hosts). */
export function requireJsonContentType(request) {
  const raw = request.headers.get('content-type') || ''
  const type = raw.split(';')[0].trim().toLowerCase()
  if (type !== 'application/json') {
    return badRequest('Content-Type must be application/json')
  }
  return null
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
  // Never trust the local simulated viewer unless explicitly enabled for dev.
  if (identity.simulated && process.env.ALLOW_DEV_IDENTITY !== '1') {
    return json({ error: 'unauthorized', reason: 'dev_identity_disabled' }, 401)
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
 * Parse JSON with a hard body-size cap (streams when possible; rejects oversized bodies).
 * @returns {Promise<object | null | Response>}
 */
export async function readJson(request, maxBytes = MAX_BODY_BYTES) {
  const declared = request.headers.get('content-length')
  if (declared != null) {
    const length = Number(declared)
    if (!Number.isFinite(length) || length < 0) return badRequest('Invalid Content-Length')
    if (length > maxBytes) return payloadTooLarge()
  }

  const reader = request.body?.getReader?.()
  if (!reader) {
    const buffer = await request.arrayBuffer()
    if (buffer.byteLength > maxBytes) return payloadTooLarge()
    if (buffer.byteLength === 0) return null
    try {
      return JSON.parse(new TextDecoder().decode(buffer))
    } catch {
      return null
    }
  }

  const chunks = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > maxBytes) {
      try {
        await reader.cancel()
      } catch {
        // ignore cancel errors
      }
      return payloadTooLarge()
    }
    chunks.push(value)
  }

  if (total === 0) return null
  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }
  try {
    return JSON.parse(new TextDecoder().decode(merged))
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
