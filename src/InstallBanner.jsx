import { useEffect, useState } from 'react'
import { Download, Share, X } from 'lucide-react'

function isStandalone() {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true ||
    document.referrer.includes('android-app://')
  )
}

function isIosSafari() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  const iOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const webkit = /WebKit/i.test(ua)
  const chromeIos = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua)
  return iOS && webkit && !chromeIos && !isStandalone()
}

const DISMISS_KEY = 'novacare-install-hint'

export default function InstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [mode, setMode] = useState(null) // 'android' | 'ios'
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (isStandalone()) return
    if (sessionStorage.getItem(DISMISS_KEY) === '1') return

    const onBeforeInstall = (event) => {
      event.preventDefault()
      setDeferredPrompt(event)
      setMode('android')
    }

    const onInstalled = () => {
      setDeferredPrompt(null)
      setMode(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)

    if (isIosSafari()) setMode('ios')

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!mode) return null

  const dismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, '1')
    setMode(null)
    setDeferredPrompt(null)
  }

  const installAndroid = async () => {
    if (!deferredPrompt) return
    setBusy(true)
    try {
      await deferredPrompt.prompt()
      await deferredPrompt.userChoice
    } finally {
      setDeferredPrompt(null)
      setBusy(false)
      setMode(null)
      sessionStorage.setItem(DISMISS_KEY, '1')
    }
  }

  return (
    <div className="mx-4 mb-2 rounded-2xl bg-teal-50 border border-teal-100 px-3 py-2 text-xs text-teal-900">
      <div className="flex items-start gap-2">
        {mode === 'ios' ? (
          <Share size={14} className="mt-0.5 shrink-0" />
        ) : (
          <Download size={14} className="mt-0.5 shrink-0" />
        )}
        <div className="flex-1 leading-snug">
          {mode === 'ios' ? (
            <p>
              Install on iPhone or iPad: tap <span className="font-semibold">Share</span>, then{' '}
              <span className="font-semibold">Add to Home Screen</span>.
            </p>
          ) : (
            <p>
              Install NovaCare on this device for a full-screen Android / Chrome app experience.
            </p>
          )}
          {mode === 'android' && deferredPrompt && (
            <button
              type="button"
              onClick={installAndroid}
              disabled={busy}
              className="mt-2 rounded-full bg-teal-700 px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-60"
            >
              {busy ? 'Opening…' : 'Install app'}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install tip"
          className="shrink-0 text-teal-700"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
