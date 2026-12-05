import { useEffect, useState } from 'react'
import { Loader2, Wifi } from 'lucide-react'
import { api } from './apiClient'
import Compliance from './Compliance'
import CareSuite from './CareSuite'

const TIERS = [
  {
    id: 'essential',
    name: 'Essential',
    price: 'Free',
    points: ['Basic HealthTokens wallet', 'Manual / OCR demo capture', 'Standard adherence alarms'],
  },
  {
    id: 'core',
    name: 'Core Plan',
    price: '$11.99/mo',
    points: ['Proactive monitoring', 'Family escalation triggers', 'eSIM connectivity path'],
  },
  {
    id: 'total',
    name: 'Total Core',
    price: '$19.99/mo',
    points: ['Conversational AI psychology module', 'Fast-track telehealth access'],
  },
  {
    id: 'family',
    name: 'Family Core',
    price: '$29.99/mo',
    points: ['Up to 3 beneficiaries', 'Dedicated live Care Concierge'],
  },
]

export default function Membership() {
  const [membership, setMembership] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [section, setSection] = useState('plans')

  const refresh = async () => {
    try {
      const data = await api('/api/membership')
      setMembership(data.membership)
    } catch (err) {
      setError(err?.message || 'Could not load membership')
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  const selectTier = async (tier) => {
    setBusy(true)
    setError('')
    try {
      const data = await api('/api/membership', {
        method: 'POST',
        body: JSON.stringify({ tier }),
      })
      setMembership(data.membership)
    } catch (err) {
      setError(err?.message || 'Could not update plan')
    } finally {
      setBusy(false)
    }
  }

  const current = membership?.tier || 'essential'

  return (
    <div className="space-y-3">
      <div className="flex rounded-full bg-gray-100 p-1 text-xs font-semibold">
        {[
          { key: 'plans', label: 'Plans' },
          { key: 'compliance', label: 'Compliance' },
          { key: 'care', label: 'Care' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSection(t.key)}
            className={`flex-1 py-1.5 rounded-full ${
              section === t.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {section === 'plans' && (
        <>
          <p className="text-sm text-gray-500">
            Flexible membership from the NovaCare ecosystem deck. Total / Family Core need HIPAA +
            encryption acknowledgements and a submitted KYC profile under Compliance.
          </p>

          {membership?.esimEnabled && (
            <div className="flex items-center gap-2 rounded-2xl border border-teal-100 bg-teal-50 px-3 py-2 text-xs text-teal-900">
              <Wifi size={14} />
              eSIM connectivity path enabled for Core+ pilots in GT / SV.
            </div>
          )}

          {membership && (
            <p className="text-xs text-gray-500">
              Max beneficiaries on this plan:{' '}
              <span className="font-semibold text-gray-800">{membership.maxBeneficiaries}</span>
            </p>
          )}

          {TIERS.map((tier) => {
            const active = tier.id === current
            return (
              <button
                key={tier.id}
                type="button"
                disabled={busy}
                onClick={() => selectTier(tier.id)}
                className={`w-full text-left rounded-2xl border px-4 py-3 disabled:opacity-60 ${
                  active ? 'border-blue-400 bg-blue-50' : 'border-gray-200 bg-white'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-semibold text-gray-900 text-sm">{tier.name}</h2>
                  <span className="text-xs font-semibold text-blue-700">{tier.price}</span>
                </div>
                <ul className="mt-2 space-y-1">
                  {tier.points.map((p) => (
                    <li key={p} className="text-xs text-gray-600">
                      · {p}
                    </li>
                  ))}
                </ul>
                {active ? (
                  <p className="mt-2 text-[11px] font-semibold text-blue-700">Current plan</p>
                ) : (
                  <p className="mt-2 text-[11px] text-gray-400">Tap to select</p>
                )}
              </button>
            )
          })}
        </>
      )}

      {section === 'compliance' && <Compliance />}
      {section === 'care' && <CareSuite role="sponsor" />}

      {error && <p className="text-xs text-red-600">{error}</p>}
      {busy && (
        <p className="flex items-center gap-1 text-xs text-gray-400">
          <Loader2 size={12} className="animate-spin" /> Updating plan…
        </p>
      )}
    </div>
  )
}
