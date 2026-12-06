import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, RefreshCw, UserPlus, UserMinus } from 'lucide-react'
import Dialog from '../components/students/StudentDialog.jsx'
import Errors from '../components/students/StudentErrors.jsx'
import { listRegistrations, registerStudent, removeRegistration } from '../services/examinations.js'
import { listDepartments, listStudents } from '../services/students.js'
import '../styles/examinations.css'

const semesters = Array.from({ length: 8 }, (_, index) => index + 1)

function StudentCells({ student, fallback }) {
  return (
    <>
      <th scope="row">{student?.enrollment_no ?? 'Unavailable'}</th>
      <td>{student?.name ?? fallback}</td>
      <td>{student?.department ?? '—'}</td>
      <td>{student?.semester ?? '—'}</td>
    </>
  )
}

function RegistrationResult({ batch, busy }) {
  if (!batch) return null
  const { total, done, failures } = batch
  const successful = done - failures.length
  return (
    <section className="student-panel registration-result" aria-label="Registration results">
      <p role="status">Processed {done} of {total} · {successful} registered · {failures.length} unsuccessful</p>
      {busy && <progress aria-label="Registration progress" max={total} value={done} />}
      {!!failures.length && <ul>{failures.map(({ student, message }) => (
        <li key={student.id}><strong>{student.enrollment_no} · {student.name}</strong> — {message}</li>
      ))}</ul>}
    </section>
  )
}

export default function ExamRegistrationsPage() {
  const { examId } = useParams()
  return <RegistrationWorkspace key={examId} examId={examId} />
}

