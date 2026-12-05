import { evaluateAdherenceEscalations, getState, saveState } from '../lib/db.js'
import {
  badRequest,
  enforceWriteRateLimit,
  json,
  readJson,
  requireJsonContentType,
  requireViewer,
} from '../lib/http.js'
import { sanitizeAlerts, sanitizeReminders } from '../lib/validateState.js'

export async function GET(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const state = await getState(viewer.userId, viewer.stage)
  return json(state)
}

export async function PUT(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer

  const typeOk = requireJsonContentType(request)
  if (typeOk) return typeOk

  const limited = enforceWriteRateLimit(viewer.userId, 'state')
  if (limited) return limited

  const body = await readJson(request)
  if (body instanceof Response) return body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequest('Expected JSON object body')
  }

  const patch = {}

  if (body.reminders !== undefined) {
    const reminders = sanitizeReminders(body.reminders)
    if (reminders.error) return badRequest(reminders.error)
    patch.reminders = reminders.value
  }

  if (body.alerts !== undefined) {
    const alerts = sanitizeAlerts(body.alerts)
    if (alerts.error) return badRequest(alerts.error)
    patch.alerts = alerts.value
  }

  // Balance is remittance-settled only — ignore client balance writes.
  if (body.balance !== undefined) {
    return badRequest('balance is read-only; use remittance rails to fund HealthTokens')
  }

  if (!Object.keys(patch).length) {
    return badRequest('No valid fields to update')
  }

  const before = patch.reminders ? await getState(viewer.userId, viewer.stage) : null
  const state = await saveState(viewer.userId, patch, viewer.stage)

  // Escalate only when open adherence items stay the same or grow (not when the patient improves).
  if (patch.reminders && before) {
    const beforeOpen = (before.reminders || []).filter((r) => !r.done).length
    const afterOpen = (state.reminders || []).filter((r) => !r.done).length
    if (afterOpen > 0 && afterOpen >= beforeOpen) {
      try {
        await evaluateAdherenceEscalations(viewer.userId, state.reminders, viewer.stage)
      } catch {
        // Never block the patient save on escalation fan-out.
      }
    }
  }

  return json(state)
}
