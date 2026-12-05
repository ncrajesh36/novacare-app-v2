import { LimitExceededError, addAppointment, listAppointments } from '../lib/db.js'
import { filterDoctors, getDoctorById, LOCATIONS, SPECIALTIES } from '../lib/doctors.js'
import {
  badRequest,
  enforceWriteRateLimit,
  json,
  readJson,
  requireJsonContentType,
  requireViewer,
} from '../lib/http.js'

export async function GET(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer

  const url = new URL(request.url)
  const q = url.searchParams.get('q') || ''
  const specialty = url.searchParams.get('specialty') || ''
  const location = url.searchParams.get('location') || ''
  const doctors = filterDoctors({ q, specialty, location })
  const appointments = await listAppointments(viewer.userId, viewer.stage)

  return json({
    doctors,
    specialties: SPECIALTIES,
    locations: LOCATIONS,
    appointments,
    sampleData: doctors.length === 0,
  })
}

export async function POST(request) {
  const viewer = await requireViewer(request)
  if (viewer instanceof Response) return viewer

  const typeOk = requireJsonContentType(request)
  if (typeOk) return typeOk

  const limited = enforceWriteRateLimit(viewer.userId, 'doctors')
  if (limited) return limited

  const body = await readJson(request)
  if (body instanceof Response) return body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequest('Expected JSON body')
  }

  const doctorId = typeof body.doctorId === 'string' ? body.doctorId.trim() : ''
  const doctor = getDoctorById(doctorId)
  if (!doctor) return badRequest('Unknown doctor')

  let note = ''
  if (body.note != null) {
    if (typeof body.note !== 'string') return badRequest('note must be a string')
    note = body.note.trim().slice(0, 240)
  }

  const preferredSlot =
    typeof body.preferredSlot === 'string' ? body.preferredSlot.trim().slice(0, 80) : ''

  const symptoms = [
    `Find a Doctor booking · ${doctor.specialty}`,
    preferredSlot ? `Preferred: ${preferredSlot}` : null,
    note || null,
  ]
    .filter(Boolean)
    .join(' · ')

  try {
    const appointment = await addAppointment(
      viewer.userId,
      {
        symptoms,
        doctor: `${doctor.name} · ${doctor.location}`,
        status: 'confirmed',
      },
      viewer.stage,
    )
    return json({ appointment, doctor })
  } catch (err) {
    if (err instanceof LimitExceededError) {
      return badRequest(err.message)
    }
    throw err
  }
}
