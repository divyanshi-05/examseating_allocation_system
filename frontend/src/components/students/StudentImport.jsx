import { useRef, useState } from 'react'
import { Download, FileSpreadsheet, UploadCloud } from 'lucide-react'
import { importStudents } from '../../services/students.js'
import StudentDialog from './StudentDialog.jsx'
import StudentErrors from './StudentErrors.jsx'

const maxBytes = 2 * 1024 * 1024
const headers = 'enrollment_no,name,semester,department_code,email,phone'

export default function StudentImport({ departments, onClose, onSuccess }) {
  const input = useRef(null)
  const submitting = useRef(false)
  const [file, setFile] = useState(null)
  const [error, setError] = useState(null)
  const [count, setCount] = useState(null)
  const [pending, setPending] = useState(false)

  function select(files) {
    if (submitting.current || !files.length) return
    setCount(null)
    const selected = files[0]
    let message = ''
    if (files.length !== 1) message = 'Select one file at a time.'
    else if (!/\.(csv|xlsx)$/i.test(selected.name)) message = 'Select a CSV or XLSX file.'
    else if (selected.size > maxBytes) message = 'The file exceeds 2 MiB.'
    if (input.current) input.current.value = ''
    setFile(message ? null : selected)
    setError(message ? new Error(message) : null)
  }

  async function submit(event) {
    event.preventDefault()
    if (!file || submitting.current) return
    submitting.current = true
    setPending(true)
    setError(null)
    try {
      const { imported } = await importStudents(file)
      setCount(imported)
      setFile(null)
      onSuccess(`Imported ${imported} student${imported === 1 ? '' : 's'}.`, false)
    } catch (failure) {
      setError(failure)
    } finally {
      setPending(false)
      submitting.current = false
    }
  }

  return (
    <StudentDialog title="Bulk import students" pending={pending} onClose={onClose}>
      <form className="student-dialog-body" onSubmit={submit} aria-busy={pending}>
        <div className="student-import-instructions">
          <p>Upload one UTF-8 CSV or XLSX file. The limit is 2 MiB and 5,000 data rows after the header. Only the first worksheet is read.</p>
          <p>Required columns: <code>enrollment_no, name, semester, department_code</code>. Optional columns: <code>email, phone</code>.</p>
          <p>Format enrollment and phone cells as <strong>Text</strong> in Excel before entering values to preserve leading zeros.</p>
          <p><strong>Any row error rejects the entire file.</strong> Fix the reported rows and retry. Row numbers include the header.</p>
          <p><strong>Valid department codes</strong> {departments?.length ? departments.map(({ code }) => code).join(', ') : departments ? 'No departments are configured.' : 'Department codes are currently unavailable.'}</p>
          <a className="secondary-button import-template" download="student-import-template.csv"
            href={`data:text/csv;charset=utf-8,${encodeURIComponent(headers + '\r\n')}`}>
            <Download size={16} aria-hidden="true" /> Download CSV template
          </a>
        </div>
        <div className="student-dropzone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
          event.preventDefault()
          select(event.dataTransfer.files)
        }}>
          <UploadCloud size={26} aria-hidden="true" />
          <p>Drag and drop a CSV or XLSX file here</p>
          <input ref={input} hidden type="file" accept=".csv,.xlsx" aria-label="Student import file" disabled={pending}
            onChange={(event) => select(event.target.files)} />
          <button type="button" className="secondary-button" disabled={pending} onClick={() => input.current.click()}>Browse files</button>
        </div>
        {file && (
          <div className="student-selected-file">
            <FileSpreadsheet size={18} aria-hidden="true" />
            <span>{file.name} <small>({Math.ceil(file.size / 1024)} KiB)</small></span>
            <button type="button" className="secondary-button" disabled={pending} onClick={() => {
              setFile(null)
              setError(null)
            }}>Remove file</button>
          </div>
        )}
        <StudentErrors error={error} />
        {count != null && <p role="status" className="student-success">Imported {count} student{count === 1 ? '' : 's'}.</p>}
        <footer className="student-dialog-actions">
          <button type="button" className="secondary-button" disabled={pending} onClick={onClose}>Close</button>
          <button type="submit" className="primary-button" disabled={pending || !file}>{pending ? 'Importing…' : 'Import students'}</button>
        </footer>
      </form>
    </StudentDialog>
  )
}
