const timezone = 'Asia/Kolkata'
const date = new Intl.DateTimeFormat('en-IN', { timeZone: timezone, dateStyle: 'medium' })
const time = new Intl.DateTimeFormat('en-IN', { timeZone: timezone, hour: 'numeric', minute: '2-digit' })

export const formatExamDate = (value) => date.format(value)
export const formatExamTime = (value) => time.format(value)

export function groupStudents(students, departments) {
  const departmentCounts = new Map()
  const semesterCounts = Array(8).fill(0)
  for (const student of students) {
    departmentCounts.set(student.department_id, (departmentCounts.get(student.department_id) ?? 0) + 1)
    if (Number.isInteger(student.semester) && student.semester >= 1 && student.semester <= 8) {
      semesterCounts[student.semester - 1]++
    }
  }
  return {
    departments: departments.map(({ id, code }) => ({
      label: code, students: departmentCounts.get(id) ?? 0,
    })).sort((a, b) => a.label.localeCompare(b.label)),
    semesters: semesterCounts.map((students, index) => ({ label: String(index + 1), students })),
  }
}

export function summarizeRooms(rooms, roomSeats) {
  return rooms?.map(({ id, code, capacity }) => ({
    label: code, capacity, configured: roomSeats.get(id)?.data?.length,
  }))
}

export function summarizeExams(exams, subjects, sessions, now) {
  const subjectById = new Map(subjects.map((subject) => [subject.id, subject]))
  const sessionsById = new Map(sessions.map((session) => [session.id, session]))
  const rows = []
  let incomplete = 0
  for (const exam of exams) {
    const session = sessionsById.get(exam.session_id)
    const start = Date.parse(session?.starts_at)
    const end = Date.parse(session?.ends_at)
    if (end <= now) continue
    const subject = subjectById.get(exam.subject_id)
    if (!subject || !Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      incomplete++
      continue
    }
    rows.push({ id: exam.id, subject, start, end, status: start <= now ? 'Ongoing' : 'Upcoming' })
  }
  return { rows: rows.sort((a, b) => a.start - b.start || a.id - b.id), incomplete }
}
