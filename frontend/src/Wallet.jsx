import { useEffect, useState } from 'react'
import { ArrowUpRight, Coins, Loader2 } from 'lucide-react'
import { api } from './apiClient'

function Wallet({ balance, onTopup }) {
  const [showPicker, setShowPicker] = useState(false)
  const [amount, setAmount] = useState(50)
  const [busy, setBusy] = useState(false)
  const [ledger, setLedger] = useState([])
  const [tokens, setTokens] = useState(Math.round(balance))
  const [error, setError] = useState('')

  const refresh = async () => {
    try {
      const data = await api('/api/tokens')
      setTokens(data.tokens ?? Math.round(data.balance || 0))
      setLedger(data.ledger || [])
      if (typeof data.balance === 'number') onTopup?.(0, data.balance, { silent: true })
    } catch {
      setTokens(Math.round(balance))
    }
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [balance])

  const confirm = async () => {
    setBusy(true)
    setError('')
    try {
      const data = await api('/api/tokens', {
        method: 'POST',
        body: JSON.stringify({ amount, reason: 'sponsor_usd_funding' }),
      })
      setTokens(data.tokens)
      setLedger((prev) => [data.entry, ...prev].slice(0, 20))
      onTopup?.(amount, data.balance)
      setShowPicker(false)
    } catch (err) {
      setError(err?.message || 'Funding failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-sm space-y-3">
      <p className="text-sm text-gray-500">
        Sponsors fund care in USD. NovaCare posts credits to the HealthToken ledger for pharmacy
        fulfillment — no cash handoffs.
      </p>

      <div className="p-5 rounded-2xl bg-teal-900 text-white">
        <p className="text-xs text-teal-200 flex items-center gap-1">
          <Coins size={12} /> HealthTokens
        </p>
        <p className="text-3xl font-bold mt-1">{Number(tokens).toLocaleString()}</p>
        <p className="text-xs text-teal-200 mt-2">Ledger balance synced from sponsor funding</p>
      </div>

      {!showPicker ? (
        <button
          type="button"
          onClick={() => setShowPicker(true)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-blue-500 text-white font-semibold text-sm"
        >
          <ArrowUpRight size={16} />
          Fund with USD
        </button>
      ) : (
        <div className="p-4 rounded-2xl border border-gray-200">
          <p className="text-sm font-semibold text-gray-900 mb-3">Sponsor top-up</p>
          <div className="grid grid-cols-4 gap-2 mb-4">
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
          <p className="text-xs text-gray-500 mb-3">
            ${amount} USD → {amount} HealthTokens for GT / SV pharmacy fulfillment.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={confirm}
            className="w-full py-3 rounded-full bg-blue-500 text-white font-semibold text-sm disabled:opacity-60"
          >
            {busy ? 'Posting…' : `Confirm $${amount}`}
          </button>
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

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
          <Loader2 size={12} className="animate-spin" /> Updating ledger…
        </p>
      )}
    </div>
  )
}

export default Wallet
