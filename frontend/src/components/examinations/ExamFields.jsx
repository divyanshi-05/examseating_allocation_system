import { useState } from 'react'
import { formatSessionWindow } from '../../utils/examSessions.js'

export default function ExamFields({ detail, lookups }) {
  const [sessionId, setSessionId] = useState(String(detail?.session_id ?? ''))
  const session = lookups.sessions.find(({ id }) => String(id) === sessionId)
  return (
    <>
      <div className="student-filter-field">
        <label htmlFor="exam-subject">Subject</label>
        <select id="exam-subject" name="subject_id" required defaultValue={detail?.subject_id ?? ''}>
          <option value="" disabled>Select a subject</option>
          {lookups.subjects.map(({ id, code, name }) => <option key={id} value={id}>{code} · {name}</option>)}
        </select>
      </div>
      <div className="student-filter-field">
        <label htmlFor="exam-session">Examination session</label>
        <select id="exam-session" name="session_id" required value={sessionId}
          onChange={(event) => setSessionId(event.target.value)} aria-describedby="exam-session-time">
          <option value="" disabled>Select a session</option>
          {lookups.sessions.map((slot) => <option key={slot.id} value={slot.id}>#{slot.id} · {formatSessionWindow(slot)}</option>)}
        </select>
      </div>
      <p id="exam-session-time" className="muted exam-session-preview">
        {session ? formatSessionWindow(session) : 'Session times are shown in Asia/Kolkata (IST).'}
      </p>
    </>
  )
}
