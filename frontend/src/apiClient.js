export async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    let message = text || `Request failed (${response.status})`
    try {
      const parsed = JSON.parse(text)
      if (parsed?.error) message = String(parsed.error)
    } catch {
      // keep raw text
    }
    throw new Error(message)
  }
  return response.json()
}
