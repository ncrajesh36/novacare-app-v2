import { useState } from 'react'
import { Home, Bell, Wallet as WalletIcon, Package, BadgeCheck } from 'lucide-react'
import AppShell from './AppShell'
import AlertList from './AlertList'
import Wallet from './Wallet'
import SponsorDashboard from './SponsorDashboard'
import Membership from './Membership'
import Pharmacy from './Pharmacy'

const TABS = [
  { key: 'dashboard', label: 'Home', icon: Home },
  { key: 'alerts', label: 'Alerts', icon: Bell },
  { key: 'wallet', label: 'Tokens', icon: WalletIcon },
  { key: 'pharmacy', label: 'Pharmacy', icon: Package },
  { key: 'plans', label: 'Plans', icon: BadgeCheck },
]

const ACTIVE = '#2563eb'

export default function SponsorApp({
  nativeShell,
  sampleData,
  reminders,
  alerts,
  balance,
  onTopup,
  onBalance,
  onSwitchRole,
}) {
  const [tab, setTab] = useState('dashboard')

  return (
    <AppShell
      nativeShell={nativeShell}
      sampleData={sampleData}
      headerHint="Sponsor"
      bottomNav={
        <div
          className={`flex items-center justify-around px-1 pt-2 border-t border-gray-100 ${
            nativeShell ? 'pb-3' : 'pb-6'
          }`}
        >
          {TABS.map((t) => {
            const Icon = t.icon
            const active = tab === t.key
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className="flex flex-col items-center gap-1 px-2 py-1"
              >
                <Icon size={20} color={active ? ACTIVE : '#9ca3af'} />
                <span className={`text-[10px] font-medium ${active ? 'text-gray-900' : 'text-gray-400'}`}>
                  {t.label}
                </span>
              </button>
            )
          })}
        </div>
      }
      footer={
        <div className="border-t border-gray-50 px-4 py-2 text-center">
          <button
            type="button"
            onClick={onSwitchRole}
            className="text-[10px] text-gray-400 underline-offset-2 hover:underline"
          >
            Switch role (demo)
          </button>
        </div>
      }
    >
      <div key={tab} className="p-6">
        {tab === 'dashboard' && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Sponsor overview</h1>
            <SponsorDashboard reminders={reminders} alerts={alerts} />
          </>
        )}
        {tab === 'alerts' && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Family alerts</h1>
            <AlertList alerts={alerts} />
          </>
        )}
        {tab === 'wallet' && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">HealthTokens</h1>
            <Wallet balance={balance} onTopup={onTopup} />
          </>
        )}
        {tab === 'pharmacy' && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Pharmacy</h1>
            <Pharmacy tokens={Math.round(balance)} onBalance={onBalance} />
          </>
        )}
        {tab === 'plans' && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Membership</h1>
            <Membership />
          </>
        )}
      </div>
    </AppShell>
  )
}
