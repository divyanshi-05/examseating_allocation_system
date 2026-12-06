import api from './api.js'
import { countRecords } from './countRecords.js'
import { resource } from './examCatalog.js'

export const rooms = resource('/rooms')
const seatsPath = (roomId) => `/rooms/${roomId}/seats`

export const listSeats = (roomId, signal) => api.get(seatsPath(roomId), { signal })
export const createSeat = (roomId, label, signal) => api.post(seatsPath(roomId), { label }, { signal })
export const deleteSeat = (roomId, seatId, signal) =>
  api.delete(`${seatsPath(roomId)}/${seatId}`, { signal })

export const roomRecords = {
  ...rooms,
  async list(signal) {
    return countRecords(await rooms.list(signal), listSeats, 'seatCount', signal)
  },
}
