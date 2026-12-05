/** Country filters — pilot focus Guatemala & El Salvador, then wider CA/SA. */
export const LOCATIONS = [
  'Guatemala',
  'El Salvador',
  'Honduras',
  'Nicaragua',
  'Costa Rica',
  'Panama',
  'Belize',
  'Colombia',
  'Mexico',
  'United States',
  'Canada',
  'Venezuela',
  'Ecuador',
  'Peru',
  'Bolivia',
  'Brazil',
  'Paraguay',
  'Chile',
  'Argentina',
  'Uruguay',
]

export const SPECIALTIES = [
  'General Physician',
  'Cardiology',
  'Neurology',
  'Orthopedics',
  'Gastroenterology',
  'Dermatology',
  'Endocrinology',
  'Nephrology',
  'Pediatrics',
  'Pulmonology',
]

/**
 * Pilot directory for Guatemala & El Salvador (Phase 1 deck).
 * Wider CA/SA countries stay filterable; names outside GT/SV arrive with partner feeds.
 */
export const DOCTORS = [
  {
    id: 'gt-gp-01',
    name: 'Dra. Ana Lucía Méndez',
    title: 'MD',
    specialty: 'General Physician',
    location: 'Guatemala',
    experienceYears: 12,
    qualifications: 'Universidad de San Carlos · Medicina Familiar',
    languages: ['Spanish', 'English'],
    focus: ['Hypertension', 'Diabetes', 'NCD adherence'],
    opd: 'Clínica NovaCare · Zona 10 · Mon–Fri 8am–4pm',
  },
  {
    id: 'gt-card-01',
    name: 'Dr. Carlos Rivas',
    title: 'MD, FACC',
    specialty: 'Cardiology',
    location: 'Guatemala',
    experienceYears: 18,
    qualifications: 'Hospital Roosevelt · Cardiología',
    languages: ['Spanish'],
    focus: ['Heart failure', 'Blood pressure', 'Post-MI follow-up'],
    opd: 'Centro Cardíaco GT · Tue/Thu 9am–1pm',
  },
  {
    id: 'gt-endo-01',
    name: 'Dra. Sofía Castillo',
    title: 'MD',
    specialty: 'Endocrinology',
    location: 'Guatemala',
    experienceYears: 10,
    qualifications: 'IGSS · Endocrinología',
    languages: ['Spanish', 'English'],
    focus: ['Type 2 diabetes', 'Thyroid', 'Metabolic syndrome'],
    opd: 'Consultorio EndoGT · Wed 10am–3pm',
  },
  {
    id: 'sv-gp-01',
    name: 'Dr. José Antonio Flores',
    title: 'MD',
    specialty: 'General Physician',
    location: 'El Salvador',
    experienceYears: 14,
    qualifications: 'Universidad de El Salvador · Medicina General',
    languages: ['Spanish'],
    focus: ['Chronic care', 'Medication review', 'Elder care'],
    opd: 'Clínica Binomial SV · San Salvador · Mon–Sat',
  },
  {
    id: 'sv-neph-01',
    name: 'Dra. María Elena Quijano',
    title: 'MD',
    specialty: 'Nephrology',
    location: 'El Salvador',
    experienceYears: 11,
    qualifications: 'Hospital Rosales · Nefrología',
    languages: ['Spanish', 'English'],
    focus: ['CKD', 'Hypertension', 'Dialysis prep'],
    opd: 'NefroSV · Tue/Fri mornings',
  },
  {
    id: 'sv-card-01',
    name: 'Dr. Ricardo Hernández',
    title: 'MD',
    specialty: 'Cardiology',
    location: 'El Salvador',
    experienceYears: 16,
    qualifications: 'ISSS · Cardiología',
    languages: ['Spanish'],
    focus: ['Arrhythmia', 'Heart disease', 'NCD risk'],
    opd: 'CardioSV · Wed afternoons',
  },
  {
    id: 'gt-ped-01',
    name: 'Dra. Patricia Gómez',
    title: 'MD',
    specialty: 'Pediatrics',
    location: 'Guatemala',
    experienceYears: 9,
    qualifications: 'Hospital Infantil · Pediatría',
    languages: ['Spanish'],
    focus: ['Family beneficiaries', 'Vaccines', 'Growth'],
    opd: 'Pediátrica GT · Sat mornings',
  },
  {
    id: 'sv-endo-01',
    name: 'Dra. Claudia Martínez',
    title: 'MD',
    specialty: 'Endocrinology',
    location: 'El Salvador',
    experienceYears: 13,
    qualifications: 'Hospital Militar · Endocrinología',
    languages: ['Spanish', 'English'],
    focus: ['Diabetes education', 'Insulin titration', 'Labs'],
    opd: 'EndoSV · Mon/Wed 8am–12pm',
  },
]

