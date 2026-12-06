import api from './api.js'

const resources = {
  students: '/students/',
  departments: '/departments/',
  subjects: '/subjects/',
  sessions: '/exam-sessions/',
  exams: '/exams/',
  rooms: '/rooms/',
}

async function fetchList(path) {
  const records = await api.get(path)
  if (!Array.isArray(records)) throw new Error('The API returned an unexpected list response.')
  return records
}

export function fetchRoomSeats(roomId) {
  return fetchList(`/rooms/${roomId}/seats`)
}

async function checkHealth(path, isHealthy) {
  const response = await api.get(path, { skipAdminAuth: true })
  if (!isHealthy(response)) throw new Error('The API did not report a healthy connection.')
  return true
}

async function capture(request) {
  try {
    return { data: await request() }
  } catch (error) {
    return { error }
  }
}

export async function fetchDashboard() {
  const lists = Object.fromEntries(Object.entries(resources).map(([key, path]) => [
    key, capture(() => fetchList(path)),
  ]))
  const [results, roomSeats] = await Promise.all([
    Promise.all([
      ...Object.entries(lists).map(async ([key, pending]) => [key, await pending]),
      capture(() => checkHealth('/health', (result) => result?.status === 'healthy'))
        .then((result) => ['backend', result]),
      capture(() => checkHealth('/db-health', (result) =>
        result?.status === 'success' && result.database === 'connected'))
        .then((result) => ['database', result]),
    ]),
    lists.rooms.then(async (result) => new Map(await Promise.all(
      (result.data ?? []).map(async ({ id }) => [id, await capture(() => fetchRoomSeats(id))]),
    ))),
  ])
  return { resources: Object.fromEntries(results), roomSeats, refreshedAt: Date.now() }
}
