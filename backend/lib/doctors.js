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
 * Dummy pilot directory for Guatemala & El Salvador.
 * Every specialty used by symptom → specialty matching has bookable doctors.
 */
export const DOCTORS = [
  // —— General Physician ——
  {
    id: 'gt-gp-01',
    name: 'Dra. Ana Lucía Méndez',
    title: 'MD',
    specialty: 'General Physician',
    location: 'Guatemala',
    experienceYears: 12,
    qualifications: 'Universidad de San Carlos · Medicina Familiar',
    languages: ['Spanish', 'English'],
    focus: ['Fever', 'Cold & flu', 'Hypertension', 'Diabetes', 'NCD adherence'],
    opd: 'Clínica NovaCare · Zona 10 · Mon–Fri 8am–4pm',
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
    focus: ['Fever', 'Sick visits', 'Chronic care', 'Medication review', 'Elder care'],
    opd: 'Clínica Binomial SV · San Salvador · Mon–Sat',
  },
  {
    id: 'gt-gp-02',
    name: 'Dr. Miguel Ángel Soto',
    title: 'MD',
    specialty: 'General Physician',
    location: 'Guatemala',
    experienceYears: 8,
    qualifications: 'Hospital General San Juan de Dios · Medicina Interna',
    languages: ['Spanish'],
    focus: ['Nausea', 'Dizziness', 'Primary care', 'Referral coordination'],
    opd: 'Consultorio Centro · Mon/Wed/Fri mornings',
  },
  {
    id: 'sv-gp-02',
    name: 'Dra. Ingrid Ramírez',
    title: 'MD',
    specialty: 'General Physician',
    location: 'El Salvador',
    experienceYears: 10,
    qualifications: 'ISSS · Medicina Familiar',
    languages: ['Spanish', 'English'],
    focus: ['Cold & flu', 'Family medicine', 'Preventive checkups'],
    opd: 'Clínica Familiar SV · Tue–Sat 9am–2pm',
  },

  // —— Cardiology ——
  {
    id: 'gt-card-01',
    name: 'Dr. Carlos Rivas',
    title: 'MD, FACC',
    specialty: 'Cardiology',
    location: 'Guatemala',
    experienceYears: 18,
    qualifications: 'Hospital Roosevelt · Cardiología',
    languages: ['Spanish'],
    focus: ['Chest pain', 'Heart failure', 'Blood pressure', 'Post-MI follow-up'],
    opd: 'Centro Cardíaco GT · Tue/Thu 9am–1pm',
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
    focus: ['Chest pain', 'Arrhythmia', 'Heart disease', 'NCD risk'],
    opd: 'CardioSV · Wed afternoons',
  },
  {
    id: 'gt-card-02',
    name: 'Dra. Beatriz Morales',
    title: 'MD',
    specialty: 'Cardiology',
    location: 'Guatemala',
    experienceYears: 11,
    qualifications: 'IGSS · Cardiología Clínica',
    languages: ['Spanish', 'English'],
    focus: ['Palpitations', 'Hypertension', 'ECG follow-up'],
    opd: 'CardioZona4 · Mon/Fri 10am–2pm',
  },

  // —— Neurology ——
  {
    id: 'gt-neuro-01',
    name: 'Dra. Elena Vargas',
    title: 'MD',
    specialty: 'Neurology',
    location: 'Guatemala',
    experienceYears: 15,
    qualifications: 'Hospital Roosevelt · Neurología',
    languages: ['Spanish', 'English'],
    focus: ['Migraine', 'Headache', 'Dizziness', 'Neuropathy'],
    opd: 'NeuroGT · Mon/Thu 9am–1pm',
  },
  {
    id: 'sv-neuro-01',
    name: 'Dr. Andrés Peña',
    title: 'MD',
    specialty: 'Neurology',
    location: 'El Salvador',
    experienceYears: 12,
    qualifications: 'Hospital Rosales · Neurología',
    languages: ['Spanish'],
    focus: ['Migraine', 'Headache', 'Seizure follow-up', 'Stroke risk'],
    opd: 'NeuroSV · Tue/Fri mornings',
  },

  // —— Orthopedics ——
  {
    id: 'gt-ortho-01',
    name: 'Dr. Luis Fernando Cruz',
    title: 'MD',
    specialty: 'Orthopedics',
    location: 'Guatemala',
    experienceYears: 17,
    qualifications: 'Hospital Militar · Ortopedia y Traumatología',
    languages: ['Spanish'],
    focus: ['Knee pain', 'Back pain', 'Joint injury', 'Fracture follow-up'],
    opd: 'OrtoGT · Wed/Sat 8am–12pm',
  },
  {
    id: 'sv-ortho-01',
    name: 'Dra. Gabriela Ortiz',
    title: 'MD',
    specialty: 'Orthopedics',
    location: 'El Salvador',
    experienceYears: 13,
    qualifications: 'ISSS · Ortopedia',
    languages: ['Spanish', 'English'],
    focus: ['Back pain', 'Sports injury', 'Arthritis', 'Mobility'],
    opd: 'OrtoSV · Mon/Thu afternoons',
  },

  // —— Gastroenterology ——
  {
    id: 'gt-gastro-01',
    name: 'Dr. Héctor Blandón',
    title: 'MD',
    specialty: 'Gastroenterology',
    location: 'Guatemala',
    experienceYears: 14,
    qualifications: 'Universidad Francisco Marroquín · Gastroenterología',
    languages: ['Spanish'],
    focus: ['Stomach pain', 'Diarrhea', 'Nausea', 'Acid reflux'],
    opd: 'GastroGT · Tue/Thu 10am–3pm',
  },
  {
    id: 'sv-gastro-01',
    name: 'Dra. Lilian Chávez',
    title: 'MD',
    specialty: 'Gastroenterology',
    location: 'El Salvador',
    experienceYears: 11,
    qualifications: 'Hospital Rosales · Gastroenterología',
    languages: ['Spanish', 'English'],
    focus: ['Diarrhea', 'Stomach virus', 'IBS', 'Nutrition'],
    opd: 'DigestivoSV · Wed mornings',
  },

  // —— Dermatology ——
  {
    id: 'gt-derm-01',
    name: 'Dra. Camila Estrada',
    title: 'MD',
    specialty: 'Dermatology',
    location: 'Guatemala',
    experienceYears: 9,
    qualifications: 'Hospital General · Dermatología',
    languages: ['Spanish', 'English'],
    focus: ['Rash', 'Skin infection', 'Eczema', 'Acne'],
    opd: 'DermaGT · Mon/Wed 1pm–5pm',
  },
  {
    id: 'sv-derm-01',
    name: 'Dr. Pablo Aguilar',
    title: 'MD',
    specialty: 'Dermatology',
    location: 'El Salvador',
    experienceYears: 10,
    qualifications: 'ISSS · Dermatología',
    languages: ['Spanish'],
    focus: ['Rash', 'Allergic skin', 'Fungal infection', 'Sun care'],
    opd: 'PielSV · Fri mornings',
  },

  // —— Endocrinology ——
  {
    id: 'gt-endo-01',
    name: 'Dra. Sofía Castillo',
    title: 'MD',
    specialty: 'Endocrinology',
    location: 'Guatemala',
    experienceYears: 10,
    qualifications: 'IGSS · Endocrinología',
    languages: ['Spanish', 'English'],
    focus: ['Type 2 diabetes', 'Thyroid', 'Metabolic syndrome', 'Blood sugar'],
    opd: 'Consultorio EndoGT · Wed 10am–3pm',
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
    focus: ['Diabetes education', 'Insulin titration', 'Labs', 'Thyroid'],
    opd: 'EndoSV · Mon/Wed 8am–12pm',
  },

  // —— Nephrology ——
  {
    id: 'sv-neph-01',
    name: 'Dra. María Elena Quijano',
    title: 'MD',
    specialty: 'Nephrology',
    location: 'El Salvador',
    experienceYears: 11,
    qualifications: 'Hospital Rosales · Nefrología',
    languages: ['Spanish', 'English'],
    focus: ['CKD', 'Hypertension', 'Dialysis prep', 'Urine issues'],
    opd: 'NefroSV · Tue/Fri mornings',
  },
  {
    id: 'gt-neph-01',
    name: 'Dr. Roberto Alvarado',
    title: 'MD',
    specialty: 'Nephrology',
    location: 'Guatemala',
    experienceYears: 15,
    qualifications: 'Hospital Roosevelt · Nefrología',
    languages: ['Spanish'],
    focus: ['Kidney disease', 'Hypertension', 'Electrolytes', 'Urine issues'],
    opd: 'NefroGT · Mon/Thu afternoons',
  },

  // —— Pediatrics ——
  {
    id: 'gt-ped-01',
    name: 'Dra. Patricia Gómez',
    title: 'MD',
    specialty: 'Pediatrics',
    location: 'Guatemala',
    experienceYears: 9,
    qualifications: 'Hospital Infantil · Pediatría',
    languages: ['Spanish'],
    focus: ['Child fever', 'Family beneficiaries', 'Vaccines', 'Growth'],
    opd: 'Pediátrica GT · Sat mornings',
  },
  {
    id: 'sv-ped-01',
    name: 'Dra. Alejandra Díaz',
    title: 'MD',
    specialty: 'Pediatrics',
    location: 'El Salvador',
    experienceYears: 12,
    qualifications: 'Hospital de Niños Benjamin Bloom · Pediatría',
    languages: ['Spanish', 'English'],
    focus: ['Child fever', 'Cough', 'Growth', 'Vaccines'],
    opd: 'Pediátrica SV · Tue/Thu 9am–1pm',
  },

  // —— Pulmonology ——
  {
    id: 'gt-pulm-01',
    name: 'Dr. Fernando López',
    title: 'MD',
    specialty: 'Pulmonology',
    location: 'Guatemala',
    experienceYears: 16,
    qualifications: 'IGSS · Neumología',
    languages: ['Spanish'],
    focus: ['Cough', 'Shortness of breath', 'Asthma', 'Lung infection'],
    opd: 'PulmoGT · Wed/Fri 8am–12pm',
  },
  {
    id: 'sv-pulm-01',
    name: 'Dra. Natalia Rivera',
    title: 'MD',
    specialty: 'Pulmonology',
    location: 'El Salvador',
    experienceYears: 11,
    qualifications: 'Hospital Rosales · Neumología',
    languages: ['Spanish', 'English'],
    focus: ['Cough', 'Breathing difficulty', 'COPD', 'Allergy-related lung'],
    opd: 'PulmoSV · Mon/Thu mornings',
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

  if (
    ['fever', 'cold', 'flu', 'sick', 'dizzy', 'nausea', 'fiebre', 'gripe', 'mareo'].some((w) =>
      m.includes(w),
    )
  ) {
    bump('General Physician', 3)
  }
  if (['headache', 'migraine', 'dizzy', 'dolor de cabeza', 'jaqueca', 'migraña'].some((w) => m.includes(w))) {
    bump('Neurology', 4)
  }
  if (['stomach', 'diarrhea', 'nausea', 'estómago', 'estomago', 'diarrea', 'vómito', 'vomito'].some((w) => m.includes(w))) {
    bump('Gastroenterology', 4)
  }
  if (['skin', 'rash', 'piel', 'sarpullido', 'erupción', 'erupcion'].some((w) => m.includes(w))) {
    bump('Dermatology', 4)
  }
  if (['chest', 'heart', 'pecho', 'corazón', 'corazon'].some((w) => m.includes(w))) {
    bump('Cardiology', 4)
  }
  if (['breath', 'cough', 'lung', 'tos', 'respir', 'asma'].some((w) => m.includes(w))) {
    bump('Pulmonology', 4)
  }
  if (['bone', 'joint', 'knee', 'back', 'ortho', 'rodilla', 'espalda', 'hueso'].some((w) => m.includes(w))) {
    bump('Orthopedics', 4)
  }
  if (['sugar', 'diabetes', 'thyroid', 'azúcar', 'azucar', 'tiroides'].some((w) => m.includes(w))) {
    bump('Endocrinology', 4)
  }
  if (['kidney', 'urine', 'riñón', 'rinon', 'orina'].some((w) => m.includes(w))) {
    bump('Nephrology', 4)
  }
  if (['child', 'baby', 'pediatric', 'niño', 'nino', 'bebé', 'bebe'].some((w) => m.includes(w))) {
    bump('Pediatrics', 6)
  }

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
