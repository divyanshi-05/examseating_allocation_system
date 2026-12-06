import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { navigation } from '../layouts/navigation.js'

export default function DashboardPage() {
  return (
    <>
      <p className="muted page-intro">Module 1 administration workspace</p>
      <section className="module-grid" aria-label="Module 1 sections">
        {navigation.slice(1).map(({ title, path, description, icon: Icon }) => (
          <Link to={path} className="module-card" key={path}>
            <div className="card-top">
              <span className="module-icon"><Icon size={21} aria-hidden="true" /></span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </div>
            <h2>{title}</h2>
            <p>{description}</p>
            <span className="module-status">Planned</span>
          </Link>
        ))}
      </section>
    </>
  )
}
