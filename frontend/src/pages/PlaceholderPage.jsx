export default function PlaceholderPage({ entry }) {
  const Icon = entry.icon
  return (
    <section className="placeholder">
      <span className="module-icon"><Icon size={24} aria-hidden="true" /></span>
      <h2>Planned for a later update</h2>
      <p>{entry.description}</p>
    </section>
  )
}
