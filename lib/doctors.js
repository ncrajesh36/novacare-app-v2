export const LOCATIONS = [
  'Secunderabad',
  'Somajiguda',
  'Hitec City',
  'Malakpet',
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

/** Sample doctor directory inspired by hospital “Find a Doctor” directories. */
export const DOCTORS = [
  {
    id: 'doc-ananya',
    name: 'Dr. Ananya Reddy',
    title: 'Senior Consultant',
    specialty: 'Cardiology',
    location: 'Somajiguda',
    experienceYears: 16,
    languages: ['English', 'Telugu', 'Hindi'],
    qualifications: 'MD, DM (Cardiology)',
    opd: 'Mon–Sat · 10:00 AM – 4:00 PM',
    focus: ['Hypertension', 'Heart failure', 'Preventive cardiology'],
  },
  {
    id: 'doc-vikram',
    name: 'Dr. Vikram Rao',
    title: 'Consultant',
    specialty: 'General Physician',
    location: 'Secunderabad',
    experienceYears: 11,
    languages: ['English', 'Telugu'],
    qualifications: 'MBBS, MD (Internal Medicine)',
    opd: 'Mon–Sat · 9:00 AM – 1:00 PM',
    focus: ['Fever', 'Diabetes follow-up', 'General check-ups'],
  },
  {
    id: 'doc-meera',
    name: 'Dr. Meera Krishnan',
    title: 'Senior Consultant',
    specialty: 'Neurology',
    location: 'Hitec City',
    experienceYears: 14,
    languages: ['English', 'Hindi', 'Tamil'],
    qualifications: 'MD, DM (Neurology)',
    opd: 'Tue–Sat · 11:00 AM – 5:00 PM',
    focus: ['Migraine', 'Stroke follow-up', 'Neuropathy'],
  },
  {
    id: 'doc-arjun',
    name: 'Dr. Arjun Patel',
    title: 'Consultant',
    specialty: 'Orthopedics',
    location: 'Malakpet',
    experienceYears: 12,
    languages: ['English', 'Hindi', 'Gujarati'],
    qualifications: 'MS (Ortho), Fellowship in Joint Replacement',
    opd: 'Mon–Fri · 10:00 AM – 3:00 PM',
    focus: ['Knee pain', 'Sports injuries', 'Joint care'],
  },
  {
    id: 'doc-sahana',
    name: 'Dr. Sahana Iyer',
    title: 'Consultant',
    specialty: 'Gastroenterology',
    location: 'Somajiguda',
    experienceYears: 9,
    languages: ['English', 'Telugu', 'Kannada'],
    qualifications: 'MD, DM (Gastroenterology)',
    opd: 'Mon–Sat · 9:30 AM – 2:00 PM',
    focus: ['Acidity', 'IBS', 'Liver care'],
  },
  {
    id: 'doc-nisha',
    name: 'Dr. Nisha Verma',
    title: 'Consultant',
    specialty: 'Dermatology',
    location: 'Hitec City',
    experienceYears: 8,
    languages: ['English', 'Hindi'],
    qualifications: 'MD (Dermatology)',
    opd: 'Mon–Sat · 12:00 PM – 6:00 PM',
    focus: ['Acne', 'Eczema', 'Skin allergies'],
  },
  {
    id: 'doc-rahul',
    name: 'Dr. Rahul Menon',
    title: 'Senior Consultant',
    specialty: 'Endocrinology',
    location: 'Secunderabad',
    experienceYears: 15,
    languages: ['English', 'Malayalam', 'Hindi'],
    qualifications: 'MD, DM (Endocrinology)',
    opd: 'Mon–Fri · 10:00 AM – 4:00 PM',
    focus: ['Diabetes', 'Thyroid', 'Hormone care'],
  },
  {
    id: 'doc-priya',
    name: 'Dr. Priya Naidu',
    title: 'Consultant',
    specialty: 'Pediatrics',
    location: 'Malakpet',
    experienceYears: 10,
    languages: ['English', 'Telugu'],
    qualifications: 'MD (Pediatrics)',
    opd: 'Mon–Sat · 9:00 AM – 1:00 PM',
    focus: ['Child fever', 'Vaccination advice', 'Growth checks'],
  },
  {
    id: 'doc-karthik',
    name: 'Dr. Karthik Sharma',
    title: 'Consultant',
    specialty: 'Pulmonology',
    location: 'Somajiguda',
    experienceYears: 13,
    languages: ['English', 'Hindi', 'Telugu'],
    qualifications: 'MD, DM (Pulmonology)',
    opd: 'Mon–Sat · 10:00 AM – 3:30 PM',
    focus: ['Asthma', 'COPD', 'Breathing difficulty'],
  },
  {
    id: 'doc-leela',
    name: 'Dr. Leela Banerjee',
    title: 'Senior Consultant',
    specialty: 'Nephrology',
    location: 'Secunderabad',
    experienceYears: 18,
    languages: ['English', 'Bengali', 'Hindi'],
    qualifications: 'MD, DM (Nephrology)',
    opd: 'Tue–Sat · 10:00 AM – 4:00 PM',
    focus: ['Kidney care', 'Hypertension', 'Dialysis counsel'],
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
