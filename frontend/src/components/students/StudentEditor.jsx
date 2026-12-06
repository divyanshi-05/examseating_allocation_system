import { useEffect, useRef, useState } from 'react'
import { addStudent, getStudent, updateStudent } from '../../services/students.js'
import StudentDialog from './StudentDialog.jsx'
import StudentErrors from './StudentErrors.jsx'

const semesters = Array.from({ length: 8 }, (_, index) => index + 1)

export default function StudentEditor({ id, departments, onClose, onSuccess }) {
  const [detail, setDetail] = useState(null)
  const [detailError, setDetailError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState(null)
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)
  const editing = id != null

  useEffect(() => {
    if (id == null) return
    const controller = new AbortController()
    getStudent(id, controller.signal).then(
      (student) => { if (!controller.signal.aborted) setDetail(student) },
      (failure) => { if (!controller.signal.aborted) setDetailError(failure) },
    )
    return () => controller.abort()
  }, [id, attempt])

  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return
    const data = new FormData(event.currentTarget)
    const text = (key) => String(data.get(key) ?? '').trim()
    const student = {
      enrollment_no: text('enrollment_no'), name: text('name'),
      department_id: Number(data.get('department_id')), semester: Number(data.get('semester')),
      email: text('email') || null, phone: text('phone') || null,
    }
    if (!student.enrollment_no || !student.name || !student.department_id || !student.semester) {
      setError(new Error('Enter an enrollment number and name, and select a department and semester.'))
      return
    }

    submitting.current = true
    setPending(true)
    setError(null)
    try {
      if (editing) await updateStudent(id, student)
      else await addStudent(student)
      onSuccess(editing ? 'Student updated.' : 'Student added.')
    } catch (failure) {
      setError(failure)
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  return (
    <StudentDialog title={editing ? 'Edit student' : 'Add student'} pending={pending} onClose={onClose}>
      {editing && !detail ? (
        <div className="student-dialog-body">
          {detailError ? (
            <>
              <StudentErrors error={detailError} />
              <button type="button" className="secondary-button" onClick={() => {
                setDetailError(null)
                setAttempt((current) => current + 1)
              }}>Retry loading student</button>
            </>
          ) : <p role="status">Loading student…</p>}
        </div>
      ) : (
        <form className="student-dialog-body" onSubmit={submit} aria-busy={pending}>
          <StudentErrors error={error} />
          <fieldset className="student-form-grid" disabled={pending}>
            <label>Enrollment number<input name="enrollment_no" defaultValue={detail?.enrollment_no} required maxLength={30} /></label>
            <label>Full name<input name="name" defaultValue={detail?.name} required maxLength={150} /></label>
            <div className="student-filter-field"><label htmlFor="student-department-input">Department</label>
              <select id="student-department-input" name="department_id" defaultValue={detail?.department_id ?? ''} required>
                <option value="">Select department</option>
                {departments.map(({ id, name, code }) => <option value={id} key={id}>{name} ({code})</option>)}
              </select>
            </div>
            <div className="student-filter-field"><label htmlFor="student-semester-input">Semester</label>
              <select id="student-semester-input" name="semester" defaultValue={detail?.semester ?? ''} required>
                <option value="">Select semester</option>
                {semesters.map((semester) => <option key={semester}>{semester}</option>)}
              </select>
            </div>
            <label>Email (optional)<input name="email" type="email" defaultValue={detail?.email ?? ''} maxLength={150} /></label>
            <label>Phone number (optional)<input name="phone" type="tel" defaultValue={detail?.phone ?? ''} maxLength={15} /></label>
          </fieldset>
          <footer className="student-dialog-actions">
            <button type="button" className="secondary-button" onClick={onClose} disabled={pending}>Cancel</button>
            <button type="submit" className="primary-button" disabled={pending}>{pending ? 'Saving…' : 'Save student'}</button>
          </footer>
        </form>
      )}
    </StudentDialog>
  )
}
