import { MAX_SESSIONS } from './defaults.js'
import {
  filterDoctors,
  parseCountryChoice,
  parseDoctorChoice,
  parseSpecialtyChoice,
  specialtiesForSymptoms,
} from './doctors.js'

const sessions = new Map()

function pruneSessions() {
  if (sessions.size <= MAX_SESSIONS) return
  const oldest = [...sessions.keys()].slice(0, sessions.size - MAX_SESSIONS)
  for (const key of oldest) sessions.delete(key)
}

function blankState() {
  return {
    step: 'idle',
    symptoms: '',
    specialtyOptions: [],
    specialty: '',
    doctorOptions: [],
    doctorLabel: '',
    country: '',
    booked: false,
  }
}

function detectIntent(msg) {
  const text = msg.toLowerCase().trim()
  const greetings = ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening']
  const thanks = ['thanks', 'thank you', 'thx']
  const symptomKeywords = [
    'fever',
    'headache',
    'cough',
    'diarrhea',
    'pain',
    'cold',
    'flu',
    'migraine',
    'stomach',
    'rash',
    'skin',
    'chest',
    'breath',
    'sick',
    'hurt',
    'ache',
    'nausea',
    'dizzy',
    'fiebre',
    'tos',
    'diarrea',
    'gripe',
    'jaqueca',
    'migraña',
    'estómago',
    'estomago',
    'piel',
    'pecho',
    'diabetes',
    'rodilla',
    'espalda',
  ]

  if (greetings.some((word) => text.includes(word)) && text.split(/\s+/).length <= 4) {
    return 'greeting'
  }
  if (thanks.some((word) => text.includes(word))) return 'thanks'
  if (text.includes('book') || text.includes('appointment')) return 'booking'
  if (symptomKeywords.some((word) => text.includes(word))) return 'symptom'
  return 'unknown'
}

function getCause(msg) {
  const m = msg.toLowerCase()
  if (m.includes('fever')) return 'Possible causes: viral infection, flu, or bacterial infection.'
  if (m.includes('headache')) return 'Possible causes: stress, dehydration, migraine, or eye strain.'
  if (m.includes('cough')) return 'Possible causes: cold, allergy, or respiratory infection.'
  if (m.includes('diarrhea')) return 'Possible causes: food infection or stomach virus.'
  return 'Symptoms noted.'
}

function formatSpecialtyList(options) {
  return options.map((specialty, index) => `${index + 1}. ${specialty}`).join('\n')
}

function formatDoctorList(doctors) {
  return doctors
    .map((doc, index) => {
      const focus = Array.isArray(doc.focus) && doc.focus.length ? doc.focus.slice(0, 2).join(', ') : doc.specialty
      return `${index + 1}. ${doc.name} · ${doc.location} · ${focus} · ${doc.opd || 'Schedule TBD'}`
    })
    .join('\n')
}

function beginSpecialtySelection(state, symptoms) {
  const options = specialtiesForSymptoms(symptoms)
  state.symptoms = symptoms
  state.specialtyOptions = options
  state.specialty = ''
  state.doctorOptions = []
  state.doctorLabel = ''
  state.country = ''
  state.step = 'select_specialty'
  return {
    reply:
      `\n🧠 ${getCause(symptoms)}` +
      `\n\nBased on those symptoms, choose a specialty doctor type:` +
      `\n${formatSpecialtyList(options)}` +
      `\n\n👉 Reply with a number or specialty name to continue.`,
    appointment: null,
  }
}

function afterSpecialtyChosen(state, specialty) {
  state.specialty = specialty
  const doctors = filterDoctors({ specialty })
  state.doctorOptions = doctors

  if (doctors.length > 0) {
    state.step = 'select_doctor'
    return {
      reply:
        `🩺 Specialty: ${specialty}` +
        `\n\nSelect a doctor:` +
        `\n${formatDoctorList(doctors)}` +
        `\n\n👉 Reply with a number or doctor name. Type cancel to stop.`,
      appointment: null,
    }
  }

  state.step = 'select_country'
  return {
    reply:
      `🩺 Specialty: ${specialty}` +
      `\n\nNamed doctors for this specialty are not loaded from the backend yet.` +
      `\nChoose a country for your appointment request (for example Guatemala, Colombia, Peru).` +
      `\n\n👉 Type a country name, or cancel.`,
    appointment: null,
  }
}

