import { useEffect, useState } from 'react'
import { AuthContext } from './authContext.js'
import { sessionInvalidatedEvent } from '../services/api.js'
import { loginAdmin, logoutAdmin } from '../services/auth.js'
import { clearSession, loadSession, storeSession } from '../utils/session.js'

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    function invalidate() {
      clearSession()
      setSession(null)
      setNotice('Your session ended. Sign in to continue.')
    }
    window.addEventListener(sessionInvalidatedEvent, invalidate)
    const timer = session && window.setTimeout(
      invalidate, Math.max(0, session.expiresAt - Date.now()),
    )
    return () => {
      window.removeEventListener(sessionInvalidatedEvent, invalidate)
      window.clearTimeout(timer)
    }
  }, [session])

  async function login(username, password) {
    setNotice('')
    const result = await loginAdmin(username, password)
    if (typeof result?.access_token !== 'string' || !result.access_token ||
        !Number.isFinite(result.expires_in) || result.expires_in <= 0) {
      throw new Error('The API returned an invalid login response.')
    }
    const next = {
      token: result.access_token,
      expiresAt: Date.now() + result.expires_in * 1000,
    }
    storeSession(next)
    setSession(next)
  }

  async function logout() {
    try {
      await logoutAdmin()
    } catch (error) {
      if (error.status !== 401) {
        setNotice('Signed out of this browser. The server did not confirm token revocation.')
        return
      }
    } finally {
      clearSession()
      setSession(null)
    }
  }

  return (
    <AuthContext.Provider value={{ session, notice, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
