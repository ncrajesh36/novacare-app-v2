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

export default function Membership({ current = 'essential' }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-500">
        Flexible membership tiers from the NovaCare ecosystem plan. Selection is local for now —
        billing rails land with Q1 compliance work.
      </p>
      {TIERS.map((tier) => {
        const active = tier.id === current
        return (
          <div
            key={tier.id}
            className={`rounded-2xl border px-4 py-3 ${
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
              <p className="mt-2 text-[11px] font-semibold text-blue-700">Current demo tier</p>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
