import api from './api.js'
import { countRecords } from './countRecords.js'
import { resource } from './examCatalog.js'

const examinations = resource('/exams')
const registrationPath = (examId) => `/exams/${examId}/registrations`

export const listRegistrations = (examId, signal) => api.get(registrationPath(examId), { signal })
export const registerStudent = (examId, studentId, signal) =>
  api.post(registrationPath(examId), { student_id: studentId }, { signal })
export const removeRegistration = (examId, registrationId, signal) =>
  api.delete(`${registrationPath(examId)}/${registrationId}`, { signal })

export const examRecords = {
  ...examinations,
  async list(signal) {
    return countRecords(await examinations.list(signal), listRegistrations, 'registrationCount', signal)
  },
}
