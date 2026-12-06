import { formatExamDate, formatExamTime } from './dashboard.js'

const kolkata = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
  hourCycle: 'h23',
})

export function kolkataInput(timestamp) {
  return kolkata.format(new Date(timestamp)).replace(' ', 'T')
}

export function sessionPayload(form) {
  const starts_at = kolkataTimestamp(form.get('starts_at'))
  const ends_at = kolkataTimestamp(form.get('ends_at'))
  if (Date.parse(ends_at) <= Date.parse(starts_at)) {
    throw new Error('End time must be later than start time.')
  }
  return { starts_at, ends_at }
}

function kolkataTimestamp(input) {
  // Current Asia/Kolkata civil time is UTC+05:30.
  const wallTime = input?.length === 16 ? `${input}:00` : input
  const timestamp = `${wallTime}+05:30`
  const value = Date.parse(timestamp)
  if (!input || !Number.isFinite(value) || kolkataInput(value) !== wallTime) {
    throw new Error('Enter a valid date and time in Asia/Kolkata.')
  }
  return timestamp
}

export function sessionStatus({ starts_at, ends_at }, now) {
  if (now >= Date.parse(ends_at)) return 'Completed'
  return now >= Date.parse(starts_at) ? 'Ongoing' : 'Upcoming'
}

export function sessionDuration({ starts_at, ends_at }) {
  const seconds = Math.floor((Date.parse(ends_at) - Date.parse(starts_at)) / 1000)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  const remaining = seconds % 60
  return [hours && `${hours} h`, minutes && `${minutes} min`, remaining && `${remaining} sec`].filter(Boolean).join(' ') || '0 sec'
}

export function formatSessionWindow(session) {
  const start = Date.parse(session.starts_at)
  const end = Date.parse(session.ends_at)
  const startDate = formatExamDate(start)
  const endDate = formatExamDate(end)
  const endLabel = startDate === endDate ? formatExamTime(end) : `${endDate}, ${formatExamTime(end)}`
  return `${startDate}, ${formatExamTime(start)} – ${endLabel} IST`
}
