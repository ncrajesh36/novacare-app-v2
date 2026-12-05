import { getBinomialOverview } from '../lib/db.js'
import { json, requireViewer } from '../lib/http.js'

/** Sponsor-facing overview of linked patients + escalations. */
export async function GET(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const overview = await getBinomialOverview(viewer.userId, viewer.stage)
  return json(overview)
}
