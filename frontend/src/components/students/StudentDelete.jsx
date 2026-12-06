import { useRef, useState } from 'react'
import { deleteStudent } from '../../services/students.js'
import StudentDialog from './StudentDialog.jsx'
import StudentErrors from './StudentErrors.jsx'

export default function StudentDelete({ student, onClose, onSuccess }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)
  const submitting = useRef(false)

  async function remove() {
    if (submitting.current) return
    submitting.current = true
    setPending(true)
    setError(null)
    try {
      await deleteStudent(student.id)
      onSuccess('Student deleted.')
    } catch (failure) {
      setError(failure)
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  return (
    <StudentDialog title="Delete student" pending={pending} onClose={onClose}>
      <div className="student-dialog-body" aria-busy={pending}>
        <p>Delete <strong>{student.name}</strong> ({student.enrollment_no}) from the directory?</p>
        <StudentErrors error={error} />
        <footer className="student-dialog-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={pending}>Cancel</button>
          <button type="button" className="student-danger" onClick={remove} disabled={pending}>{pending ? 'Deleting…' : 'Delete student'}</button>
        </footer>
      </div>
    </StudentDialog>
  )
}
