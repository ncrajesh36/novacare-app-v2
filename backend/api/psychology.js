import { addPsychologyNote, listPsychology } from '../lib/db.js'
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
  const notes = await listPsychology(viewer.userId, viewer.stage)
  return json({ notes })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const limited = enforceWriteRateLimit(viewer.userId, 'psychology')
  if (limited) return limited
  const body = await readJson(request)
  if (body instanceof Response) return body
  try {
    const note = await addPsychologyNote(
      viewer.userId,
      { mood: body?.mood, note: body?.note },
      viewer.stage,
    )
    return json({ note })
  } catch (err) {
    return badRequest(err?.message || 'failed')
  }
}
