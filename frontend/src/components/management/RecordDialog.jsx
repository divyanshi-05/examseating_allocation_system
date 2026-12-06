import { useEffect, useRef, useState } from 'react'
import Dialog from '../students/StudentDialog.jsx'
import Errors from '../students/StudentErrors.jsx'

export default function RecordDialog({ config, action, lookups, onClose, onSaved }) {
  const { api, noun, fields, payload, identify, FormFields, addLabel } = config
  const { type, record } = action
  const editing = type === 'edit'
  const deleting = type === 'delete'
  const [detail, setDetail] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState(null)
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)

  useEffect(() => {
    if (!editing) return
    const controller = new AbortController()
    api.read(record.id, controller.signal).then(
      (value) => { if (!controller.signal.aborted) setDetail(value) },
      (failure) => { if (!controller.signal.aborted) setLoadError(failure) },
    )
    return () => controller.abort()
  }, [api, editing, record, attempt])

  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setPending(true)
    setError(null)
    try {
      if (deleting) await api.remove(record.id)
      else {
        const data = payload(new FormData(event.currentTarget), record)
        if (editing) await api.update(record.id, data)
        else await api.create(data)
      }
      onSaved(`${noun} ${deleting ? 'deleted' : editing ? 'updated' : 'added'}.`)
    } catch (failure) {
      if (!deleting && failure.status === 409 && config.saveConflictHint &&
          (!config.saveConflictMessage || failure.message === config.saveConflictMessage)) {
        setError(new Error(`${failure.message}. ${config.saveConflictHint}`))
      } else {
        setError(failure)
      }
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  const title = !editing && !deleting && addLabel ? addLabel : `${deleting ? 'Delete' : editing ? 'Edit' : 'Add'} ${noun.toLowerCase()}`
  return (
    <Dialog title={title} pending={pending} onClose={onClose}>
      {editing && !detail ? (
        <div className="student-dialog-body">
          <Errors error={loadError} />
          {loadError ? <button type="button" className="secondary-button" onClick={() => {
            setLoadError(null)
            setAttempt((current) => current + 1)
          }}>Retry loading record</button> : <p role="status">Loading record…</p>}
        </div>
      ) : (
        <form className="student-dialog-body" onSubmit={submit} aria-busy={pending}>
          <Errors error={error} />
          {deleting ? <p>Delete <strong>{identify(record)}</strong>?</p> : (
            <fieldset className="student-form-grid" disabled={pending}>
              {FormFields ? <FormFields detail={detail} lookups={lookups} /> : fields.map(({ key, label, format, ...attributes }) => (
                <label key={key}>{label}<input {...attributes} name={key} required
                  defaultValue={detail ? format?.(detail[key]) ?? detail[key] : undefined} /></label>
              ))}
            </fieldset>
          )}
          <footer className="student-dialog-actions">
            <button type="button" className="secondary-button" onClick={onClose} disabled={pending}>Cancel</button>
            <button type="submit" className={deleting ? 'student-danger' : 'primary-button'} disabled={pending}>
              {pending ? (deleting ? 'Deleting…' : 'Saving…') : deleting ? title : `Save ${noun.toLowerCase()}`}
            </button>
          </footer>
        </form>
      )}
    </Dialog>
  )
}
