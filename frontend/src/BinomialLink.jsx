import { useEffect, useMemo, useState } from 'react'
import { Link2, Copy, Loader2, Share2 } from 'lucide-react'
import { api } from './apiClient'

function inviteUrl(code) {
  if (typeof window === 'undefined' || !code) return ''
  const url = new URL(window.location.href)
  url.searchParams.set('invite', code)
  url.hash = ''
  return url.toString()
}

export default function BinomialLink({ role = 'patient' }) {
  const [links, setLinks] = useState([])
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = async () => {
    try {
      const data = await api('/api/links')
      setLinks(data.links || [])
      setError('')
    } catch (err) {
      setError(err?.message || 'Could not load links')
    }
  }

  useEffect(() => {
    load()
    if (role === 'patient' && typeof window !== 'undefined') {
      const fromUrl = new URLSearchParams(window.location.search).get('invite')
      if (fromUrl) setCode(String(fromUrl).toUpperCase())
    }
  }, [role])

  const createInvite = async () => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const data = await api('/api/links', {
        method: 'POST',
        body: JSON.stringify({ action: 'create' }),
      })
      const inviteCode = data.link?.inviteCode
      const share = inviteUrl(inviteCode)
      setMessage(
        share
          ? `Invite ready: ${inviteCode} — share link copied when you tap Share`
          : `Invite code ready: ${inviteCode}`,
      )
      await load()
    } catch (err) {
      setError(err?.message || 'Could not create invite')
    } finally {
      setBusy(false)
    }
  }

  const join = async () => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await api('/api/links', {
        method: 'POST',
        body: JSON.stringify({ action: 'join', inviteCode: code }),
      })
      setMessage('Linked to your sponsor. Adherence will sync to their overview.')
      setCode('')
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href)
        url.searchParams.delete('invite')
        window.history.replaceState({}, '', url.toString())
      }
      await load()
    } catch (err) {
      setError(err?.message || 'Could not join with that code')
    } finally {
      setBusy(false)
    }
  }

  const revoke = async (linkId) => {
    setBusy(true)
    setError('')
    try {
      await api('/api/links', {
        method: 'POST',
        body: JSON.stringify({ action: 'revoke', linkId }),
      })
      await load()
    } catch (err) {
      setError(err?.message || 'Could not revoke link')
    } finally {
      setBusy(false)
    }
  }

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value)
      setMessage(`Copied ${value}`)
    } catch {
      setMessage(value)
    }
  }

  const shareInvite = async (inviteCode) => {
    const url = inviteUrl(inviteCode)
    const text = `Join my NovaCare care link with code ${inviteCode}`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'NovaCare invite', text, url })
        setMessage('Share sheet opened')
        return
      }
    } catch {
      // fall through to clipboard
    }
    await copy(url || inviteCode)
  }

  const pending = links.filter((l) => l.status === 'pending' && role === 'sponsor')
  const active = links.filter((l) => l.status === 'active')
  const latestPending = useMemo(() => pending[0] || null, [pending])

  return (
    <div className="rounded-2xl border border-gray-200 bg-white px-3 py-3 space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
        <Link2 size={16} className="text-teal-700" />
        Patient–Sponsor link
      </div>
      <p className="text-xs text-gray-500">
        {role === 'sponsor'
          ? 'Create an invite for family in Guatemala or El Salvador. Family Core allows up to 3 beneficiaries.'
          : 'Enter the invite code from your overseas sponsor to share adherence (código de invitación).'}
      </p>

      {role === 'sponsor' ? (
        <div className="space-y-2">
          <button
            type="button"
            disabled={busy}
            onClick={createInvite}
            className="w-full rounded-full bg-blue-500 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? 'Working…' : latestPending ? 'Show invite code' : 'Create invite code'}
          </button>
          {latestPending ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => shareInvite(latestPending.inviteCode)}
              className="w-full rounded-full border border-blue-200 py-2 text-sm font-semibold text-blue-700 disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <Share2 size={14} /> Share invite link
            </button>
          ) : null}
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={8}
            placeholder="Invite code"
            className="flex-1 rounded-full border border-gray-200 px-3 py-2 text-sm outline-none"
          />
          <button
            type="button"
            disabled={busy || !code.trim()}
            onClick={join}
            className="rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            Join
          </button>
        </div>
      )}

      {busy && (
        <p className="flex items-center gap-1 text-xs text-gray-400">
          <Loader2 size={12} className="animate-spin" /> Updating…
        </p>
      )}
      {message && <p className="text-xs text-teal-700">{message}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}

      {pending.length > 0 && (
        <div className="space-y-1">
          <p className="text-[11px] font-semibold text-gray-600">Pending invites</p>
          {pending.map((l) => (
            <div
              key={l.id}
              className="flex items-center justify-between rounded-xl bg-blue-50 px-3 py-2 text-xs gap-2"
            >
              <span className="font-mono font-semibold text-blue-800">{l.inviteCode}</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => shareInvite(l.inviteCode)} className="text-blue-700" title="Share">
                  <Share2 size={14} />
                </button>
                <button type="button" onClick={() => copy(l.inviteCode)} className="text-blue-700" title="Copy code">
                  <Copy size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {active.length > 0 && (
        <div className="space-y-1">
          <p className="text-[11px] font-semibold text-gray-600">Active links</p>
          {active.map((l) => (
            <div
              key={l.id}
              className="flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
            >
              <span>
                {l.patientUserId === l.sponsorUserId
                  ? 'Self-demo link (same account)'
                  : role === 'sponsor'
                    ? 'Patient linked'
                    : 'Sponsor linked'}
              </span>
              <button type="button" onClick={() => revoke(l.id)} className="font-semibold">
                Unlink
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
