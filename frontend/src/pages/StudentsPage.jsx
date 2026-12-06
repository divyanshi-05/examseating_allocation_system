import { useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Plus, RefreshCw, Trash2, Upload } from 'lucide-react'
import StudentDelete from '../components/students/StudentDelete.jsx'
import StudentEditor from '../components/students/StudentEditor.jsx'
import StudentErrors from '../components/students/StudentErrors.jsx'
import StudentImport from '../components/students/StudentImport.jsx'
import useStudentDirectory from '../hooks/useStudentDirectory.js'
import '../styles/students.css'

const columns = [
  ['enrollment_no', 'Enrollment number'], ['name', 'Student name'], ['department', 'Department'],
  ['semester', 'Semester'], ['email', 'Email'], ['phone', 'Phone number'],
]
const semesters = Array.from({ length: 8 }, (_, index) => index + 1)
const textOrder = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })

export default function StudentsPage() {
  const { students, departments, studentError, departmentError, loadingStudents, loadingDepartments, refresh } = useStudentDirectory()
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [semester, setSemester] = useState('')
  const [sort, setSort] = useState({ key: 'department', direction: 'ascending' })
  const [size, setSize] = useState(10)
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState('')

  const query = search.trim().toLowerCase()
  const matches = students?.filter((student) =>
    (!department || String(student.department_id) === department) &&
    (!semester || String(student.semester) === semester) &&
    (!query || [student.name, student.enrollment_no].some((value) => value.toLowerCase().includes(query))),
  ).sort((a, b) => {
    const comparison = textOrder.compare(a[sort.key] ?? '', b[sort.key] ?? '')
    return comparison * (sort.direction === 'ascending' ? 1 : -1) || a.id - b.id
  })
  const pageCount = Math.max(1, Math.ceil((matches?.length ?? 0) / size))
  const currentPage = Math.min(page, pageCount)
  const start = (currentPage - 1) * size
  const rows = matches?.slice(start, start + size)
  const busy = loadingStudents || loadingDepartments

  function changeFilter(setter) {
    return (event) => {
      setter(event.target.value)
      setPage(1)
    }
  }

  function clearFilters() {
    setSearch('')
    setDepartment('')
    setSemester('')
    setPage(1)
  }

  function open(next) {
    setNotice('')
    setDialog(next)
  }

  function completed(message, close = true) {
    if (close) setDialog(null)
    setNotice(message)
    refresh()
  }

  const close = () => setDialog(null)

  return (
    <div className="students-page">
      <div className="student-toolbar">
        <p className="muted">Manage student records and import enrollment lists.</p>
        <div className="student-actions">
          <button type="button" className="secondary-button" onClick={refresh} disabled={busy}>
            <RefreshCw size={16} className={busy ? 'spin' : undefined} aria-hidden="true" /> Refresh
          </button>
          <button type="button" className="secondary-button" onClick={() => open({ type: 'import' })}>
            <Upload size={16} aria-hidden="true" /> Bulk import
          </button>
          <button type="button" className="primary-button student-primary" disabled={!departments?.length}
            onClick={() => open({ type: 'add' })}>
            <Plus size={17} aria-hidden="true" /> Add student
          </button>
        </div>
      </div>
      {notice && <p className="student-success" role="status">{notice}</p>}
      <StudentErrors error={studentError} />
      <StudentErrors error={departmentError && new Error(`Departments could not load. ${departmentError.message}`)} />
      {departments?.length === 0 && <p className="notice">No departments are configured. A department is required to add or edit a student.</p>}

      <section className="student-panel" aria-label="Student directory">
        <div className="student-filters">
          <label>Search students<input type="search" value={search} onChange={changeFilter(setSearch)} placeholder="Name or enrollment number" /></label>
          <div className="student-filter-field"><label htmlFor="student-department-filter">Department</label>
            <select id="student-department-filter" value={department} onChange={changeFilter(setDepartment)} disabled={!departments?.length}>
              <option value="">All departments</option>
              {departments?.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
            </select>
          </div>
          <div className="student-filter-field"><label htmlFor="student-semester-filter">Semester</label>
            <select id="student-semester-filter" value={semester} onChange={changeFilter(setSemester)}>
              <option value="">All semesters</option>
              {semesters.map((value) => <option value={value} key={value}>{value}</option>)}
            </select>
          </div>
          <button type="button" className="secondary-button" onClick={clearFilters}
            disabled={!search && !department && !semester}>Clear filters</button>
        </div>
        <p className="student-count muted" aria-live="polite">
          {loadingStudents ? 'Loading students…' : students ? `${matches.length} filtered · ${students.length} total` : 'Student count unavailable.'}
        </p>
        {loadingStudents ? (
          <div className="student-loading" aria-hidden="true"><span /><span /><span /></div>
        ) : rows?.length ? (
          <div className="student-table-scroll" role="region" aria-label="Scrollable student table" tabIndex={0}>
            <table className="student-table" aria-label="Students">
              <thead><tr>
                <th scope="col">No.</th>
                {columns.map(([key, label]) => {
                  const direction = sort.key === key ? sort.direction : undefined
                  const Icon = direction === 'ascending' ? ArrowUp : direction === 'descending' ? ArrowDown : ArrowUpDown
                  return (
                    <th scope="col" key={key} aria-sort={direction}>
                      <button type="button" onClick={() => {
                        setSort({ key, direction: direction === 'ascending' ? 'descending' : 'ascending' })
                        setPage(1)
                      }}>{label}<Icon size={14} aria-hidden="true" /></button>
                    </th>
                  )
                })}
                <th scope="col">Actions</th>
              </tr></thead>
              <tbody>{rows.map((student, index) => (
                <tr key={student.id}>
                  <td>{start + index + 1}</td>
                  <th scope="row">{student.enrollment_no}</th>
                  <td>{student.name}</td>
                  <td>{student.department}</td>
                  <td>{student.semester}</td>
                  <td>{student.email || '—'}</td>
                  <td>{student.phone || '—'}</td>
                  <td>
                    <div className="student-row-actions">
                      <button type="button" className="icon-button" disabled={!departments?.length}
                        aria-label={`Edit ${student.enrollment_no}`} onClick={() => open({ type: 'edit', student })}><Pencil size={16} aria-hidden="true" /></button>
                      <button type="button" className="icon-button" aria-label={`Delete ${student.enrollment_no}`}
                        onClick={() => open({ type: 'delete', student })}><Trash2 size={16} aria-hidden="true" /></button>
                    </div>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : (
          <p className="student-empty">{studentError ? 'The directory could not be loaded. Use Refresh to try again.' : students?.length ? 'No students match these filters.' : 'No students have been added yet.'}</p>
        )}
        <div className="student-pagination">
          <label>Rows per page
            <select value={size} onChange={(event) => { setSize(Number(event.target.value)); setPage(1) }}>
              {[10, 25, 50, 100].map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <div className="student-actions">
            <button type="button" className="secondary-button" disabled={loadingStudents || currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}>Previous</button>
            <span>Page {currentPage} of {pageCount}</span>
            <button type="button" className="secondary-button" disabled={loadingStudents || currentPage >= pageCount}
              onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>
        </div>
      </section>
      {(dialog?.type === 'edit' || dialog?.type === 'add') && (
        <StudentEditor id={dialog.student?.id} departments={departments} onClose={close} onSuccess={completed} />
      )}
      {dialog?.type === 'delete' && <StudentDelete student={dialog.student} onClose={close} onSuccess={completed} />}
      {dialog?.type === 'import' && <StudentImport departments={departments} onClose={close} onSuccess={completed} />}
    </div>
  )
}
