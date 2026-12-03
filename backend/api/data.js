import { getStoredData } from '../lib/db.js'
import { json, requireViewer } from '../lib/http.js'

export async function GET(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const data = await getStoredData(viewer.userId, viewer.stage)
  return json(data)
}
