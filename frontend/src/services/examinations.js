import api from './api.js'
import { resource } from './examCatalog.js'

const examinations = resource('/exams')
const registrationPath = (examId) => `/exams/${examId}/registrations`

export const listRegistrations = (examId, signal) => api.get(registrationPath(examId), { signal })
export const registerStudent = (examId, studentId, signal) =>
  api.post(registrationPath(examId), { student_id: studentId }, { signal })
export const removeRegistration = (examId, registrationId, signal) =>
  api.delete(`${registrationPath(examId)}/${registrationId}`, { signal })

// There is no count endpoint. Limit simultaneous registration reads on large lists.
async function listWithRegistrationCounts(signal) {
  const records = await examinations.list(signal)
  const counted = [...records]
  let next = 0
  async function worker() {
    while (!signal.aborted && next < records.length) {
      const index = next++
      const exam = records[index]
      try {
        const registrations = await listRegistrations(exam.id, signal)
        counted[index] = { ...exam, registrationCount: registrations.length }
      } catch {
        counted[index] = exam
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, records.length) }, worker))
  return counted
}

export const examRecords = { ...examinations, list: listWithRegistrationCounts }
