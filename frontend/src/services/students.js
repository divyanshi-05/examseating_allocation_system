import api from './api.js'

export const listStudents = (signal) => api.get('/students/', { signal })
export const listDepartments = (signal) => api.get('/departments/', { signal })
export const getStudent = (id, signal) => api.get(`/students/${id}`, { signal })
export const addStudent = (student) => api.post('/students/', student)
export const updateStudent = (id, student) => api.put(`/students/${id}`, student)
export const deleteStudent = (id) => api.delete(`/students/${id}`)

export function importStudents(file) {
  const data = new FormData()
  data.append('file', file)
  return api.post('/students/import', data, { timeout: 120000 })
}
