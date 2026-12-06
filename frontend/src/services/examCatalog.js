import api from './api.js'

export function resource(path) {
  return {
    list: (signal) => api.get(`${path}/`, { signal }),
    read: (id, signal) => api.get(`${path}/${id}`, { signal }),
    create: (data) => api.post(`${path}/`, data),
    update: (id, data) => api.put(`${path}/${id}`, data),
    remove: (id) => api.delete(`${path}/${id}`),
  }
}

export const subjects = resource('/subjects')
export const examSessions = resource('/exam-sessions')