export function filterDoctors({ q = '', specialty = '', location = '' } = {}) {
  const query = String(q || '').trim().toLowerCase()
  const spec = String(specialty || '').trim()
  const loc = String(location || '').trim()

  return DOCTORS.filter((doc) => {
    if (spec && doc.specialty !== spec) return false
    if (loc && doc.location !== loc) return false
    if (!query) return true
    const haystack = [
      doc.name,
      doc.specialty,
      doc.location,
      doc.qualifications,
      doc.title,
      ...(doc.focus || []),
      ...(doc.languages || []),
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(query)
  })
}

export function getDoctorById(id) {
  return DOCTORS.find((d) => d.id === id) || null
}

/**
 * Rank specialties that fit free-text symptoms.
 * Always includes General Physician as a safe fallback option.
 */
export function specialtiesForSymptoms(message) {
  const m = String(message || '').toLowerCase()
  const scored = new Map()

  const bump = (specialty, points) => {
    scored.set(specialty, (scored.get(specialty) || 0) + points)
  }

  bump('General Physician', 1)

  if (['fever', 'cold', 'flu', 'sick', 'dizzy', 'nausea'].some((w) => m.includes(w))) {
    bump('General Physician', 3)
  }
  if (['headache', 'migraine', 'dizzy'].some((w) => m.includes(w))) bump('Neurology', 4)
  if (['stomach', 'diarrhea', 'nausea'].some((w) => m.includes(w))) {
    bump('Gastroenterology', 4)
  }
  if (['skin', 'rash'].some((w) => m.includes(w))) bump('Dermatology', 4)
  if (['chest', 'heart'].some((w) => m.includes(w))) bump('Cardiology', 4)
  if (['breath', 'cough', 'lung'].some((w) => m.includes(w))) bump('Pulmonology', 4)
  if (['bone', 'joint', 'knee', 'back', 'ortho'].some((w) => m.includes(w))) {
    bump('Orthopedics', 4)
  }
  if (['sugar', 'diabetes', 'thyroid'].some((w) => m.includes(w))) bump('Endocrinology', 4)
  if (['kidney', 'urine'].some((w) => m.includes(w))) bump('Nephrology', 4)
  if (['child', 'baby', 'pediatric'].some((w) => m.includes(w))) bump('Pediatrics', 4)

  return [...scored.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([specialty]) => specialty)
}

export function parseSpecialtyChoice(message, options) {
  const text = String(message || '').trim().toLowerCase()
  if (!text || !options?.length) return null

  const asNumber = Number(text)
  if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= options.length) {
    return options[asNumber - 1]
  }

  return options.find((specialty) => text === specialty.toLowerCase() || text.includes(specialty.toLowerCase())) || null
}

export function parseDoctorChoice(message, doctors) {
  const text = String(message || '').trim().toLowerCase()
  if (!text || !doctors?.length) return null

  const asNumber = Number(text)
  if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= doctors.length) {
    return doctors[asNumber - 1]
  }

  return (
    doctors.find(
      (doc) =>
        text === String(doc.name).toLowerCase() ||
        text.includes(String(doc.name).toLowerCase()) ||
        text === String(doc.id).toLowerCase(),
    ) || null
  )
}

export function parseCountryChoice(message) {
  const text = String(message || '').trim().toLowerCase()
  if (!text) return null
  return LOCATIONS.find((country) => text === country.toLowerCase() || text.includes(country.toLowerCase())) || null
}
