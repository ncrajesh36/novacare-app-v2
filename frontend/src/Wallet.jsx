import { useEffect, useState } from 'react'
import { ArrowUpRight, Coins, Loader2, Landmark } from 'lucide-react'
import { api } from './apiClient'

const CORRIDORS = [
  { id: 'US→GT', label: 'US → Guatemala' },
  { id: 'US→SV', label: 'US → El Salvador' },
  { id: 'CA→GT', label: 'Canada → Guatemala' },
  { id: 'CA→SV', label: 'Canada → El Salvador' },
]

const ADVANCEABLE = new Set(['awaiting_payment', 'compliance_hold', 'initiated', 'compliance_check', 'funded'])

function statusLabel(status) {
  return String(status || '').replaceAll('_', ' ')
}

function Wallet({ balance, onTopup }) {
  const [showPicker, setShowPicker] = useState(false)
  const [amount, setAmount] = useState(50)
  const [corridor, setCorridor] = useState('US→GT')
  const [busy, setBusy] = useState(false)
  const [ledger, setLedger] = useState([])
  const [transfers, setTransfers] = useState([])
  const [kycThreshold, setKycThreshold] = useState(100)
  const [tokens, setTokens] = useState(Math.round(balance))
  const [error, setError] = useState('')

  const refresh = async () => {
    try {
      const data = await api('/api/tokens')
      setTokens(data.tokens ?? Math.round(data.balance || 0))
      setLedger(data.ledger || [])
      setTransfers(data.remittances || [])
      if (typeof data.kycThresholdUsd === 'number') setKycThreshold(data.kycThresholdUsd)
      if (typeof data.balance === 'number') onTopup?.(0, data.balance, { silent: true })
    } catch {
      setTokens(Math.round(balance))
    }
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [balance])

  const startRemit = async () => {
    setBusy(true)
    setError('')
    try {
      const data = await api('/api/remittance', {
        method: 'POST',
        body: JSON.stringify({ usdAmount: amount, corridor }),
      })
      setTransfers((prev) => [data.transfer, ...prev].slice(0, 12))
      setShowPicker(false)
    } catch (err) {
      setError(err?.message || 'Remittance failed')
    } finally {
      setBusy(false)
    }
  }

  const advance = async (transferId) => {
    setBusy(true)
    setError('')
    try {
      const data = await api('/api/remittance', {
        method: 'POST',
        body: JSON.stringify({ action: 'advance', transferId }),
      })
      setTransfers((prev) =>
        prev.map((t) => (t.id === data.transfer.id ? data.transfer : t)).slice(0, 12),
      )
      if (typeof data.balance === 'number') {
        setTokens(data.tokens ?? Math.round(data.balance))
        onTopup?.(0, data.balance, { silent: true })
      }
      await refresh()
    } catch (err) {
      setError(err?.message || 'Could not advance transfer')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-sm space-y-3">
      <p className="text-sm text-gray-500">
        Remittance rails track USD corridors and KYC/AML — HealthTokens are only credited after a
        licensed payment provider settles. This app never mints tokens from a client settle action.
      </p>

      <div className="p-5 rounded-2xl bg-teal-900 text-white">
        <p className="text-xs text-teal-200 flex items-center gap-1">
          <Coins size={12} /> HealthTokens
        </p>
        <p className="text-3xl font-bold mt-1">{Number(tokens).toLocaleString()}</p>
        <p className="text-xs text-teal-200 mt-2">
          Balance updates only from verified settlement — not from advancing the rail
        </p>
      </div>

      {!showPicker ? (
        <button
          type="button"
          onClick={() => setShowPicker(true)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-blue-500 text-white font-semibold text-sm"
        >
          <ArrowUpRight size={16} />
          Start USD remittance
        </button>
      ) : (
        <div className="p-4 rounded-2xl border border-gray-200 space-y-3">
          <p className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <Landmark size={14} className="text-blue-600" /> Remittance corridor
          </p>
          <select
            value={corridor}
            onChange={(e) => setCorridor(e.target.value)}
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
          >
            {CORRIDORS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-4 gap-2">
            {[25, 50, 100, 200].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setAmount(v)}
                className={`py-2 rounded-full text-xs font-semibold ${
                  amount === v ? 'bg-blue-500 text-white' : 'bg-blue-50 text-blue-600'
                }`}
              >
                ${v}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500">
            ${amount} USD intent queued for a payment provider (no immediate token credit).
            {amount >= kycThreshold
              ? ` Transfers ≥ $${kycThreshold} require KYC/AML (Plans → Compliance).`
              : ''}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={startRemit}
            className="w-full py-3 rounded-full bg-blue-500 text-white font-semibold text-sm disabled:opacity-60"
          >
            {busy ? 'Starting…' : `Initiate $${amount} transfer`}
          </button>
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      {transfers.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-800 mb-2">Remittance pipeline</h2>
          <ul className="space-y-2">
            {transfers.slice(0, 6).map((t) => {
              const canAdvance = ADVANCEABLE.has(t.status)
              return (
                <li
                  key={t.id}
                  className="rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 text-xs text-gray-600"
                >
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-gray-900">
                      ${Number(t.usdAmount).toFixed(0)} · {t.corridor}
                    </span>
                    <span className="capitalize">{statusLabel(t.status)}</span>
                  </div>
                  {t.status === 'queued_for_provider' ? (
                    <p className="mt-1 text-amber-800">
                      Queued for payment provider — tokens credit only after settlement webhook
                    </p>
                  ) : t.status === 'settled' ? (
                    <p className="mt-1 text-emerald-700">Settled by payment provider</p>
                  ) : canAdvance ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => advance(t.id)}
                      className="mt-2 text-blue-700 font-semibold"
                    >
                      Advance compliance →
                    </button>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {ledger.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-800 mb-2">Ledger</h2>
          <ul className="space-y-1">
            {ledger.slice(0, 5).map((row) => (
              <li
                key={row.id}
                className="rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 text-xs text-gray-600 flex justify-between gap-2"
              >
                <span>{row.reason || row.direction}</span>
                <span className={row.direction === 'credit' ? 'text-emerald-700' : 'text-amber-700'}>
                  {row.direction === 'credit' ? '+' : '-'}
                  {Number(row.amount).toFixed(0)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {busy && (
        <p className="flex items-center gap-1 text-xs text-gray-400">
          <Loader2 size={12} className="animate-spin" /> Updating remittance…
        </p>
      )}
    </div>
  )
}

export default Wallet
