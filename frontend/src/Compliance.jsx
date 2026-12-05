import { useEffect, useState } from 'react'
import { Loader2, ShieldCheck } from 'lucide-react'
import { api } from './apiClient'

export default function Compliance() {
  const [bundle, setBundle] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ fullName: '', country: 'Guatemala', idType: 'national_id' })

  const refresh = async () => {
    try {
      const data = await api('/api/compliance')
      setBundle(data)
      if (data.compliance) {
        setForm((prev) => ({
          ...prev,
          fullName: data.compliance.fullName || prev.fullName,
          country: data.compliance.country || prev.country,
          idType: data.compliance.idType || prev.idType,
        }))
      }
    } catch (err) {
      setError(err?.message || 'Could not load compliance')
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  const post = async (body) => {
    setBusy(true)
    setError('')
    try {
      await api('/api/compliance', { method: 'POST', body: JSON.stringify(body) })
      await refresh()
    } catch (err) {
      setError(err?.message || 'Update failed')
    } finally {
      setBusy(false)
    }
  }

  const c = bundle?.compliance
  const posture = bundle?.posture
  const demoVerifyEnabled = Boolean(bundle?.demoVerifyEnabled)

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2">
        <ShieldCheck size={18} className="mt-0.5 text-teal-700 shrink-0" />
        <p className="text-sm text-gray-500">
          Q1 foundation scaffolding: KYC / AML intake, FinCEN readiness flag, and HIPAA /
          encryption acknowledgements. Not a formal certification.
        </p>
      </div>

      {c && (
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-gray-50 border border-gray-100 px-3 py-2">
            <p className="text-gray-400">KYC</p>
            <p className="font-semibold text-gray-900 capitalize">{c.kycStatus.replace('_', ' ')}</p>
          </div>
          <div className="rounded-xl bg-gray-50 border border-gray-100 px-3 py-2">
            <p className="text-gray-400">AML</p>
            <p className="font-semibold text-gray-900 capitalize">{c.amlStatus.replace('_', ' ')}</p>
          </div>
          <div className="rounded-xl bg-gray-50 border border-gray-100 px-3 py-2">
            <p className="text-gray-400">FinCEN scaffold</p>
            <p className="font-semibold text-gray-900">{c.fincenReady ? 'Ready' : 'Not set'}</p>
          </div>
          <div className="rounded-xl bg-gray-50 border border-gray-100 px-3 py-2">
            <p className="text-gray-400">HIPAA / encryption</p>
            <p className="font-semibold text-gray-900">
              {c.hipaaAck && c.encryptionAck ? 'Acked' : 'Pending'}
            </p>
          </div>
        </div>
      )}

      <div className="space-y-2 rounded-2xl border border-gray-200 px-3 py-3">
        <p className="text-sm font-semibold text-gray-900">Submit KYC demo</p>
        <input
          value={form.fullName}
          onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
          placeholder="Legal name"
          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={form.country}
            onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
            className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
          >
            <option>Guatemala</option>
            <option>El Salvador</option>
            <option>United States</option>
            <option>Canada</option>
          </select>
          <select
            value={form.idType}
            onChange={(e) => setForm((f) => ({ ...f, idType: e.target.value }))}
            className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
          >
            <option value="national_id">National ID</option>
            <option value="passport">Passport</option>
            <option value="driver_license">Driver license</option>
          </select>
        </div>
        <button
          type="button"
          disabled={busy || !form.fullName.trim()}
          onClick={() => post({ action: 'submit_kyc', ...form })}
          className="w-full rounded-full bg-teal-700 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Submit for review
        </button>
        {demoVerifyEnabled ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => post({ action: 'verify_demo' })}
            className="w-full rounded-full border border-teal-200 py-2 text-sm font-semibold text-teal-800 disabled:opacity-50"
          >
            Demo-verify KYC / AML (local only)
          </button>
        ) : (
          <p className="text-[11px] text-gray-500">
            Self-verify is disabled on the published host. Submit KYC for review; large remittances
            wait until compliance is cleared.
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => post({ hipaaAck: true })}
            className="flex-1 rounded-full border border-gray-200 py-2 text-xs font-semibold text-gray-700"
          >
            Ack HIPAA posture
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => post({ encryptionAck: true })}
            className="flex-1 rounded-full border border-gray-200 py-2 text-xs font-semibold text-gray-700"
          >
            Ack encryption
          </button>
        </div>
      </div>

      {posture?.note && <p className="text-[11px] text-gray-400">{posture.note}</p>}

      {bundle?.audit?.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-800 mb-2">Audit log</h2>
          <ul className="space-y-1.5">
            {bundle.audit.slice(0, 8).map((a) => (
              <li key={a.id} className="rounded-xl bg-gray-50 px-3 py-2 text-[11px] text-gray-600">
                <span className="font-semibold text-gray-800">{a.action}</span>
                {a.detail ? ` · ${a.detail}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
      {busy && (
        <p className="flex items-center gap-1 text-xs text-gray-400">
          <Loader2 size={12} className="animate-spin" /> Saving…
        </p>
      )}
    </div>
  )
}
