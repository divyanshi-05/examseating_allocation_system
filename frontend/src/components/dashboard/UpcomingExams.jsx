import { useEffect, useState } from 'react'
import { formatExamDate, formatExamTime, summarizeExams } from '../../utils/dashboard.js'

export default function UpcomingExams({ exams, subjects, sessions }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000)
    return () => window.clearInterval(timer)
  }, [])

  const schedule = exams && subjects && sessions && summarizeExams(exams, subjects, sessions, now)

  return (
    <section className="dashboard-panel" aria-labelledby="upcoming-heading">
      <h2 id="upcoming-heading">Upcoming examinations</h2>
      <p className="dashboard-description">Ongoing and upcoming sessions · Asia/Kolkata</p>
      {!schedule && <p className="dashboard-empty">The examination schedule is unavailable.</p>}
      {schedule?.incomplete > 0 && <p className="notice">{schedule.incomplete} examination record(s) could not be matched to valid schedule data.</p>}
      {schedule && !schedule.rows.length && !schedule.incomplete && (
        <p className="dashboard-empty">No ongoing or upcoming examinations.</p>
      )}
      {schedule?.rows.length > 0 && (
        <div className="dashboard-table-scroll" tabIndex={0} role="region" aria-label="Examination schedule">
          <table className="dashboard-table exam-table" aria-labelledby="upcoming-heading">
            <thead><tr>
              <th scope="col">Subject code</th><th scope="col">Subject name</th><th scope="col">Examination date</th>
              <th scope="col">Start time</th><th scope="col">End time</th><th scope="col">Session status</th>
            </tr></thead>
            <tbody>{schedule.rows.map(({ id, subject, start, end, status }) => {
              const startDate = formatExamDate(start)
              const endDate = formatExamDate(end)
              return (
                <tr key={id}>
                  <th scope="row">{subject.code}</th><td>{subject.name}</td><td>{startDate}</td>
                  <td>{formatExamTime(start)}</td><td>{formatExamTime(end)}{startDate !== endDate && ` · ${endDate}`}</td>
                  <td><span className={`dashboard-badge ${status === 'Ongoing' ? 'positive' : 'scheduled'}`}>{status}</span></td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
      )}
    </section>
  )
}