export function processChat(sessionKey, message) {
  pruneSessions()
  const state = sessions.get(sessionKey) ?? blankState()
  sessions.set(sessionKey, state)

  const msg = message.trim()
  const lower = msg.toLowerCase()
  const intent = detectIntent(msg)

  if (intent === 'thanks') {
    return { reply: "😊 You're welcome! Take care and stay healthy.", appointment: null }
  }

  if (intent === 'greeting' || lower === 'cancel' || lower === 'restart') {
    Object.assign(state, blankState())
    return { reply: '👋 Hello! Please describe your symptoms so I can help you.', appointment: null }
  }

  if (state.booked) {
    return {
      reply:
        '👍 Your appointment request is already saved. Describe new symptoms if you need another specialty.',
      appointment: null,
    }
  }

  if (state.step === 'select_specialty') {
    const specialty = parseSpecialtyChoice(msg, state.specialtyOptions)
    if (!specialty) {
      return {
        reply:
          `Please choose a specialty from the list:\n${formatSpecialtyList(state.specialtyOptions)}`,
        appointment: null,
      }
    }
    return afterSpecialtyChosen(state, specialty)
  }

  if (state.step === 'select_doctor') {
    if (lower === 'cancel') {
      Object.assign(state, blankState())
      return { reply: '❌ Booking cancelled. Describe your symptoms when you are ready.', appointment: null }
    }
    const doctor = parseDoctorChoice(msg, state.doctorOptions)
    if (!doctor) {
      return {
        reply: `Please choose a doctor:\n${formatDoctorList(state.doctorOptions)}`,
        appointment: null,
      }
    }
    state.doctorLabel = `${doctor.name} · ${doctor.specialty} · ${doctor.location}`
    state.country = doctor.location
    state.step = 'confirm'
    return {
      reply:
        `📋 Request summary` +
        `\nSymptoms: ${state.symptoms}` +
        `\nSpecialty: ${state.specialty}` +
        `\nDoctor: ${state.doctorLabel}` +
        `\n\n👉 Reply yes to submit this appointment request, or no to cancel.`,
      appointment: null,
    }
  }

  if (state.step === 'select_country') {
    if (lower === 'cancel') {
      Object.assign(state, blankState())
      return { reply: '❌ Booking cancelled. Describe your symptoms when you are ready.', appointment: null }
    }
    const country = parseCountryChoice(msg)
    if (!country) {
      return {
        reply:
          'Please type a Central or South American country (for example Guatemala, Honduras, Colombia, Brazil), or cancel.',
        appointment: null,
      }
    }
    state.country = country
    state.doctorLabel = `${state.specialty} specialist · ${country}`
    state.step = 'confirm'
    return {
      reply:
        `📋 Request summary` +
        `\nSymptoms: ${state.symptoms}` +
        `\nSpecialty: ${state.specialty}` +
        `\nCountry: ${country}` +
        `\n\nNamed doctors will be assigned once the directory is connected.` +
        `\n\n👉 Reply yes to submit this appointment request, or no to cancel.`,
      appointment: null,
    }
  }

  if (state.step === 'confirm') {
    if (lower.includes('yes')) {
      state.step = 'done'
      state.booked = true
      return {
        reply:
          '📨 Appointment request submitted. A care coordinator will match a specialty doctor and follow up — this is not a confirmed clinic slot yet.',
        appointment: {
          symptoms: state.symptoms,
          doctor: state.doctorLabel || `${state.specialty} · ${state.country}`,
          status: 'requested',
        },
      }
    }
    if (lower.includes('no')) {
      Object.assign(state, blankState())
      return {
        reply: '❌ Booking cancelled. You can describe your symptoms again.',
        appointment: null,
      }
    }
    return { reply: "Please reply with 'yes' or 'no' to submit the appointment request.", appointment: null }
  }

  if (intent === 'unknown' && state.step === 'idle' && ![...msg].some((c) => /[a-zA-Z]/.test(c))) {
    return { reply: 'Please describe your symptoms so I can assist you.', appointment: null }
  }

  if (intent === 'booking' && !state.symptoms) {
    return {
      reply: 'Please describe your symptoms first, then I will show matching specialty doctors to choose from.',
      appointment: null,
    }
  }

  return beginSpecialtySelection(state, msg)
}
