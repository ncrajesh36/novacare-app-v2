import { useEffect, useState } from 'react'
import { Brain, FlaskConical, Headphones, Loader2, Video } from 'lucide-react'
import { api } from './apiClient'

const SPECIALTIES = [
  'General Physician',
  'Cardiology',
  'Endocrinology',
  'Psychology',
]

const LAB_PANELS = [
  { panel: 'HbA1c + fasting glucose', country: 'Guatemala' },
  { panel: 'Lipid panel', country: 'El Salvador' },
  { panel: 'Basic metabolic panel', country: 'Guatemala' },
]

export default function CareSuite({ role = 'patient' }) {
  const [membership, setMembership] = useState(null)
  const [sessions, setSessions] = useState([])
  const [notes, setNotes] = useState([])
  const [labs, setLabs] = useState([])
  const [tickets, setTickets] = useState([])
  const [specialty, setSpecialty] = useState(SPECIALTIES[0])
  const [country, setCountry] = useState('Guatemala')
  const [mood, setMood] = useState('calm')
  const [psychNote, setPsychNote] = useState('')
  const [subject, setSubject] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const features = membership?.features || {}

  const refresh = async () => {
    try {
      const [mem, th, psy, lab] = await Promise.all([
        api('/api/membership'),
        api('/api/telehealth'),
        api('/api/psychology'),
        api('/api/labs'),
      ])
      setMembership(mem.membership)
      setSessions(th.sessions || [])
      setNotes(psy.notes || [])
      setLabs(lab.orders || [])
      if (role === 'sponsor') {
        const c = await api('/api/concierge')
        setTickets(c.tickets || [])
      }
    } catch (err) {
      setError(err?.message || 'Could not load care suite')
    }
  }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [mem, th, psy, lab] = await Promise.all([
          api('/api/membership'),
          api('/api/telehealth'),
          api('/api/psychology'),
          api('/api/labs'),
        ])
        if (cancelled) return
        setMembership(mem.membership)
        setSessions(th.sessions || [])
        setNotes(psy.notes || [])
        setLabs(lab.orders || [])
        if (role === 'sponsor') {
          const c = await api('/api/concierge')
          if (!cancelled) setTickets(c.tickets || [])
        }
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Could not load care suite')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [role])

  const run = async (fn) => {
    setBusy(true)
    setError('')
    try {
      await fn()
      await refresh()
    } catch (err) {
      setError(err?.message || 'Request failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">
        Telehealth, psychology, labs, and Care Concierge — unlocked by Total / Family Core.
        Pilot packaging for Guatemala &amp; El Salvador.
      </p>

      {membership && (
        <p className="text-xs text-teal-800 bg-teal-50 border border-teal-100 rounded-xl px-3 py-2">
          Plan: <span className="font-semibold capitalize">{membership.tier}</span>
          {membership.esimEnabled ? ' · eSIM path enabled' : ' · upgrade Core+ for eSIM'}
          {features.telehealth ? ' · Telehealth on' : ''}
          {features.concierge ? ' · Concierge on' : ''}
        </p>
      )}

      <section className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <Video size={16} className="text-teal-700" />
          Telehealth
        </div>
        {!features.telehealth ? (
          <p className="text-xs text-gray-500">Requires Total Core or Family Core.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
              >
                {SPECIALTIES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
              >
                <option>Guatemala</option>
                <option>El Salvador</option>
              </select>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(() =>
                  api('/api/telehealth', {
                    method: 'POST',
                    body: JSON.stringify({ specialty, country, slotLabel: 'Next available' }),
                  }),
                )
              }
              className="w-full rounded-full bg-teal-700 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Request video visit
            </button>
          </>
        )}
        {sessions.slice(0, 3).map((s) => (
          <div key={s.id} className="rounded-xl border border-gray-100 px-3 py-2 text-xs text-gray-600">
            {s.specialty} · {s.country} · {s.status}
            {s.slot_label || s.slotLabel ? ` · ${s.slot_label || s.slotLabel}` : ''}
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <Brain size={16} className="text-teal-700" />
          Psychology module
        </div>
        {!features.psychology ? (
          <p className="text-xs text-gray-500">Requires Total Core or Family Core.</p>
        ) : (
          <>
            <select
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
            >
              <option value="calm">Calm / Tranquilo</option>
              <option value="anxious">Anxious / Ansioso</option>
              <option value="low">Low energy / Bajo</option>
              <option value="hopeful">Hopeful / Esperanzado</option>
            </select>
            <input
              value={psychNote}
              onChange={(e) => setPsychNote(e.target.value)}
              placeholder="Short check-in note (ES/EN)"
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await api('/api/psychology', {
                    method: 'POST',
                    body: JSON.stringify({ mood, note: psychNote }),
                  })
                  setPsychNote('')
                })
              }
              className="w-full rounded-full border border-teal-200 py-2 text-sm font-semibold text-teal-800 disabled:opacity-50"
            >
              Save check-in
            </button>
          </>
        )}
        {notes.slice(0, 3).map((n) => (
          <div key={n.id} className="rounded-xl border border-gray-100 px-3 py-2 text-xs text-gray-600">
            <span className="font-semibold capitalize">{n.mood}</span>
            {n.note ? ` — ${n.note}` : ''}
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <FlaskConical size={16} className="text-teal-700" />
          Lab fulfillment
        </div>
        <div className="space-y-2">
          {LAB_PANELS.map((item) => (
            <button
              key={item.panel}
              type="button"
              disabled={busy}
              onClick={() =>
                run(() =>
                  api('/api/labs', {
                    method: 'POST',
                    body: JSON.stringify(item),
                  }),
                )
              }
              className="w-full rounded-2xl border border-gray-200 px-3 py-2 text-left text-sm disabled:opacity-50"
            >
              <p className="font-semibold text-gray-900">{item.panel}</p>
              <p className="text-xs text-gray-500">{item.country}</p>
            </button>
          ))}
        </div>
        {labs.slice(0, 4).map((o) => (
          <div
            key={o.id}
            className="rounded-xl border border-gray-100 px-3 py-2 text-xs text-gray-600 flex items-center justify-between gap-2"
          >
            <span>
              {o.panel} · {o.status}
              {o.result_summary || o.resultSummary
                ? ` · ${o.result_summary || o.resultSummary}`
                : ''}
            </span>
            {o.status !== 'resulted' && o.status !== 'cancelled' ? (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  run(() =>
                    api('/api/labs', {
                      method: 'POST',
                      body: JSON.stringify({ action: 'advance', orderId: o.id }),
                    }),
                  )
                }
                className="shrink-0 text-teal-700 font-semibold"
              >
                Advance
              </button>
            ) : null}
          </div>
        ))}
      </section>

      {role === 'sponsor' && (
        <section className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <Headphones size={16} className="text-teal-700" />
            Care Concierge
          </div>
          {!features.concierge ? (
            <p className="text-xs text-gray-500">Family Core unlocks live Care Concierge tickets.</p>
          ) : (
            <>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Need help coordinating care…"
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none"
              />
              <button
                type="button"
                disabled={busy || !subject.trim()}
                onClick={() =>
                  run(async () => {
                    await api('/api/concierge', {
                      method: 'POST',
                      body: JSON.stringify({ subject }),
                    })
                    setSubject('')
                  })
                }
                className="w-full rounded-full bg-blue-600 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                Open concierge ticket
              </button>
            </>
          )}
          {tickets.slice(0, 4).map((t) => (
            <div key={t.id} className="rounded-xl border border-gray-100 px-3 py-2 text-xs text-gray-600">
              {t.subject} · {t.status}
            </div>
          ))}
        </section>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
      {busy && (
        <p className="flex items-center gap-1 text-xs text-gray-400">
          <Loader2 size={12} className="animate-spin" /> Updating care suite…
        </p>
      )}
    </div>
  )
}
