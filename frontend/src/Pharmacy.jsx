import { Package, Truck } from 'lucide-react'

const ORDERS = [
  {
    id: 'rx-1',
    title: 'Losartan 50mg',
    status: 'Ready for HealthToken checkout',
    country: 'Guatemala',
  },
  {
    id: 'rx-2',
    title: 'Metformin 500mg',
    status: 'Awaiting sponsor funding',
    country: 'El Salvador',
  },
]

export default function Pharmacy({ tokens = 0 }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-500">
        Embedded pharmacy channel — prescriptions route to allied B2B pharmacies for home delivery.
        Fulfillment will sync into adherence logs when pharmacy APIs connect.
      </p>

      <div className="rounded-2xl bg-teal-50 border border-teal-100 px-4 py-3 text-sm text-teal-900">
        Available HealthTokens: <span className="font-semibold">{tokens}</span>
      </div>

      <ul className="space-y-2">
        {ORDERS.map((order) => (
          <li
            key={order.id}
            className="rounded-2xl border border-gray-200 px-3 py-3 flex items-start gap-3"
          >
            <Package size={18} className="mt-0.5 text-teal-700 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900">{order.title}</p>
              <p className="text-xs text-gray-500 mt-0.5">{order.country}</p>
              <p className="text-xs text-teal-700 mt-1 flex items-center gap-1">
                <Truck size={12} /> {order.status}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
