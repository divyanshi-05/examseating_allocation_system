import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

export default function StudentDialog({ title, pending, onClose, children }) {
  const dialog = useRef(null)
  const titleId = useId()
  useEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement
    element.showModal()
    return () => {
      element.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])

  return (
    <dialog ref={dialog} className="student-dialog" aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); if (!pending) onClose() }}>
      <header className="student-dialog-header">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="icon-button" aria-label="Close dialog" disabled={pending} onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      {children}
    </dialog>
  )
}
