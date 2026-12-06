export default function StudentErrors({ error }) {
  if (!error) return null
  return (
    <div className="error" role="alert">
      <p>{error.message}</p>
      {!!error.issues?.length && <ul>{error.issues.map(({ field, row, message }, index) => (
        <li key={index}>{row != null && `Row ${row} · `}{field && `${field}: `}{message}</li>
      ))}</ul>}
    </div>
  )
}
