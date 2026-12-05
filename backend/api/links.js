import {
  createSponsorInvite,
  joinWithInviteCode,
  listLinksForUser,
  revokeLink,
} from '../lib/db.js'
import {
  badRequest,
  enforceWriteRateLimit,
  json,
  readJson,
  requireJsonContentType,
  requireViewer,
} from '../lib/http.js'

export async function GET(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer
  const links = await listLinksForUser(viewer.userId, viewer.stage)
  return json({ links, sampleData: links.every(() => false) })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer

  const typeOk = requireJsonContentType(request)
  if (typeOk) return typeOk

  const limited = enforceWriteRateLimit(viewer.userId, 'links')
  if (limited) return limited

  const body = (await readJson(request)) || {}
  if (body instanceof Response) return body

  const action = typeof body.action === 'string' ? body.action.trim() : 'create'

  try {
    if (action === 'create') {
      const link = await createSponsorInvite(viewer.userId, viewer.stage)
      return json({ link })
    }

    if (action === 'join') {
      const code = typeof body.inviteCode === 'string' ? body.inviteCode : ''
      const link = await joinWithInviteCode(viewer.userId, code, viewer.stage)
      return json({ link })
    }

    if (action === 'revoke') {
      const linkId = Number(body.linkId)
      if (!Number.isInteger(linkId)) return badRequest('linkId required')
      const link = await revokeLink(viewer.userId, linkId, viewer.stage)
      return json({ link })
    }

    return badRequest('Unknown action')
  } catch (err) {
    return badRequest(err?.message || 'link action failed')
  }
}
