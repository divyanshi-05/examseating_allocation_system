import { useState } from 'react'
import ManagementPage from '../components/management/ManagementPage.jsx'
import { subjects } from '../services/examCatalog.js'

const order = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
const config = {
  api: subjects,
  noun: 'Subject',
  description: 'Maintain the subject codes and names used for examinations.',
  emptyMessage: 'No subjects have been added yet.',
  defaultSort: 'code',
  columns: [
    { key: 'code', label: 'Subject code', compare: (a, b) => order.compare(a.code, b.code) },
    { key: 'name', label: 'Subject name', compare: (a, b) => order.compare(a.name, b.name) },
  ],
  fields: [
    { key: 'code', label: 'Subject code', maxLength: 30 },
    { key: 'name', label: 'Subject name', maxLength: 150 },
  ],
  identify: ({ code, name }) => `${code} · ${name}`,
  saveConflictHint: 'Check that the subject code is unique.',
  payload(form) {
    const code = form.get('code').trim()
    const name = form.get('name').trim()
    if (!code || !name) throw new Error('Enter a subject code and name.')
    return { code, name }
  },
}

export default function SubjectsPage() {
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  return (
    <ManagementPage config={config} filterKey={query}
      matches={({ code, name }) => [code, name].some((value) => value.toLowerCase().includes(query))}
      filters={<label>Search subjects<input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
        placeholder="Subject code or name" /></label>} />
  )
}
