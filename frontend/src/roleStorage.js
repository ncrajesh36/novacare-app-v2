export const ROLE_STORAGE_KEY = 'novacare.role'

export function normalizeRole(value) {
  if (value === 'patient' || value === 'sponsor') return value
  return null
}

/** Resolve role from URL (?role= / ?invite=) then localStorage. */
export function readInitialRole() {
  if (typeof window === 'undefined') return null
  try {
    const params = new URLSearchParams(window.location.search)
    const fromQuery = normalizeRole(params.get('role'))
    if (fromQuery) return fromQuery
    // Invite deep links belong to the patient join flow.
    if (params.get('invite')) return 'patient'
    return normalizeRole(window.localStorage.getItem(ROLE_STORAGE_KEY))
  } catch {
    return null
  }
}

export function persistRole(role) {
  const next = normalizeRole(role)
  if (!next || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, next)
    const url = new URL(window.location.href)
    url.searchParams.set('role', next)
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
  } catch {
    // Ignore storage / history failures in private mode.
  }
}

export function clearPersistedRole() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(ROLE_STORAGE_KEY)
    const url = new URL(window.location.href)
    url.searchParams.delete('role')
    const search = url.searchParams.toString()
    window.history.replaceState({}, '', `${url.pathname}${search ? `?${search}` : ''}${url.hash}`)
  } catch {
    // ignore
  }
}
