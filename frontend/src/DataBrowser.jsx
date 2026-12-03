import { useEffect, useState } from 'react'
import { Database, Loader2, RefreshCw } from 'lucide-react'
import { api } from './apiClient'

function Section({ title, count, children }) {
  return (
    <section className="mb-5">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
        <span className="text-[10px] font-medium text-gray-400">{count}</span>
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  )
}

function Empty({ label }) {
  return <p className="text-xs text-gray-400 py-2">{label}</p>
}

function Row({ children }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800">
      {children}
    </div>
  )
}

function formatWhen(value) {
  if (!value) return ''
  try {
    return new Date(value).toLocaleString()
  } catch {
    return String(value)
  }
}

function DataBrowser() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const next = await api('/api/data')
      setData(next)
    } catch {
      setError('Could not load stored data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-2 text-gray-500">
        <Loader2 size={22} className="animate-spin" />
        <p className="text-sm">Loading stored data…</p>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">{error}</p>
        <button
          type="button"
          onClick={load}
          className="w-full py-2 rounded-full bg-teal-600 text-white text-sm font-semibold"
        >
          Retry
        </button>
      </div>
    )
  }

  const counts = data?.counts || {}
  const state = data?.state || { reminders: [], alerts: [], balance: 0 }

  return (
    <div className="max-w-sm">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Database size={16} className="text-teal-700" />
            <p className="text-xs font-semibold text-teal-700">
              {data?.usingDatabase ? 'Postgres' : 'Sample / memory'}
            </p>
          </div>
          <p className="text-[11px] text-gray-500 leading-snug">
            Your care records for this signed-in account.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="shrink-0 w-9 h-9 rounded-full border border-gray-200 flex items-center justify-center"
          aria-label="Refresh stored data"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin text-teal-700' : 'text-gray-500'} />
        </button>
      </div>

      <Section title="Wallet" count={`$${Number(state.balance || 0).toFixed(2)}`}>
        <Row>Balance stored in app_state</Row>
      </Section>

      <Section title="Reminders" count={counts.reminders ?? 0}>
        {(state.reminders || []).length ? (
          state.reminders.map((r) => (
            <Row key={r.id}>
              <span className="font-medium">{r.label}</span>
              <span className="text-gray-400"> · {r.done ? 'done' : 'open'}</span>
            </Row>
          ))
        ) : (
          <Empty label="No reminders yet" />
        )}
      </Section>

      <Section title="Alerts" count={counts.alerts ?? 0}>
        {(state.alerts || []).length ? (
          state.alerts.slice(0, 20).map((a) => (
            <Row key={a.id}>
              <p>{a.text}</p>
              <p className="text-gray-400 mt-0.5">{a.time}</p>
            </Row>
          ))
        ) : (
          <Empty label="No alerts yet" />
        )}
      </Section>

      <Section title="Medications" count={counts.medications ?? 0}>
        {(data?.medications || []).length ? (
          data.medications.map((m) => (
            <Row key={m.id}>
              <p className="font-medium">{m.name}</p>
              <p className="text-gray-400 mt-0.5">
                {m.scheduleLabel || 'No schedule'} · {m.active ? 'active' : 'inactive'}
              </p>
            </Row>
          ))
        ) : (
          <Empty label="No medications yet" />
        )}
      </Section>

      <Section title="Captures" count={counts.captures ?? 0}>
        {(data?.captures || []).length ? (
          data.captures.map((c) => (
            <Row key={c.id}>
              <p className="font-medium">
                {c.systolic}/{c.diastolic} mmHg
              </p>
              <p className="text-gray-400 mt-0.5">
                {c.source}
                {c.note ? ` · ${c.note}` : ''}
              </p>
              <p className="text-gray-400">{formatWhen(c.createdAt)}</p>
            </Row>
          ))
        ) : (
          <Empty label="No captures yet" />
        )}
      </Section>

      <Section title="Talk history" count={counts.chat ?? 0}>
        {(data?.chat || []).length ? (
          data.chat.slice(-30).map((m) => (
            <Row key={`${m.id}-${m.from}`}>
              <p className="text-gray-400 mb-0.5">{m.from === 'user' ? 'You' : 'Assistant'}</p>
              <p className="whitespace-pre-line">{m.text}</p>
            </Row>
          ))
        ) : (
          <Empty label="No chat messages yet" />
        )}
      </Section>

      <Section title="Appointments" count={counts.appointments ?? 0}>
        {(data?.appointments || []).length ? (
          data.appointments.map((a) => (
            <Row key={a.id}>
              <p className="font-medium">{a.doctor || 'Doctor TBD'}</p>
              <p className="text-gray-400 mt-0.5">{a.status}</p>
              {a.symptoms ? <p className="mt-1">{a.symptoms}</p> : null}
              <p className="text-gray-400 mt-0.5">{formatWhen(a.createdAt)}</p>
            </Row>
          ))
        ) : (
          <Empty label="No appointments yet" />
        )}
      </Section>
    </div>
  )
}

export default DataBrowser
