import AlertList from './AlertList'

export default function SponsorDashboard({ reminders = [], alerts = [] }) {
  const total = reminders.length
  const done = reminders.filter((r) => r.done).length
  const missed = Math.max(0, total - done)
  const adherence = total ? Math.round((done / total) * 100) : 0

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">
        Overseas sponsor view of the patient binomial — adherence linked from Central America
        (Guatemala &amp; El Salvador pilots).
      </p>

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
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Family escalation ready: continuous misses can trigger sponsor alerts before an emergency
          visit (predictive safeguard — demo rules).
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          Linked system quiet: today’s doses look on track.
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold text-gray-800 mb-2">Live adherence alerts</h2>
        <AlertList alerts={alerts.slice(0, 5)} />
      </div>
    </div>
  )
}
