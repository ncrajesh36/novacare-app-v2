import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, MapPin, Search, Stethoscope } from 'lucide-react'
import { api } from './apiClient'

const SLOT_OPTIONS = [
  'Tomorrow morning',
  'Tomorrow afternoon',
  'This week',
  'Next available',
]

export default function FindDoctor({ onBooked }) {
  const [q, setQ] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [location, setLocation] = useState('')
  const [specialties, setSpecialties] = useState([])
  const [locations, setLocations] = useState([])
  const [doctors, setDoctors] = useState([])
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState(null)
  const [slot, setSlot] = useState(SLOT_OPTIONS[0])
  const [note, setNote] = useState('')
  const [booking, setBooking] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(async () => {
      setLoading(true)
      setError('')
      try {
        const params = new URLSearchParams()
        if (q.trim()) params.set('q', q.trim())
        if (specialty) params.set('specialty', specialty)
        if (location) params.set('location', location)
        const data = await api(`/api/doctors?${params.toString()}`)
        if (cancelled) return
        setDoctors(data.doctors || [])
        setSpecialties(data.specialties || [])
        setLocations(data.locations || [])
        setAppointments(data.appointments || [])
      } catch {
        if (!cancelled) setError('Could not load doctors. Try again.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 180)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [q, specialty, location])

  const selected = useMemo(
    () => doctors.find((d) => d.id === selectedId) || null,
    [doctors, selectedId],
  )

  const book = async () => {
    if (!selected) return
    setBooking(true)
    setError('')
    setSuccess('')
    try {
      const result = await api('/api/doctors', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: selected.id,
          preferredSlot: slot,
          note,
        }),
      })
      setSuccess(`Appointment requested with ${result.doctor.name}`)
      setAppointments((prev) => [result.appointment, ...prev].slice(0, 20))
      setNote('')
      setSelectedId(null)
      onBooked?.(
        `Appointment booked: ${result.doctor.name} (${result.doctor.specialty})`,
      )
    } catch (err) {
      setError(err?.message || 'Booking failed')
    } finally {
      setBooking(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">
        Search by specialty or country across Central and South America. Doctor names will
        appear here once the directory is connected from the backend.
      </p>

      <label className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-gray-50 px-3 py-2">
        <Search size={16} className="text-gray-400 shrink-0" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Specialty or concern"
          className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <select
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700"
        >
          <option value="">All specialties</option>
          {specialties.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700"
        >
          <option value="">All countries</option>
          {locations.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
      {success && (
        <p className="flex items-center gap-1.5 text-xs text-teal-700">
          <CheckCircle2 size={14} /> {success}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Loading doctors…</p>
      ) : doctors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center">
          <Stethoscope size={22} className="mx-auto text-gray-300" />
          <p className="mt-2 text-sm font-medium text-gray-700">Doctor directory coming soon</p>
          <p className="mt-1 text-xs text-gray-500">
            Names will load from the backend. You can still choose a country filter for
            Guatemala and other Central &amp; South American countries.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {doctors.map((doc) => {
            const active = selectedId === doc.id
            return (
              <li key={doc.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(active ? null : doc.id)}
                  className={`w-full text-left rounded-2xl border px-3 py-3 transition ${
                    active
                      ? 'border-teal-500 bg-teal-50'
                      : 'border-gray-200 bg-white hover:border-teal-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-800">
                      <Stethoscope size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900 text-sm">{doc.name}</p>
                      <p className="text-xs text-gray-500">
                        {doc.title} · {doc.specialty}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-500">
                        <MapPin size={11} /> {doc.location} · {doc.experienceYears} yrs
                      </p>
                      <p className="mt-1 text-[11px] text-gray-400">{doc.opd}</p>
                      {active && (
                        <div className="mt-2 space-y-1">
                          <p className="text-[11px] text-gray-600">{doc.qualifications}</p>
                          <p className="text-[11px] text-gray-500">
                            Speaks {doc.languages.join(', ')}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            Focus: {doc.focus.join(' · ')}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {selected && (
        <div className="rounded-2xl border border-teal-100 bg-teal-50/60 p-3 space-y-2">
          <p className="text-sm font-semibold text-teal-900">Book with {selected.name}</p>
          <select
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
            className="w-full rounded-xl border border-teal-100 bg-white px-3 py-2 text-sm"
          >
            {SLOT_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={240}
            placeholder="Brief reason for visit (optional)"
            className="w-full rounded-xl border border-teal-100 bg-white px-3 py-2 text-sm outline-none"
          />
          <button
            type="button"
            onClick={book}
            disabled={booking}
            className="w-full rounded-full bg-teal-700 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {booking ? 'Booking…' : 'Request appointment'}
          </button>
        </div>
      )}

      {appointments.length > 0 && (
        <div className="pt-2">
          <h2 className="text-sm font-semibold text-gray-800 mb-2">Your recent bookings</h2>
          <ul className="space-y-2">
            {appointments.slice(0, 5).map((a) => (
              <li
                key={a.id}
                className="rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 text-xs text-gray-600"
              >
                <p className="font-medium text-gray-800">{a.doctor}</p>
                <p className="mt-0.5 text-gray-500">{a.symptoms}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
