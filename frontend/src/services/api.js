import axios from 'axios'
import { normalizeApiError } from '../utils/apiError.js'
import { clearSession, loadSession } from '../utils/session.js'

export const sessionInvalidatedEvent = 'exam-admin-session-invalidated'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8000',
  timeout: 15000,
  allowAbsoluteUrls: false,
})

api.interceptors.request.use((config) => {
  if (!config.skipAdminAuth) {
    const session = loadSession()
    if (session) config.headers.set('Authorization', `Bearer ${session.token}`)
  }
  return config
})

api.interceptors.response.use(
  (response) => response.status === 204 ? undefined : response.data,
  (error) => {
    const currentToken = loadSession()?.token
    const requestToken = error.config?.headers?.get('Authorization')
    if (error.response?.status === 401 && !error.config?.skipAdminAuth &&
        (!currentToken || requestToken === `Bearer ${currentToken}`)) {
      clearSession()
      window.dispatchEvent(new Event(sessionInvalidatedEvent))
    }
    return Promise.reject(normalizeApiError(error))
  },
)

export default api
