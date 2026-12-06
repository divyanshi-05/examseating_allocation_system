import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Grid2X2, Plus, RefreshCw, Trash2 } from 'lucide-react'
import SeatEntryDialog from '../components/rooms/SeatEntryDialog.jsx'
import Dialog from '../components/students/StudentDialog.jsx'
import Errors from '../components/students/StudentErrors.jsx'
import { createSeat, deleteSeat, listSeats, rooms } from '../services/rooms.js'
import '../styles/rooms.css'

const order = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

function SeatResults({ batch, pending }) {
  if (!batch) return null
  const { total, done, failures } = batch
  return (
    <section className="student-panel seat-progress-panel" aria-label="Seat creation results">
      <p role="status">Processed {done} of {total} · {done - failures.length} created · {failures.length} unsuccessful</p>
      {pending && <progress aria-label="Seat creation progress" value={done} max={total} />}
      {!!failures.length && <ul>{failures.map(({ label, message }) => <li key={label}><strong>{label}</strong> — {message}</li>)}</ul>}
    </section>
  )
}

export default function RoomSeatsPage() {
  const { roomId } = useParams()
  return <RoomSeatWorkspace key={roomId} roomId={roomId} />
}

function RoomSeatWorkspace({ roomId }) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)
  const [search, setSearch] = useState('')
  const [mode, setMode] = useState(null)
  const [pending, setPending] = useState(false)
  const [batch, setBatch] = useState(null)
  const [removal, setRemoval] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState('')
  const active = useRef(null)
  const loading = result?.version !== version
  const refresh = () => setVersion((previous) => previous + 1)

  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    Promise.all([rooms.read(roomId, signal), listSeats(roomId, signal)]).then(
      ([room, seats]) => {
        if (!signal.aborted) setResult({ version, room, seats: [...seats].sort((a, b) => order.compare(a.label, b.label)) })
      },
      (failure) => { if (!signal.aborted) setResult({ version, error: failure }) },
    )
    return () => controller.abort()
  }, [roomId, version])

  const room = result?.room
  const seats = result?.seats
  const remaining = room && seats ? Math.max(0, room.capacity - seats.length) : 0
  const filtered = seats?.filter(({ label }) => label.toLowerCase().includes(search.trim().toLowerCase()))
  const canWrite = !!room && !loading && !pending

  async function addSeats(total, labelAt) {
    if (!canWrite || active.current || total > remaining) return
    const controller = new AbortController()
    const { signal } = controller
    const existing = new Set(seats.map(({ label }) => label.toUpperCase()))
    active.current = controller
    setMode(null)
    setNotice('')
    setPending(true)
    let done = 0
    let failures = []
    setBatch({ total, done, failures })
    try {
      for (let index = 0; index < total && !signal.aborted; index++) {
        const label = labelAt(index)
        try {
          if (existing.has(label)) {
            throw new Error('This seat label already exists in the room.')
          }
          await createSeat(roomId, label, signal)
        } catch (failure) {
          if (signal.aborted || failure.status === 401) break
          const hint = failure.status === 409 && failure.message === 'Record conflicts with existing or linked data'
            ? ' Check whether this seat label already exists.'
            : failure.cause && !failure.status ? ' Check the refreshed seat list before retrying.' : ''
          failures = [...failures, { label, message: failure.message + hint }]
        }
        done++
        if (!signal.aborted) setBatch({ total, done, failures })
      }
    } finally {
      active.current = null
      if (!signal.aborted) {
        setPending(false)
        refresh()
      }
    }
  }

  async function removeSeat(event) {
    event.preventDefault()
    if (!canWrite || active.current || !removal) return
    const controller = new AbortController()
    const { signal } = controller
    active.current = controller
    setPending(true)
    setError(null)
    try {
      await deleteSeat(roomId, removal.id, signal)
      if (!signal.aborted) {
        setNotice(`Seat ${removal.label} deleted.`)
        setRemoval(null)
        setBatch(null)
        refresh()
      }
    } catch (failure) {
      if (!signal.aborted) setError(failure)
    } finally {
      active.current = null
      if (!signal.aborted) setPending(false)
    }
  }

  return (
    <div className="students-page">
      <div className="student-toolbar">
        <Link className="secondary-button room-back" to="/rooms"><ArrowLeft size={16} aria-hidden="true" /> Rooms and Seats</Link>
        <div className="student-actions">
          <button className="secondary-button" type="button" disabled={loading || pending} onClick={refresh}>
            <RefreshCw size={16} aria-hidden="true" /> Refresh
          </button>
          <button className="secondary-button" type="button" disabled={!canWrite || !remaining} onClick={() => setMode('generate')}>
            <Grid2X2 size={16} aria-hidden="true" /> Generate seats
          </button>
          <button className="primary-button student-primary" type="button" disabled={!canWrite || !remaining} onClick={() => setMode('add')}>
            <Plus size={16} aria-hidden="true" /> Add seat
          </button>
        </div>
      </div>
      {notice && <p className="student-success" role="status">{notice}</p>}
      <SeatResults batch={batch} pending={pending && !removal} />
      {loading ? (
        <section className="student-panel" aria-label="Loading seats" aria-busy="true">
          <p className="student-empty" role="status">Loading room and seats…</p>
          <div className="student-loading" aria-hidden="true"><span /><span /></div>
        </section>
      ) : result?.error ? <Errors error={result.error} /> : (
        <section className="student-panel seat-overview" aria-labelledby="seat-overview-title">
          <h2 id="seat-overview-title">{room.code} · {room.name}</h2>
          <dl className="seat-metrics">
            <div><dt>Configured seats</dt><dd>{seats.length}</dd></div>
            <div><dt>Maximum capacity</dt><dd>{room.capacity}</dd></div>
            <div><dt>Remaining capacity</dt><dd>{remaining}</dd></div>
          </dl>
          <label className="room-progress">Room configuration progress
            <progress value={seats.length} max={room.capacity} />
          </label>
          {!remaining && <p className="notice">This room is at capacity.</p>}
          <p className="muted">This grid shows configured labels. Physical seat positions are unavailable.</p>
          <div className="student-filters catalog-filters seat-search">
            <label>Search seats by label<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          </div>
          {filtered.length ? (
            <ul className="seat-grid" aria-label="Configured seat labels">
              {filtered.map((seat) => <li key={seat.id}>
                <span>{seat.label}</span>
                <button className="icon-button" type="button" disabled={!canWrite} aria-label={`Delete seat ${seat.label}`}
                  onClick={() => { setRemoval(seat); setError(null); setNotice('') }}><Trash2 size={16} aria-hidden="true" /></button>
              </li>)}
            </ul>
          ) : <p className="muted">{seats.length ? 'No seat labels match your search.' : 'No seats have been configured for this room.'}</p>}
        </section>
      )}
      {mode && <SeatEntryDialog generate={mode === 'generate'} remaining={remaining} pending={pending}
        onClose={() => setMode(null)} onCreate={addSeats} />}
      {removal && (
        <Dialog title="Delete seat" pending={pending} onClose={() => setRemoval(null)}>
          <form className="student-dialog-body" onSubmit={removeSeat} aria-busy={pending}>
            <p>Delete seat <strong>{removal.label}</strong> from {room.code}?</p>
            <Errors error={error} />
            <footer className="student-dialog-actions">
              <button className="secondary-button" type="button" disabled={pending} onClick={() => setRemoval(null)}>Cancel</button>
              <button className="student-danger" type="submit" disabled={pending}>{pending ? 'Deleting…' : 'Delete seat'}</button>
            </footer>
          </form>
        </Dialog>
      )}
    </div>
  )
}
