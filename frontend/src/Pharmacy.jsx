import { useEffect, useState } from 'react'
import { Package, Truck, Loader2 } from 'lucide-react'
import { api } from './apiClient'

const FALLBACK_CATALOG = [
  { medication: 'Losartan 50mg', country: 'Guatemala', tokensCost: 25 },
  { medication: 'Metformin 500mg', country: 'El Salvador', tokensCost: 20 },
  { medication: 'Amlodipine 5mg', country: 'Guatemala', tokensCost: 18 },
]

export default function Pharmacy({ tokens = 0, onBalance }) {
  const [orders, setOrders] = useState([])
  const [catalog, setCatalog] = useState(FALLBACK_CATALOG)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [tokenBalance, setTokenBalance] = useState(tokens)

  const refresh = async () => {
    try {
      const [pharm, tok] = await Promise.all([api('/api/pharmacy'), api('/api/tokens')])
      setOrders(pharm.orders || [])
      if (Array.isArray(pharm.catalog) && pharm.catalog.length) {
        setCatalog(pharm.catalog)
      }
      setTokenBalance(tok.tokens ?? Math.round(tok.balance || 0))
      if (typeof tok.balance === 'number') onBalance?.(tok.balance)
    } catch {
      // keep local
    }
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokens])

  const order = async (item) => {
    setBusy(true)
    setError('')
    try {
      // Server prices from catalog — never send tokensCost from the client.
      const data = await api('/api/pharmacy', {
        method: 'POST',
        body: JSON.stringify({ medication: item.medication }),
      })
      setOrders((prev) => [data.order, ...prev])
      await refresh()
    } catch (err) {
      setError(err?.message || 'Order failed')
    } finally {
      setBusy(false)
    }
  }

  const advance = async (orderId) => {
    setBusy(true)
    setError('')
    try {
      await api('/api/pharmacy', {
        method: 'POST',
        body: JSON.stringify({ action: 'advance', orderId }),
      })
      await refresh()
    } catch (err) {
      setError(err?.message || 'Could not advance order')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-500">
        Embedded pharmacy channel — catalog prices are set by the server. Orders debit HealthTokens
        at catalog cost, then advance fulfillment until delivery logs into patient adherence /
        sponsor escalations.
      </p>

      <div className="rounded-2xl bg-teal-50 border border-teal-100 px-4 py-3 text-sm text-teal-900">
        Available HealthTokens: <span className="font-semibold">{tokenBalance}</span>
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-gray-800">Request fulfillment</h2>
        {catalog.map((item) => (
          <button
            key={item.medication}
            type="button"
            disabled={busy || tokenBalance < Number(item.tokensCost || 0)}
            onClick={() => order(item)}
            className="w-full rounded-2xl border border-gray-200 px-3 py-3 text-left disabled:opacity-60"
          >
            <div className="flex items-start gap-3">
              <Package size={18} className="mt-0.5 text-teal-700 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">{item.medication}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {item.country} · {item.tokensCost} tokens
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
      {busy && (
        <p className="flex items-center gap-1 text-xs text-gray-400">
          <Loader2 size={12} className="animate-spin" /> Updating pharmacy…
        </p>
      )}

      {orders.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-800 mb-2">Orders</h2>
          <ul className="space-y-2">
            {orders.slice(0, 8).map((o) => {
              const status = o.status
              const canAdvance = ['requested', 'funded', 'shipped'].includes(status)
              return (
                <li
                  key={o.id}
                  className="rounded-2xl border border-gray-200 px-3 py-3 flex items-start gap-3"
                >
                  <Truck size={16} className="mt-0.5 text-teal-700 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900">{o.medication}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {o.country} · {status} · {Number(o.tokens_cost ?? o.tokensCost ?? 0)} tokens
                    </p>
                    {status === 'delivered' ? (
                      <p className="text-[11px] text-emerald-700 mt-1">
                        Logged to adherence / sponsor feed
                      </p>
                    ) : null}
                    {canAdvance ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => advance(o.id)}
                        className="mt-2 text-xs font-semibold text-teal-700"
                      >
                        Advance fulfillment →
                      </button>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
