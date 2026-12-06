import { useEffect, useState } from 'react'
import ManagementPage from '../components/management/ManagementPage.jsx'
import { examSessions } from '../services/examCatalog.js'
import { formatExamDate, formatExamTime } from '../utils/dashboard.js'
import { kolkataInput, sessionDuration, sessionPayload, sessionStatus } from '../utils/examSessions.js'

const states = { Upcoming: 'upcoming', Ongoing: 'ongoing', Completed: 'completed' }
const config = {
  api: examSessions,
  noun: 'Exam session',
  description: 'Manage session windows in Asia/Kolkata (IST).',
  emptyMessage: 'No exam sessions have been added yet.',
  defaultSort: 'starts_at',
  columns: [
    { key: 'id', label: 'Session ID' },
    { key: 'date', label: 'Examination date', render: ({ starts_at }) => formatExamDate(Date.parse(starts_at)) },
    { key: 'starts_at', label: 'Start time', compare: (a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at),
      render: ({ starts_at }) => formatExamTime(Date.parse(starts_at)) },
    { key: 'ends_at', label: 'End time', render: ({ starts_at, ends_at }) => {
      const end = Date.parse(ends_at)
      const endDate = formatExamDate(end)
      return `${formatExamTime(end)}${endDate !== formatExamDate(Date.parse(starts_at)) ? ` · ${endDate}` : ''}`
    } },
    { key: 'duration', label: 'Duration', render: sessionDuration },
    { key: 'status', label: 'Status', render: (record, now) => {
      const status = sessionStatus(record, now)
      return <span className={`session-status ${states[status]}`}>{status}</span>
    } },
  ],
  fields: [
    { key: 'starts_at', label: 'Start date and time (IST)', type: 'datetime-local', step: 1, format: kolkataInput },
    { key: 'ends_at', label: 'End date and time (IST)', type: 'datetime-local', step: 1, format: kolkataInput },
  ],
  identify: ({ id }) => `session #${id}`,
  payload: sessionPayload,
}

export default function ExamSessionsPage() {
  const [date, setDate] = useState('')
  const [status, setStatus] = useState('')
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <ManagementPage config={config} now={now} filterKey={`${date}:${status}`}
      matches={(session) => (!date || kolkataInput(session.starts_at).slice(0, 10) === date) &&
        (!status || sessionStatus(session, now) === status)}
      filters={<>
        <label>Start date (IST)<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
        <div className="student-filter-field">
          <label htmlFor="session-status-filter">Session status</label>
          <select id="session-status-filter" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            {Object.keys(states).map((value) => <option key={value}>{value}</option>)}
          </select>
        </div>
        <button type="button" className="secondary-button" disabled={!date && !status}
          onClick={() => { setDate(''); setStatus('') }}>Clear filters</button>
      </>} />
  )
}
