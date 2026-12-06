import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react'
import Errors from '../students/StudentErrors.jsx'
import RecordDialog from './RecordDialog.jsx'
import '../../styles/students.css'
import '../../styles/management.css'

export default function ManagementPage({ config, matches, filterKey, filters, now, lookups }) {
  const { api, noun, columns, identify, defaultSort, description, addLabel, addDisabled, editDisabled, RowActions } = config
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)
  const [sort, setSort] = useState({ key: defaultSort, direction: 'ascending' })
  const [pagination, setPagination] = useState({ page: 1, size: 10, filter: filterKey })
  const [action, setAction] = useState(null)
  const [notice, setNotice] = useState('')
  const loading = result?.version !== version
  const refresh = () => setVersion((current) => current + 1)

  useEffect(() => {
    const controller = new AbortController()
    api.list(controller.signal).then(
      (records) => { if (!controller.signal.aborted) setResult({ version, records }) },
      (error) => { if (!controller.signal.aborted) setResult({ version, error }) },
    )
    return () => controller.abort()
  }, [api, version])

  const compare = columns.find(({ key }) => key === sort.key).compare
  const records = result?.records?.filter(matches).sort((a, b) =>
    compare(a, b) * (sort.direction === 'ascending' ? 1 : -1) || a.id - b.id,
  )
  const { size } = pagination
  const pageCount = Math.max(1, Math.ceil((records?.length ?? 0) / size))
  const page = pagination.filter === filterKey ? Math.min(pagination.page, pageCount) : 1
  const setPage = (next, pageSize = size) => setPagination({ page: next, size: pageSize, filter: filterKey })
  const visible = records?.slice((page - 1) * size, page * size)
  const open = (type, record) => { setNotice(''); setAction({ type, record }) }

  return (
    <div className="students-page">
      <div className="student-toolbar">
        <p className="muted">{description}</p>
        <div className="student-actions">
          <button type="button" className="secondary-button" onClick={refresh} disabled={loading}>
            <RefreshCw size={16} aria-hidden="true" className={loading ? 'spin' : undefined} /> Refresh
          </button>
          <button type="button" className="primary-button student-primary" disabled={addDisabled} onClick={() => open('add')}>
            <Plus size={17} aria-hidden="true" /> {addLabel ?? `Add ${noun.toLowerCase()}`}
          </button>
        </div>
      </div>
      {notice && <p className="student-success" role="status">{notice}</p>}
      {!loading && <Errors error={result?.error} />}
      <section className="student-panel" aria-label={`${noun} directory`}>
        <div className="student-filters catalog-filters">{filters}</div>
        <p className="student-count muted" role="status">
          {loading ? 'Loading records…' : records ? `${records.length} filtered · ${result.records.length} total` : 'Record count unavailable.'}
        </p>
        {loading ? <div className="student-loading" aria-hidden="true"><span /><span /><span /></div>
          : visible?.length ? (
            <div className="student-table-scroll" role="region" aria-label={`Scrollable ${noun.toLowerCase()} table`} tabIndex={0}>
              <table className="student-table catalog-table" aria-label={`${noun} records`}>
                <thead><tr>
                  {columns.map(({ key, label, compare: sorter }) => {
                    const direction = sort.key === key ? sort.direction : undefined
                    const Icon = direction === 'ascending' ? ArrowUp : direction === 'descending' ? ArrowDown : ArrowUpDown
                    return (
                      <th scope="col" key={key} aria-sort={direction}>
                        {sorter ? <button type="button" onClick={() => {
                          setSort({ key, direction: direction === 'ascending' ? 'descending' : 'ascending' })
                          setPage(1)
                        }}>{label}<Icon size={14} aria-hidden="true" /></button> : label}
                      </th>
                    )
                  })}
                  <th scope="col">Actions</th>
                </tr></thead>
                <tbody>{visible.map((record) => (
                  <tr key={record.id}>
                    {columns.map(({ key, render }, index) => {
                      const Cell = index === 0 ? 'th' : 'td'
                      return <Cell key={key} scope={index === 0 ? 'row' : undefined}>{render ? render(record, now) : record[key]}</Cell>
                    })}
                    <td><div className="student-row-actions">
                      {RowActions && <RowActions record={record} />}
                      <button type="button" className="icon-button" disabled={editDisabled} aria-label={`Edit ${identify(record)}`} onClick={() => open('edit', record)}><Pencil size={16} aria-hidden="true" /></button>
                      <button type="button" className="icon-button" aria-label={`Delete ${identify(record)}`} onClick={() => open('delete', record)}><Trash2 size={16} aria-hidden="true" /></button>
                    </div></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : <p className="student-empty">{result?.error ? 'Records could not load. Use Refresh to try again.' : result?.records?.length ? 'No records match the current filters.' : config.emptyMessage}</p>}
        <div className="student-pagination">
          <div className="catalog-page-size">
            <label htmlFor="catalog-page-size">Rows per page</label>
            <select id="catalog-page-size" value={size} onChange={(event) => setPage(1, Number(event.target.value))}>
              {[10, 25, 50, 100].map((value) => <option key={value}>{value}</option>)}
            </select>
          </div>
          <div className="student-actions">
            <button type="button" className="secondary-button" disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {pageCount}</span>
            <button type="button" className="secondary-button" disabled={loading || page >= pageCount} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      </section>
      {action && <RecordDialog config={config} action={action} lookups={lookups} onClose={() => setAction(null)} onSaved={(message) => {
        setAction(null)
        setNotice(message)
        refresh()
      }} />}
    </div>
  )
}
