import {
  parseBloodPressure,
  parseGlucose,
  parsePrescription,
  parseVoiceAdherence,
} from '../lib/clinicalParse.js'
import { badRequest, json, readJson, requireJsonContentType, requireViewer } from '../lib/http.js'

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer

  const typeOk = requireJsonContentType(request)
  if (typeOk) return typeOk

  const body = await readJson(request)
  if (body instanceof Response) return body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequest('Expected JSON body')
  }

  const kind = typeof body.kind === 'string' ? body.kind.trim() : ''
  const text = typeof body.text === 'string' ? body.text : ''
  if (!kind) return badRequest('kind is required')
  if (!text.trim()) return badRequest('text is required')

  let result
  if (kind === 'bp') result = parseBloodPressure(text)
  else if (kind === 'glucose') result = parseGlucose(text)
  else if (kind === 'prescription') result = parsePrescription(text)
  else if (kind === 'voice') result = parseVoiceAdherence(text)
  else return badRequest('unsupported kind')

  if (!result.ok) return badRequest(result.error || 'parse failed')
  return json({ kind, result })
}
