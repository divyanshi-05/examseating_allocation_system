import { useEffect, useState } from 'react'
import { Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import ManagementPage from '../components/management/ManagementPage.jsx'
import ExamFields from '../components/examinations/ExamFields.jsx'
import Errors from '../components/students/StudentErrors.jsx'
import { examSessions, subjects } from '../services/examCatalog.js'
import { examRecords } from '../services/examinations.js'
import { formatExamDate, formatExamTime } from '../utils/dashboard.js'
import { formatSessionWindow, kolkataInput, sessionStatus } from '../utils/examSessions.js'
import '../styles/examinations.css'

const order = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
const states = ['Upcoming', 'Ongoing', 'Completed']
const empty = []

function RegistrationLink({ record }) {
  return <Link className="icon-button" to={`/examinations/${record.id}/registrations`}
    aria-label={`Manage registrations for examination #${record.id}`} title="Manage registrations">
    <Users size={16} aria-hidden="true" />
  </Link>
}

export default function ExaminationsPage() {
  const [lookups, setLookups] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [lookupError, setLookupError] = useState(null)
  const [now, setNow] = useState(Date.now)
  const [search, setSearch] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [date, setDate] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    Promise.all([subjects.list(signal), examSessions.list(signal)]).then(
      ([subjectList, sessionList]) => {
        if (signal.aborted) return
        setLookups({
          subjects: [...subjectList].sort((a, b) => order.compare(a.code, b.code)),
          sessions: [...sessionList].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at)),
        })
      },
      (error) => { if (!signal.aborted) setLookupError(error) },
    )
    return () => controller.abort()
  }, [attempt])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000)
    return () => window.clearInterval(timer)
  }, [])

  const subjectById = new Map((lookups?.subjects ?? empty).map((subject) => [subject.id, subject]))
  const sessionById = new Map((lookups?.sessions ?? empty).map((session) => [session.id, session]))
  const subject = (exam) => subjectById.get(exam.subject_id)
  const session = (exam) => sessionById.get(exam.session_id)
  const starts = (exam) => Date.parse(session(exam)?.starts_at)
  const query = search.trim().toLowerCase()
  const config = {
    api: examRecords,
    noun: 'Examination',
    addLabel: 'Schedule examination',
    addDisabled: !lookups?.subjects.length || !lookups?.sessions.length,
    editDisabled: !lookups?.subjects.length || !lookups?.sessions.length,
    description: 'Schedule subjects into exam sessions and manage student registrations. Times are shown in IST.',
    emptyMessage: 'No examinations have been scheduled yet.',
    defaultSort: 'start',
    identify: ({ id }) => `examination #${id}`,
    saveConflictMessage: 'Record conflicts with existing or linked data',
    saveConflictHint: 'A subject can be scheduled only once per session.',
    FormFields: ExamFields,
    RowActions: RegistrationLink,
    payload(form) {
      const subject_id = Number(form.get('subject_id'))
      const session_id = Number(form.get('session_id'))
      if (!subjectById.has(subject_id) || !sessionById.has(session_id)) throw new Error('Select a valid subject and session.')
      return { subject_id, session_id }
    },
    columns: [
      { key: 'id', label: 'Examination ID', compare: (a, b) => a.id - b.id },
      { key: 'code', label: 'Subject code', compare: (a, b) => order.compare(subject(a)?.code ?? '', subject(b)?.code ?? ''),
        render: (exam) => subject(exam)?.code ?? 'Unavailable' },
      { key: 'name', label: 'Subject name', compare: (a, b) => order.compare(subject(a)?.name ?? '', subject(b)?.name ?? ''),
        render: (exam) => subject(exam)?.name ?? 'Unavailable' },
      { key: 'date', label: 'Examination date', render: (exam) => session(exam) ? formatExamDate(starts(exam)) : 'Unavailable' },
      { key: 'start', label: 'Start time', compare: (a, b) => (starts(a) || 0) - (starts(b) || 0),
        render: (exam) => session(exam) ? formatExamTime(starts(exam)) : 'Unavailable' },
      { key: 'end', label: 'End time', render: (exam) => {
        if (!session(exam)) return 'Unavailable'
        const end = Date.parse(session(exam).ends_at)
        const endDate = formatExamDate(end)
        return formatExamDate(starts(exam)) === endDate ? formatExamTime(end) : `${formatExamTime(end)} · ${endDate}`
      } },
      { key: 'registered', label: 'Registered students', render: (exam) => exam.registrationCount ?? 'Unavailable' },
      { key: 'status', label: 'Status', render: (exam) => {
        if (!session(exam)) return 'Unavailable'
        const state = sessionStatus(session(exam), now)
        return <span className={`session-status ${state.toLowerCase()}`}>{state}</span>
      } },
    ],
  }

  return (
    <>
      {lookupError && <div className="exam-lookup-message">
        <Errors error={lookupError} />
        <button className="secondary-button" type="button" onClick={() => {
          setLookupError(null)
          setAttempt((current) => current + 1)
        }}>Retry subjects and sessions</button>
      </div>}
      {!lookups && !lookupError && <p className="muted" role="status">Loading subjects and sessions…</p>}
      {lookups && config.addDisabled && <p className="notice">Create at least one subject and exam session before scheduling.</p>}
      <ManagementPage config={config} lookups={lookups} filterKey={JSON.stringify([query, sessionId, date, status])}
        matches={(exam) => (!query || [subject(exam)?.code, subject(exam)?.name].some((value) => value?.toLowerCase().includes(query))) &&
          (!sessionId || String(exam.session_id) === sessionId) &&
          (!date || (session(exam) && kolkataInput(session(exam).starts_at).slice(0, 10) === date)) &&
          (!status || (session(exam) && sessionStatus(session(exam), now) === status))}
        filters={<div className="exam-filter-grid">
          <label>Search by subject<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <div className="student-filter-field">
            <label htmlFor="exam-session-filter">Session</label>
            <select id="exam-session-filter" value={sessionId} onChange={(event) => setSessionId(event.target.value)}>
              <option value="">All sessions</option>
              {lookups?.sessions.map((slot) => <option key={slot.id} value={slot.id}>#{slot.id} · {formatSessionWindow(slot)}</option>)}
            </select>
          </div>
          <label>Date (IST)<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
          <div className="student-filter-field">
            <label htmlFor="exam-status-filter">Status</label>
            <select id="exam-status-filter" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {states.map((state) => <option key={state}>{state}</option>)}
            </select>
          </div>
          <button type="button" className="secondary-button" disabled={!search && !sessionId && !date && !status}
            onClick={() => { setSearch(''); setSessionId(''); setDate(''); setStatus('') }}>Clear filters</button>
        </div>} />
    </>
  )
}