function RegistrationWorkspace({ examId }) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [semester, setSemester] = useState('')
  const [selected, setSelected] = useState(() => new Set())
  const [batch, setBatch] = useState(null)
  const [busy, setBusy] = useState(false)
  const [removal, setRemoval] = useState(null)
  const [removeError, setRemoveError] = useState(null)
  const [notice, setNotice] = useState('')
  const active = useRef(null)
  const loading = result?.version !== version
  const refresh = () => setVersion((previous) => previous + 1)

  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    Promise.all([listRegistrations(examId, signal), listStudents(signal), listDepartments(signal)]).then(
      ([registrations, students, departments]) => {
        if (!signal.aborted) setResult({ version, registrations, students,
          departments: [...departments].sort((a, b) => a.name.localeCompare(b.name)) })
      },
      (error) => { if (!signal.aborted) setResult({ version, error }) },
    )
    return () => controller.abort()
  }, [examId, version])

  const registered = new Set(result?.registrations?.map(({ student_id }) => student_id))
  const studentById = new Map(result?.students?.map((student) => [student.id, student]))
  const query = search.trim().toLowerCase()
  const available = result?.students?.filter((student) => !registered.has(student.id)) ?? []
  const filtered = available.filter((student) =>
    (!department || String(student.department_id) === department) &&
    (!semester || String(student.semester) === semester) &&
    (!query || [student.name, student.enrollment_no].some((value) => value.toLowerCase().includes(query))),
  )
  const chosen = available.filter(({ id }) => selected.has(id))
  const allFilteredSelected = filtered.length > 0 && filtered.every(({ id }) => selected.has(id))
  const canWrite = !busy && !loading && !result?.error

  function toggle(ids, checked) {
    setSelected((previous) => {
      const next = new Set(previous)
      for (const id of ids) {
        if (checked) next.add(id)
        else next.delete(id)
      }
      return next
    })
  }

  async function register(students) {
    if (!canWrite || !students.length || active.current) return
    const controller = new AbortController()
    const { signal } = controller
    active.current = controller
    setNotice('')
    setBusy(true)
    const total = students.length
    let done = 0
    let failures = []
    const successful = []
    setBatch({ total, done, failures })
    try {
      for (const student of students) {
        if (signal.aborted) break
        try {
          await registerStudent(examId, student.id, signal)
          successful.push(student.id)
        } catch (error) {
          if (signal.aborted || error.status === 401) break
          const hint = error.status === 409 && !error.message.toLowerCase().includes('approved')
            ? ' The student may already be registered for an examination in this session.'
            : !error.status ? ' Check the refreshed registrations before retrying.' : ''
          failures = [...failures, { student, message: error.message + hint }]
        }
        done++
        if (!signal.aborted) setBatch({ total, done, failures })
      }
    } finally {
      active.current = null
      if (!signal.aborted) {
        toggle(successful, false)
        setBusy(false)
        refresh()
      }
    }
  }

  async function remove(event) {
    event.preventDefault()
    if (!removal || !canWrite || active.current) return
    const controller = new AbortController()
    active.current = controller
    setBusy(true)
    setRemoveError(null)
    try {
      await removeRegistration(examId, removal.id, controller.signal)
      if (!controller.signal.aborted) {
        setRemoval(null)
        setNotice('Registration removed.')
        setBatch(null)
        refresh()
      }
    } catch (error) {
      if (!controller.signal.aborted) setRemoveError(error)
    } finally {
      active.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return (
    <div className="students-page">
      <div className="student-toolbar">
        <Link className="secondary-button exam-back" to="/examinations"><ArrowLeft size={16} aria-hidden="true" /> Examinations</Link>
        <p className="muted">Examination #{examId}</p>
        <button className="secondary-button" type="button" disabled={busy || loading} onClick={refresh}>
          <RefreshCw size={16} aria-hidden="true" /> Refresh
        </button>
      </div>
      {notice && <p className="student-success" role="status">{notice}</p>}
      <RegistrationResult batch={batch} busy={busy && !removal} />
      {loading ? <p role="status" className="muted">Loading student registrations…</p>
        : result?.error ? <Errors error={result.error} /> : (
          <>
            <section className="student-panel" aria-labelledby="registered-heading">
              <h2 id="registered-heading" className="registration-heading">Registered students ({result.registrations.length})</h2>
              {result.registrations.length ? (
                <div className="student-table-scroll" tabIndex={0} role="region" aria-label="Registered students table">
                  <table className="student-table catalog-table">
                    <thead><tr><th scope="col">Enrollment number</th><th scope="col">Student name</th><th scope="col">Department</th><th scope="col">Semester</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
                    <tbody>{result.registrations.map((registration) => {
                      const student = studentById.get(registration.student_id)
                      return (
                        <tr key={registration.id}>
                          <StudentCells student={student} fallback={`Student #${registration.student_id}`} />
                          <td><span className="session-status ongoing">Registered</span></td>
                          <td><button type="button" className="icon-button" disabled={!canWrite}
                            aria-label={`Remove registration for ${student?.enrollment_no ?? registration.student_id}`} onClick={() => {
                              setRemoveError(null)
                              setNotice('')
                              setRemoval(registration)
                            }}><UserMinus size={17} aria-hidden="true" /></button></td>
                        </tr>
                      )
                    })}</tbody>
                  </table>
                </div>
              ) : <p className="student-empty">No students are registered for this examination.</p>}
            </section>
            <section className="student-panel" aria-labelledby="available-heading">
              <h2 id="available-heading" className="registration-heading">Available students</h2>
              <div className="student-filters catalog-filters">
                <label>Search students<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
                <div className="student-filter-field">
                  <label htmlFor="registration-department">Department</label>
                  <select id="registration-department" value={department} onChange={(event) => setDepartment(event.target.value)}>
                    <option value="">All departments</option>
                    {result.departments.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                  </select>
                </div>
                <div className="student-filter-field">
                  <label htmlFor="registration-semester">Semester</label>
                  <select id="registration-semester" value={semester} onChange={(event) => setSemester(event.target.value)}>
                    <option value="">All semesters</option>
                    {semesters.map((value) => <option key={value}>{value}</option>)}
                  </select>
                </div>
              </div>
              <div className="registration-controls student-toolbar">
                <label className="registration-check"><input type="checkbox" checked={allFilteredSelected}
                  disabled={!canWrite || !filtered.length} onChange={(event) => toggle(filtered.map(({ id }) => id), event.target.checked)} /> Select all filtered ({filtered.length})</label>
                <div className="student-actions">
                  <span className="muted">{chosen.length} selected across filters</span>
                  <button type="button" className="secondary-button" disabled={!canWrite || !chosen.length}
                    onClick={() => setSelected(new Set())}>Clear selection</button>
                  <button type="button" className="primary-button student-primary" disabled={!canWrite || !chosen.length}
                    onClick={() => register(chosen)}>Register selected</button>
                </div>
              </div>
              <p className="student-count muted">Requests are sent one student at a time. Successful registrations are saved even if others fail.</p>
              {filtered.length ? (
                <div className="student-table-scroll" tabIndex={0} role="region" aria-label="Available students table">
                  <table className="student-table catalog-table">
                    <thead><tr><th scope="col">Select</th><th scope="col">Enrollment number</th><th scope="col">Student name</th><th scope="col">Department</th><th scope="col">Semester</th><th scope="col">Actions</th></tr></thead>
                    <tbody>{filtered.map((student) => (
                      <tr key={student.id}>
                        <td><input type="checkbox" aria-label={`Select ${student.enrollment_no}`} disabled={!canWrite}
                          checked={selected.has(student.id)} onChange={(event) => toggle([student.id], event.target.checked)} /></td>
                        <StudentCells student={student} />
                        <td><button type="button" className="icon-button" disabled={!canWrite}
                          aria-label={`Register ${student.enrollment_no}`} onClick={() => register([student])}><UserPlus size={17} aria-hidden="true" /></button></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              ) : <p className="student-empty">No available students match these filters.</p>}
            </section>
          </>
        )}
      {removal && (
        <Dialog title="Remove registration" pending={busy} onClose={() => setRemoval(null)}>
          <form className="student-dialog-body" onSubmit={remove} aria-busy={busy}>
            <p>Remove <strong>{studentById.get(removal.student_id)?.name ?? `student #${removal.student_id}`}</strong> from this examination?</p>
            <Errors error={removeError} />
            <div className="student-dialog-actions">
              <button className="secondary-button" type="button" disabled={busy} onClick={() => setRemoval(null)}>Cancel</button>
              <button className="student-danger" type="submit" disabled={busy}>{busy ? 'Removing…' : 'Remove registration'}</button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}
