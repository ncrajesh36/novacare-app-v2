import { useEffect, useRef, useState } from 'react'
import { Camera, Mic, Loader2, CheckCircle2, FileText, Square } from 'lucide-react'
import { createWorker } from 'tesseract.js'
import { api } from './apiClient'

const MODES = [
  {
    id: 'ocr-bp',
    title: 'Photo · Blood pressure',
    blurb: 'Take/upload a cuff photo. On-device OCR + clinical parse.',
    icon: Camera,
    kind: 'bp',
  },
  {
    id: 'ocr-glucose',
    title: 'Photo · Glucometer',
    blurb: 'Take/upload a meter photo. On-device OCR + clinical parse.',
    icon: Camera,
    kind: 'glucose',
  },
  {
    id: 'ocr-rx',
    title: 'Photo · Prescription',
    blurb: 'Photograph a prescription for pharmacy routing.',
    icon: FileText,
    kind: 'prescription',
  },
  {
    id: 'voice',
    title: 'Voice note (ES)',
    blurb: 'Speak in Spanish — dose, mood, symptoms. Web Speech + NLP parse.',
    icon: Mic,
    kind: 'voice',
  },
]

const SPEECH_LANGS = ['es-GT', 'es-SV', 'es-MX', 'es-ES', 'en-US']

async function ocrImage(file) {
  const worker = await createWorker('eng+spa')
  try {
    const {
      data: { text },
    } = await worker.recognize(file)
    return String(text || '').trim()
  } finally {
    await worker.terminate()
  }
}

function Capture({ onCaptured }) {
  const [mode, setMode] = useState(null)
  const [stage, setStage] = useState('idle') // idle | working | done
  const [result, setResult] = useState(null)
  const [voiceText, setVoiceText] = useState('')
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const recognitionRef = useRef(null)

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop?.()
      } catch {
        // ignore
      }
    }
  }, [])

  const saveCapture = async (payload, summary) => {
    try {
      await api('/api/captures', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    } catch {
      // Keep local UX if API offline.
    }
    setResult({ summary, payload })
    setStage('done')
    onCaptured?.(summary)
  }

  const runPhoto = async (file, selected) => {
    setStage('working')
    setError('')
    try {
      const text = await ocrImage(file)
      if (!text) throw new Error('OCR found no text — try a clearer photo')

      const parsed = await api('/api/parse', {
        method: 'POST',
        body: JSON.stringify({ kind: selected.kind, text }),
      })

      if (selected.kind === 'bp') {
        const { systolic, diastolic } = parsed.result
        await saveCapture(
          {
            kind: 'bp',
            systolic,
            diastolic,
            source: 'ocr-tesseract',
            note: `OCR · ${text.replace(/\s+/g, ' ').slice(0, 160)}`,
          },
          `OCR BP: ${systolic}/${diastolic} mmHg`,
        )
      } else if (selected.kind === 'glucose') {
        const { glucose } = parsed.result
        await saveCapture(
          {
            kind: 'glucose',
            glucose,
            source: 'ocr-tesseract',
            note: `OCR · ${text.replace(/\s+/g, ' ').slice(0, 160)}`,
          },
          `OCR glucose: ${glucose} mg/dL`,
        )
      } else {
        await saveCapture(
          {
            kind: 'prescription',
            source: 'ocr-tesseract',
            note: parsed.result.summary || text.slice(0, 240),
          },
          `Rx OCR: ${parsed.result.summary || 'prescription captured'}`,
        )
      }
    } catch (err) {
      setError(err?.message || 'OCR/parse failed')
      setStage('idle')
      setMode(null)
    }
  }

  const onFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !mode) return
    await runPhoto(file, mode)
  }

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setError('Speech recognition not supported in this browser — type the note instead.')
      return
    }
    const recognition = new SpeechRecognition()
    recognitionRef.current = recognition
    recognition.lang = SPEECH_LANGS[0]
    recognition.interimResults = true
    recognition.continuous = false
    recognition.onresult = (event) => {
      let transcript = ''
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript
      }
      setVoiceText((prev) => (transcript || prev).trim())
    }
    recognition.onerror = () => {
      setListening(false)
      setError('Could not capture speech — check mic permission or type the note.')
    }
    recognition.onend = () => setListening(false)
    setListening(true)
    setError('')
    recognition.start()
  }

  const stopListening = () => {
    try {
      recognitionRef.current?.stop?.()
    } catch {
      // ignore
    }
    setListening(false)
  }

  const submitVoice = async () => {
    const text = voiceText.trim()
    if (!text) {
      setError('Add a voice transcript first')
      return
    }
    setStage('working')
    setError('')
    try {
      const parsed = await api('/api/parse', {
        method: 'POST',
        body: JSON.stringify({ kind: 'voice', text }),
      })
      await saveCapture(
        {
          kind: 'voice',
          source: 'speech-es',
          note: parsed.result.summary || text.slice(0, 240),
        },
        `Voice NLP: ${parsed.result.summary}`,
      )
    } catch (err) {
      setError(err?.message || 'Voice parse failed')
      setStage('idle')
    }
  }

  const reset = () => {
    setStage('idle')
    setMode(null)
    setResult(null)
    setVoiceText('')
    setError('')
  }

  return (
    <div className="max-w-sm space-y-3">
      <p className="text-sm text-gray-500">
        Frictionless capture for elders — on-device OCR (Tesseract) and Spanish voice NLP for
        Guatemala / El Salvador pilots.
      </p>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onFile}
      />

      {stage === 'idle' && (
        <div className="space-y-2">
          {MODES.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMode(item)
                  setError('')
                  if (item.kind !== 'voice') {
                    fileRef.current?.click()
                  }
                }}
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
              <div className="flex gap-2">
                {!listening ? (
                  <button
                    type="button"
                    onClick={startListening}
                    className="flex-1 rounded-full bg-teal-700 py-2 text-sm font-semibold text-white"
                  >
                    Start mic (es-GT)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopListening}
                    className="flex-1 rounded-full bg-amber-600 py-2 text-sm font-semibold text-white flex items-center justify-center gap-1"
                  >
                    <Square size={12} /> Stop
                  </button>
                )}
              </div>
              <textarea
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                rows={3}
                maxLength={200}
                placeholder="Ej: Ya tomé la pastilla de la mañana. Me siento bien."
                className="w-full text-sm outline-none resize-none"
              />
              <button
                type="button"
                onClick={submitVoice}
                className="w-full py-2 rounded-full bg-teal-700 text-white text-sm font-semibold"
              >
                Parse voice note
              </button>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      {stage === 'working' && (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
          <Loader2 size={28} className="animate-spin text-teal-700" />
          <p className="text-sm text-gray-500">
            {mode?.kind === 'voice' ? 'Parsing Spanish voice…' : 'Running OCR + clinical parse…'}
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
