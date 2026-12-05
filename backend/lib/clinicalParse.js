/**
 * Lightweight clinical parsers for Central America pilot copy (ES + EN).
 * Used after OCR text or voice transcripts until a hosted NLP model is wired.
 */

export function parseBloodPressure(text) {
  const raw = String(text || '')
  const patterns = [
    /(\d{2,3})\s*[/|]\s*(\d{2,3})/,
    /(?:sys|sist[oó]lica?|systolic)\D{0,12}(\d{2,3}).{0,20}(?:dia|diast[oó]lica?|diastolic)\D{0,12}(\d{2,3})/i,
    /(\d{2,3})\s+sobre\s+(\d{2,3})/i,
  ]
  for (const re of patterns) {
    const m = raw.match(re)
    if (!m) continue
    const systolic = Number(m[1])
    const diastolic = Number(m[2])
    if (
      Number.isInteger(systolic) &&
      Number.isInteger(diastolic) &&
      systolic >= 60 &&
      systolic <= 250 &&
      diastolic >= 30 &&
      diastolic <= 150
    ) {
      return { ok: true, systolic, diastolic }
    }
  }
  return { ok: false, error: 'No blood-pressure reading found in text' }
}

export function parseGlucose(text) {
  const raw = String(text || '')
  const patterns = [
    /(?:glucosa|glucose|mg\/?\s*dl|mgdl)\D{0,12}(\d{2,3}(?:[.,]\d)?)/i,
    /\b(\d{2,3}(?:[.,]\d)?)\s*(?:mg\/?\s*dl|mgdl)\b/i,
    /\b(\d{2,3}(?:[.,]\d)?)\b/,
  ]
  for (const re of patterns) {
    const m = raw.match(re)
    if (!m) continue
    const glucose = Number(String(m[1]).replace(',', '.'))
    if (Number.isFinite(glucose) && glucose >= 40 && glucose <= 600) {
      return { ok: true, glucose }
    }
  }
  return { ok: false, error: 'No glucose reading found in text' }
}

export function parsePrescription(text) {
  const raw = String(text || '').trim()
  if (!raw) return { ok: false, error: 'Empty prescription text' }
  const drug =
    raw.match(
      /\b(losart[aá]n|metformina|metformin|amlodipino|amlodipine|atorvastatina|insulin\w*|enalapril|hidroclorotiazida)\b/i,
    )?.[1] || null
  const dose = raw.match(/\b(\d{1,4}\s?mg|\d{1,3}\s?ui)\b/i)?.[1] || null
  const schedule =
    raw.match(/\b(1\s*vez\s*al\s*d[ií]a|dos\s*veces|cada\s*\d+\s*horas|daily|twice daily)\b/i)?.[1] ||
    null
  return {
    ok: true,
    drug,
    dose,
    schedule,
    summary: [drug, dose, schedule].filter(Boolean).join(' · ') || raw.slice(0, 120),
  }
}

export function parseVoiceAdherence(text) {
  const raw = String(text || '').trim()
  if (!raw) return { ok: false, error: 'Empty voice transcript' }
  const lower = raw.toLowerCase()

  const doseTaken = /(tom[eé]|tom[oó]|tome la pastilla|me tom[eé]|taken|took|confirmed dose|ya tom)/i.test(
    lower,
  )
  const skipped = /(no tom|olvid|missed|skip|sin pastilla)/i.test(lower)
  const mood =
    /(bien|mejor|good|fine|tranq)/i.test(lower)
      ? 'ok'
      : /(mal|mareo|dolor|worse|sick|nausea|ansios)/i.test(lower)
        ? 'concern'
        : 'unknown'

  const symptoms = []
  const symptomMap = [
    ['headache', /(dolor de cabeza|jaqueca|headache|migraine)/i],
    ['dizziness', /(mareo|dizzy|vertigo)/i],
    ['chest', /(pecho|chest pain)/i],
    ['fatigue', /(cansancio|fatigue|tired)/i],
    ['fever', /(fiebre|fever)/i],
  ]
  for (const [name, re] of symptomMap) {
    if (re.test(lower)) symptoms.push(name)
  }

  return {
    ok: true,
    doseTaken: doseTaken && !skipped,
    skipped,
    mood,
    symptoms,
    transcript: raw.slice(0, 240),
    summary: [
      doseTaken && !skipped ? 'Dose confirmed' : skipped ? 'Dose missed' : 'Dose unclear',
      mood !== 'unknown' ? `mood:${mood}` : null,
      symptoms.length ? `symptoms:${symptoms.join(',')}` : null,
    ]
      .filter(Boolean)
      .join(' · '),
  }
}
