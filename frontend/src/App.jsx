import { useEffect, useRef, useState } from 'react'
import PatientApp from './PatientApp'
import SponsorApp from './SponsorApp'
import RoleGate from './RoleGate'
import { api } from './apiClient'
import { clearPersistedRole, persistRole, readInitialRole } from './roleStorage'

const FALLBACK_REMINDERS = [
  { id: 1, label: 'Morning pills (hypertension)', done: true },
  { id: 2, label: 'Check blood pressure', done: false },
  { id: 3, label: 'Evening pills (diabetes)', done: false },
]

const FALLBACK_ALERTS = [
  { id: 1, text: 'Patient confirmed: Morning pills (hypertension)', time: '7:04 AM' },
]

function useNativeShell() {
  const [native, setNative] = useState(false)
  useEffect(() => {
    const check = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true
      const narrow = window.matchMedia('(max-width: 480px)').matches
      setNative(standalone || narrow)
    }
    check()
    const mq = window.matchMedia('(max-width: 480px)')
    mq.addEventListener('change', check)
    return () => mq.removeEventListener('change', check)
  }, [])
  return native
}

function App() {
  const [role, setRole] = useState(() => readInitialRole())
  const [reminders, setReminders] = useState(FALLBACK_REMINDERS)
  const [alerts, setAlerts] = useState(FALLBACK_ALERTS)
  const [balance, setBalance] = useState(84.5)
  const [sampleData, setSampleData] = useState(true)
  const [ready, setReady] = useState(false)
  const persistTimer = useRef(null)
  const skipNextPersist = useRef(true)
  const nativeShell = useNativeShell()

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const state = await api('/api/state')
        if (cancelled) return
        setReminders(state.reminders || FALLBACK_REMINDERS)
        setAlerts(state.alerts || FALLBACK_ALERTS)
        setBalance(typeof state.balance === 'number' ? state.balance : 84.5)
        setSampleData(Boolean(state.sampleData))
      } catch {
        if (!cancelled) setSampleData(true)
      } finally {
        if (!cancelled) {
          skipNextPersist.current = true
          setReady(true)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    if (skipNextPersist.current) {
      skipNextPersist.current = false
      return
    }
    clearTimeout(persistTimer.current)
    persistTimer.current = setTimeout(async () => {
      try {
        const state = await api('/api/state', {
          method: 'PUT',
          body: JSON.stringify({ reminders, alerts, balance }),
        })
        setSampleData(Boolean(state.sampleData))
      } catch {
        // Keep UI usable offline; next successful sync will save.
      }
    }, 300)
    return () => clearTimeout(persistTimer.current)
  }, [reminders, alerts, balance, ready])

  const chooseRole = (next) => {
    persistRole(next)
    setRole(next)
  }

  const switchRoleDemo = () => {
    clearPersistedRole()
    setRole(null)
  }

  const pushAlert = (text) => {
    setAlerts((prev) => [{ id: Date.now(), text, time: 'just now' }, ...prev].slice(0, 100))
  }

  const toggleReminder = (id) => {
    setReminders((prev) => {
      const reminder = prev.find((r) => r.id === id)
      const next = prev.map((r) => (r.id === id ? { ...r, done: !r.done } : r))
      if (reminder && !reminder.done) {
        queueMicrotask(() => pushAlert(`Patient confirmed: ${reminder.label}`))
      }
      return next
    })
  }

  const topUp = (amount, nextBalance, opts = {}) => {
    if (typeof nextBalance === 'number') {
      setBalance(nextBalance)
    } else if (amount > 0) {
      setBalance((prev) => prev + amount)
    }
    if (!opts.silent && amount > 0) {
      pushAlert(`Sponsor funded $${amount} → HealthTokens`)
    }
  }

  if (!role) {
    return (
      <RoleGate
        nativeShell={nativeShell}
        sampleData={sampleData}
        onChoose={chooseRole}
      />
    )
  }

  if (role === 'patient') {
    return (
      <PatientApp
        nativeShell={nativeShell}
        sampleData={sampleData}
        reminders={reminders}
        onToggleReminder={toggleReminder}
        onBooked={pushAlert}
        onCaptured={pushAlert}
        onSwitchRole={switchRoleDemo}
      />
    )
  }

  return (
    <SponsorApp
      nativeShell={nativeShell}
      sampleData={sampleData}
      reminders={reminders}
      alerts={alerts}
      balance={balance}
      onTopup={topUp}
      onBalance={(next) => setBalance(next)}
      onSwitchRole={switchRoleDemo}
    />
  )
}

export default App
