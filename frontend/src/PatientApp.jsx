import { useState } from 'react'
import { Home, Camera, Bell, MessageCircle, HeartPulse, Stethoscope } from 'lucide-react'
import AppShell from './AppShell'
import ReminderList from './ReminderList'
import Capture from './Capture'
import Chat from './Chat'
import CareSuite from './CareSuite'
import FindDoctor from './FindDoctor'
import BinomialLink from './BinomialLink'

const TABS = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'capture', label: 'Capture', icon: Camera },
  { key: 'doctors', label: 'Doctors', icon: Stethoscope },
  { key: 'care', label: 'Care', icon: HeartPulse },
  { key: 'reminders', label: 'Reminders', icon: Bell },
  { key: 'chat', label: 'Talk', icon: MessageCircle },
]

const ACTIVE = '#d97706'

export default function PatientApp({
  nativeShell,
  sampleData,
  reminders,
  onToggleReminder,
  onBooked,
  onCaptured,
  onSwitchRole,
}) {
  const [tab, setTab] = useState('home')

  return (
    <AppShell
      nativeShell={nativeShell}
      sampleData={sampleData}
      headerHint="Patient"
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
        {tab === 'home' && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Today&apos;s adherence</h1>
            <p className="text-sm text-gray-500 mb-4">
              Hypertension &amp; diabetes reminders — confirmed doses sync to your overseas sponsor.
            </p>
            <div className="mb-4">
              <BinomialLink role="patient" />
            </div>
            <ReminderList reminders={reminders} onToggle={onToggleReminder} />
          </>
        )}
        {tab === 'doctors' && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Find a doctor</h1>
            <FindDoctor onBooked={onBooked} />
          </>
        )}
        {tab === 'capture' && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Frictionless capture</h1>
            <Capture onCaptured={onCaptured} />
          </>
        )}
        {tab === 'reminders' && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">All reminders</h1>
            <ReminderList reminders={reminders} onToggle={onToggleReminder} />
          </>
        )}
        {tab === 'care' && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Care suite</h1>
            <p className="text-sm text-gray-500 mb-4">
              Telehealth, psychology y laboratorios — piloto GT / SV.
            </p>
            <CareSuite role="patient" />
          </>
        )}
        {tab === 'chat' && (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Talk to us</h1>
            <Chat />
          </>
        )}
      </div>
    </AppShell>
  )
}
