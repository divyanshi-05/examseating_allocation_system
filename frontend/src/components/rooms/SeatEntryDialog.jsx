import { useState } from 'react'
import Dialog from '../students/StudentDialog.jsx'
import Errors from '../students/StudentErrors.jsx'

const normalize = (label) => label.trim().toUpperCase()

export default function SeatEntryDialog({ generate, remaining, pending, onClose, onCreate }) {
  const [label, setLabel] = useState('')
  const [prefix, setPrefix] = useState('')
  const [start, setStart] = useState('1')
  const [count, setCount] = useState('1')

  const first = Number(start)
  const total = generate ? Number(count) : 1
  const prefixValue = normalize(prefix)
  const labelAt = (index) => generate ? `${prefixValue}${first + index}` : normalize(label)
  let message = ''
  if (generate && (!start || !Number.isSafeInteger(first) || first < 0)) message = 'Enter a non-negative whole starting number.'
  else if (!Number.isSafeInteger(total) || total < 1) message = 'Enter a positive whole number of seats.'
  else if (total > remaining) message = `Only ${remaining} seats can be added within room capacity.`
  else if (generate && !prefixValue) message = ''
  else if (generate && !Number.isSafeInteger(first + (total - 1))) message = 'The final seat number is too large.'
  else if (labelAt(total - 1).length > 30) message = 'Each seat label must be 30 characters or fewer.'

  const ready = !message && (generate ? !!prefixValue : !!normalize(label))
  const preview = generate && ready ? Array.from({ length: Math.min(total, 30) }, (_, index) => labelAt(index)) : []

  function submit(event) {
    event.preventDefault()
    if (ready && !pending) onCreate(total, labelAt)
  }

  const title = generate ? 'Generate seats' : 'Add seat'
  return (
    <Dialog title={title} pending={pending} onClose={onClose}>
      <form className="student-dialog-body" onSubmit={submit}>
        <p className="muted">{remaining} seats can be added within room capacity.</p>
        <fieldset className="student-form-grid" disabled={pending}>
          {generate ? <>
            <label>Seat label prefix<input required maxLength={30} value={prefix} onChange={(event) => setPrefix(event.target.value)} /></label>
            <label>Starting number<input required type="number" min={0} step={1} value={start} onChange={(event) => setStart(event.target.value)} /></label>
            <label>Number of seats<input required type="number" min={1} max={remaining} step={1} value={count} onChange={(event) => setCount(event.target.value)} /></label>
          </> : <label>Seat label<input required maxLength={30} value={label} onChange={(event) => setLabel(event.target.value)} /></label>}
        </fieldset>
        {message && <Errors error={{ message }} />}
        {generate && <>
          <p className="muted">Seats are created one at a time. Successful creations stay saved if others fail.</p>
          {preview.length > 0 && <section aria-label="Generated label preview">
            <h3 className="seat-preview-heading">Label preview</h3>
            <ul className="seat-labels">{preview.map((value) => <li key={value}>{value}</li>)}</ul>
            {total > preview.length && <p className="muted">{total - preview.length} more through {labelAt(total - 1)}.</p>}
          </section>}
        </>}
        <footer className="student-dialog-actions">
          <button className="secondary-button" type="button" disabled={pending} onClick={onClose}>Cancel</button>
          <button className="primary-button" type="submit" disabled={pending || !ready}>{title}</button>
        </footer>
      </form>
    </Dialog>
  )
}
