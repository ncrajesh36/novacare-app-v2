import { api } from './apiClient'
import { processChat } from '../../backend/lib/chatEngine.js'

export function processLocalChat(sessionId, message) {
  return processChat(`local:${sessionId}`, message).reply
}

export async function askChat(message, sessionId = 'patient') {
  try {
    const data = await api('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message, session_id: sessionId }),
    })
    if (typeof data.reply === 'string') return data.reply
  } catch {
    // Fall back for offline/static previews without the API host.
  }
  return processLocalChat(sessionId, message)
}

export async function loadChatHistory(sessionId = 'patient') {
  try {
    const data = await api(`/api/chat?session_id=${encodeURIComponent(sessionId)}`)
    if (Array.isArray(data.messages) && data.messages.length) {
      return data.messages.map((m) => ({ from: m.from, text: m.text }))
    }
  } catch {
    // ignore
  }
  return null
}
