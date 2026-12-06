import { useEffect, useRef, useState } from 'react'
import { fetchDashboard } from '../services/dashboard.js'

export default function useDashboard() {
  const [version, setVersion] = useState(0)
  const [completed, setCompleted] = useState(null)
  const request = useRef(null)

  useEffect(() => {
    // React Strict Mode replays effects. Both subscriptions use the same request.
    if (request.current?.version !== version) {
      request.current = { version, promise: fetchDashboard() }
    }
    let active = true
    request.current.promise.then(
      (data) => { if (active) setCompleted({ version, data }) },
      () => { if (active) setCompleted({ version, error: 'The dashboard could not load.' }) },
    )
    return () => { active = false }
  }, [version])

  return {
    data: completed?.data,
    error: completed?.error,
    loading: completed?.version !== version,
    refresh: () => setVersion((current) => current + 1),
  }
}
