import { useEffect, useState } from 'react'
import { Loader2, Siren } from 'lucide-react'
import AlertList from './AlertList'
import BinomialLink from './BinomialLink'
import { api } from './apiClient'

export default function SponsorDashboard({ reminders = [], alerts = [] }) {
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const data = await api('/api/binomial')
      setOverview(data)
    } catch {
      setOverview(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [reminders, alerts])

  const patients = overview?.patients || []
  const linked = patients[0]
  const total = linked ? linked.total : reminders.length
  const done = linked ? linked.done : reminders.filter((r) => r.done).length
  const missed = linked ? linked.missed : Math.max(0, total - done)
  const adherence = linked
    ? linked.adherence
    : total
      ? Math.round((done / total) * 100)
      : 0
  const liveAlerts = linked?.alerts?.length ? linked.alerts : alerts
  const escalations = overview?.escalations || []

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">
        Vista del patrocinador / overseas sponsor — link family beneficiaries (Family Core up to
        3), then track adherence for Guatemala &amp; El Salvador pilots.
      </p>

      <BinomialLink role="sponsor" />

      {loading && !overview ? (
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <Loader2 size={14} className="animate-spin" /> Loading linked adherence…
        </div>
      ) : null}

      {!linked && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
          No active patient link yet. Create an invite code above. For a same-device demo, use
          “Switch role (demo)” then join that code as Patient. Family Core allows up to 3
          beneficiaries.
        </p>
      )}

      {patients.length > 1 && (
        <div className="rounded-2xl border border-blue-100 bg-blue-50 px-3 py-2 space-y-1">
          <p className="text-xs font-semibold text-blue-900">
            Family Core beneficiaries ({patients.length})
          </p>
          {patients.map((p, idx) => (
            <p key={p.patientUserId || idx} className="text-[11px] text-blue-800">
              Beneficiary {idx + 1}: {p.adherence}% adherence · {p.done}/{p.total} confirmed
              {p.selfLink ? ' · same-account demo' : ''}
            </p>
          ))}
        </div>
      )}

      {linked?.selfLink ? (
        <p className="text-[11px] text-gray-400">
          Demo note: patient and sponsor are the same signed-in account on this device.
        </p>
      ) : null}

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-blue-50 px-3 py-3 text-center">
          <p className="text-xl font-bold text-blue-700">{adherence}%</p>
          <p className="text-[10px] text-blue-600 mt-0.5">Today adherence</p>
        </div>
        <div className="rounded-2xl bg-emerald-50 px-3 py-3 text-center">
          <p className="text-xl font-bold text-emerald-700">{done}</p>
          <p className="text-[10px] text-emerald-600 mt-0.5">Confirmed</p>
        </div>
        <div className="rounded-2xl bg-amber-50 px-3 py-3 text-center">
          <p className="text-xl font-bold text-amber-700">{missed}</p>
          <p className="text-[10px] text-amber-600 mt-0.5">Open / missed</p>
        </div>
      </div>

      {missed > 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex gap-2">
          <Siren size={14} className="mt-0.5 shrink-0" />
          Family escalation active: open doses can page the sponsor before an emergency visit.
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          Linked system quiet: today’s doses look on track.
        </div>
      )}

      {escalations.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-800 mb-2">Escalation feed</h2>
          <ul className="space-y-2">
            {escalations.slice(0, 5).map((e) => (
              <li
                key={e.id}
                className="rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-900"
              >
                <p className="font-semibold uppercase tracking-wide text-[10px] text-red-700">
                  {e.kind.replace('_', ' ')}
                </p>
                <p className="mt-0.5">{e.message}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold text-gray-800 mb-2">Live adherence alerts</h2>
        <AlertList alerts={liveAlerts.slice(0, 5)} />
      </div>
    </div>
  )
}
