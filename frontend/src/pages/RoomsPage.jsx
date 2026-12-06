import { useState } from 'react'
import { Armchair } from 'lucide-react'
import { Link } from 'react-router-dom'
import ManagementPage from '../components/management/ManagementPage.jsx'
import { roomRecords } from '../services/rooms.js'
import '../styles/rooms.css'

const order = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
const maximumCapacity = 2147483647

function SeatManagementLink({ record }) {
  return <Link className="icon-button" to={`/rooms/${record.id}/seats`}
    aria-label={`Manage seats for ${record.code}`} title="Manage seats">
    <Armchair size={17} aria-hidden="true" />
  </Link>
}

function configurationStatus({ seatCount, capacity }) {
  if (seatCount === undefined) return 'Unavailable'
  if (seatCount === 0) return 'Not configured'
  return seatCount >= capacity ? 'Fully configured' : 'Partially configured'
}

const config = {
  api: roomRecords,
  noun: 'Room',
  description: 'Manage room capacity and configured seats.',
  emptyMessage: 'No examination rooms have been added yet.',
  defaultSort: 'code',
  identify: ({ code, name }) => `${code} · ${name}`,
  saveConflictMessage: 'Record conflicts with existing or linked data',
  saveConflictHint: 'Check that the room code is unique.',
  RowActions: SeatManagementLink,
  columns: [
    { key: 'code', label: 'Room code', compare: (a, b) => order.compare(a.code, b.code) },
    { key: 'name', label: 'Room name', compare: (a, b) => order.compare(a.name, b.name) },
    { key: 'capacity', label: 'Maximum capacity', compare: (a, b) => a.capacity - b.capacity },
    { key: 'seatCount', label: 'Configured seats', compare: (a, b) => (a.seatCount ?? -1) - (b.seatCount ?? -1),
      render: (room) => room.seatCount ?? 'Unavailable' },
    { key: 'remaining', label: 'Remaining capacity', render: (room) =>
      room.seatCount === undefined ? 'Unavailable' : Math.max(0, room.capacity - room.seatCount) },
    { key: 'status', label: 'Configuration status', render: configurationStatus },
  ],
  fields: [
    { key: 'code', label: 'Room code', maxLength: 30 },
    { key: 'name', label: 'Room name', maxLength: 150 },
    { key: 'capacity', label: 'Maximum capacity', type: 'number', min: 1, max: maximumCapacity, step: 1 },
  ],
  payload(form, record) {
    const code = form.get('code').trim()
    const name = form.get('name').trim()
    const capacity = Number(form.get('capacity'))
    if (!code || !name) throw new Error('Enter a room code and name.')
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > maximumCapacity) {
      throw new Error('Room capacity must be a positive whole number within the supported range.')
    }
    if (record?.seatCount > capacity) {
      throw new Error(`Capacity cannot be below the ${record.seatCount} seats already configured. Refresh if the seat count has changed.`)
    }
    return { code, name, capacity }
  },
}

export default function RoomsPage() {
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  return (
    <ManagementPage config={config} filterKey={query} matches={({ code, name }) =>
      [code, name].some((value) => value.toLowerCase().includes(query))}
      filters={<label>Search rooms<input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
        placeholder="Room code or name" /></label>} />
  )
}
