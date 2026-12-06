import { HeartPulse, Users } from 'lucide-react'
import AppShell from './AppShell'

/**
 * First-run chooser — Patient vs Sponsor (family caretaker).
 * Matches the ecosystem deck binomial: two people, not one toggle.
 */
export default function RoleGate({ nativeShell, sampleData, onChoose }) {
  return (
    <AppShell nativeShell={nativeShell} sampleData={sampleData} headerHint="Welcome">
      <div className="flex h-full flex-col justify-center p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Who is using NovaCare?</h1>
          <p className="mt-2 text-sm text-gray-500">
            Patient–Sponsor binomial for NCD adherence in Central America. Choose once — we will
            remember on this device.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChoose('patient')}
          className="w-full rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-left"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white">
              <HeartPulse size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">I am the patient</p>
              <p className="mt-1 text-xs text-gray-600">
                Reminders, capture, find a doctor, care suite, and talk — share adherence with your
                overseas family sponsor.
              </p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChoose('sponsor')}
          className="w-full rounded-2xl border border-blue-200 bg-blue-50 px-4 py-4 text-left"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white">
              <Users size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">I am the sponsor / caretaker</p>
              <p className="mt-1 text-xs text-gray-600">
                Linked adherence, alerts, HealthTokens, pharmacy, and membership plans for family in
                Guatemala or El Salvador.
              </p>
            </div>
          </div>
        </button>
      </div>
    </AppShell>
  )
}
