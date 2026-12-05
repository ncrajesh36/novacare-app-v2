import { useState } from 'react'
import { Camera, Mic, Loader2, CheckCircle2, FileText } from 'lucide-react'
import { api } from './apiClient'

const MODES = [
  {
    id: 'ocr-bp',
    title: 'Photo · Blood pressure',
    blurb: 'Point at a cuff screen. Demo OCR extracts systolic/diastolic.',
    icon: Camera,
    kind: 'bp',
  },
  {
    id: 'ocr-glucose',
    title: 'Photo · Glucometer',
    blurb: 'Point at a glucose meter. Demo OCR extracts the reading.',
    icon: Camera,
    kind: 'glucose',
  },
  {
    id: 'ocr-rx',
    title: 'Photo · Prescription',
    blurb: 'Capture a prescription for pharmacy routing (demo extract).',
    icon: FileText,
    kind: 'prescription',
  },
  {
    id: 'voice',
    title: 'Voice note',
    blurb: 'Dictate dose confirmation, mood, or symptoms. Demo NLP parses it.',
    icon: Mic,
    kind: 'voice',
  },
]

function Capture({ onCaptured }) {
  const [mode, setMode] = useState(null)
  const [stage, setStage] = useState('idle') // idle | working | done
  const [result, setResult] = useState(null)
  const [voiceText, setVoiceText] = useState('')

  const runCapture = async (selected) => {
    setMode(selected)
    setStage('working')
    await new Promise((r) => setTimeout(r, 900))

    let payload = { kind: selected.kind, source: `demo-${selected.id}` }
    let summary = ''

    if (selected.kind === 'bp') {
      const systolic = 118 + Math.floor(Math.random() * 20)
      const diastolic = 74 + Math.floor(Math.random() * 12)
      payload = { ...payload, systolic, diastolic, note: 'OCR demo · BP monitor' }
      summary = `OCR BP logged: ${systolic}/${diastolic} mmHg`
    } else if (selected.kind === 'glucose') {
      const glucose = Number((95 + Math.random() * 40).toFixed(1))
      payload = { ...payload, glucose, note: 'OCR demo · glucometer' }
      summary = `OCR glucose logged: ${glucose} mg/dL`
    } else if (selected.kind === 'prescription') {
      payload = {
        ...payload,
        note: 'Rx demo · Losartan 50mg daily · refill via HealthTokens pharmacy',
      }
      summary = 'Prescription photo captured for pharmacy routing'
    } else {
      const text =
        voiceText.trim() ||
        'Tome la pastilla de la mañana. Me siento bien. Sin mareos.'
      payload = {
        ...payload,
        note: `Voice NLP demo · ${text}`.slice(0, 240),
      }
      summary = 'Voice note parsed for adherence confirmation'
    }

    try {
      await api('/api/captures', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    } catch {
      // Keep local demo UX if API is offline.
    }

    setResult({ summary, payload })
    setStage('done')
    onCaptured?.(summary)
  }

  const reset = () => {
    setStage('idle')
    setMode(null)
    setResult(null)
    setVoiceText('')
  }

  return (
    <div className="max-w-sm space-y-3">
      <p className="text-sm text-gray-500">
        Frictionless capture for elders — photo OCR and voice NLP (demo engines until live AI
        connects).
      </p>

      {stage === 'idle' && (
        <div className="space-y-2">
          {MODES.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => (item.kind === 'voice' ? setMode(item) : runCapture(item))}
                className="w-full flex items-start gap-3 p-4 rounded-2xl bg-teal-50 border border-teal-100 text-left"
              >
                <Icon size={22} className="mt-0.5 text-teal-700 shrink-0" />
                <span>
                  <span className="block font-semibold text-teal-800 text-sm">{item.title}</span>
                  <span className="block text-xs text-teal-700/80 mt-0.5">{item.blurb}</span>
                </span>
              </button>
            )
          })}

          {mode?.kind === 'voice' && (
            <div className="rounded-2xl border border-teal-100 bg-white p-3 space-y-2">
              <textarea
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                rows={3}
                maxLength={200}
                placeholder="Dictate or type: dose taken, mood, symptoms…"
                className="w-full text-sm outline-none resize-none"
              />
              <button
                type="button"
                onClick={() => runCapture(mode)}
                className="w-full py-2 rounded-full bg-teal-700 text-white text-sm font-semibold"
              >
                Parse voice note
              </button>
            </div>
          )}
        </div>
      )}

      {stage === 'working' && (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
          <Loader2 size={28} className="animate-spin text-teal-700" />
          <p className="text-sm text-gray-500">
            {mode?.kind === 'voice' ? 'Running demo NLP…' : 'Running demo OCR…'}
          </p>
        </div>
      )}

      {stage === 'done' && result && (
        <div className="p-5 rounded-2xl bg-teal-50 border border-teal-100">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 size={18} className="text-teal-700" />
            <span className="text-sm font-semibold text-teal-700">Captured</span>
          </div>
          <p className="text-sm text-gray-800">{result.summary}</p>
          {result.payload.note ? (
            <p className="text-xs text-gray-500 mt-2">{result.payload.note}</p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            className="mt-4 w-full py-2 rounded-full bg-teal-600 text-white text-sm font-semibold"
          >
            Done
          </button>
        </div>
      )}
    </div>
  )
}

export default Capture
