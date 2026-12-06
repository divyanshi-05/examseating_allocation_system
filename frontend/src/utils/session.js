const storageKey = 'exam-admin-session'

export function loadSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(storageKey))
    if (typeof session?.token === 'string' && session.token && session.expiresAt > Date.now()) {
      return session
    }
    sessionStorage.removeItem(storageKey)
  } catch {
    // An unavailable or invalid storage entry is treated as a signed-out session.
  }
  return null
}

export function storeSession(session) {
  sessionStorage.setItem(storageKey, JSON.stringify(session))
}

export function clearSession() {
  sessionStorage.removeItem(storageKey)
}
