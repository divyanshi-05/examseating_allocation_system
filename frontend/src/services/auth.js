import api from './api.js'

export function loginAdmin(username, password) {
  return api.post('/auth/login', { username, password }, { skipAdminAuth: true })
}

export function logoutAdmin() {
  return api.post('/auth/logout')
}
