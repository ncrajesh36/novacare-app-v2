/** Country filters for Central & South America (NovaCare region). */
export const LOCATIONS = [
  'Guatemala',
  'Belize',
  'El Salvador',
  'Honduras',
  'Nicaragua',
  'Costa Rica',
  'Panama',
  'Colombia',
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
 * Doctor directory starts empty until a real backend catalog is connected.
 * Keep this list empty so we do not ship placeholder names.
 */
export const DOCTORS = []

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
