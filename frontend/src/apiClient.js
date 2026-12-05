function authMessage(error, reason) {
  const code = String(error || '')
  if (code === 'sign_in_required' || code === 'unauthorized' || code === 'missing_user') {
    return 'Sign in with Cursor to continue (this private app needs your Cursor session). Then retry Create invite.'
  }
  if (reason) return `${code}: ${reason}`
  return code
}

export async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  const text = await response.text().catch(() => '')
  let parsed = null
  if (text) {
    try {
      parsed = JSON.parse(text)
    } catch {
      // HTML login interstitial or other non-JSON
      if (!response.ok || text.trimStart().startsWith('<!')) {
        throw new Error(
          response.status === 401 || response.status === 403
            ? authMessage('sign_in_required')
            : `Request failed (${response.status})`,
        )
      }
    }
  }

  if (!response.ok) {
    const raw = parsed?.error || text || `Request failed (${response.status})`
    throw new Error(authMessage(raw, parsed?.reason) || String(raw))
  }

  if (parsed == null) {
    throw new Error('Empty or invalid JSON from API')
  }
  return parsed
}
