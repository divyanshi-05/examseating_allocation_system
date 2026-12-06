import { useState } from 'react'
import { LogOut, PanelLeft, ShieldCheck } from 'lucide-react'
import { matchPath, NavLink, Outlet, useLocation } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import useAuth from '../hooks/useAuth.js'
import { projectName } from '../assets/project.js'
import { navigation } from './navigation.js'

export default function AdminLayout() {
  const { pathname } = useLocation()
  const { logout } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const registrations = matchPath('/examinations/:examId/registrations', pathname)
  const roomSeats = matchPath('/rooms/:roomId/seats', pathname)
  const detailTitle = registrations ? 'Exam registrations' : roomSeats ? 'Room seats' : null
  const title = detailTitle ?? navigation.find(({ path }) => path === pathname)?.title ?? 'Page not found'

  async function signOut() {
    setSigningOut(true)
    await logout()
  }

  return (
    <div className={`admin-shell${collapsed ? ' is-collapsed' : ''}${mobileOpen ? ' menu-open' : ''}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && mobileOpen) {
          setMobileOpen(false)
          document.getElementById('toggle-mobile-nav')?.focus()
        }
      }}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      {mobileOpen && <button type="button" className="scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className="sidebar" id="admin-sidebar">
        <Brand />
        <nav aria-label="Admin navigation">
          {navigation.map(({ path, title, icon: Icon }) => (
            <NavLink key={path} to={path} end title={title} aria-label={title}
              onClick={() => setMobileOpen(false)}>
              <Icon size={19} aria-hidden="true" /><span>{title}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="admin-main">
        <header className="topbar">
          <button type="button" className="icon-button desktop-toggle" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed} aria-controls="admin-sidebar" onClick={() => setCollapsed(!collapsed)}>
            <PanelLeft size={21} aria-hidden="true" />
          </button>
          <button type="button" id="toggle-mobile-nav" className="icon-button mobile-toggle" aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobileOpen} aria-controls="admin-sidebar" onClick={() => setMobileOpen(!mobileOpen)}>
            <PanelLeft size={21} aria-hidden="true" />
          </button>
          <span className="topbar-title">{title}</span>
          <div className="account">
            <span className="admin-indicator" title="Administrator"><ShieldCheck size={17} aria-hidden="true" /><span>Administrator</span></span>
            <button type="button" className="secondary-button" onClick={signOut} disabled={signingOut}>
              <LogOut size={16} aria-hidden="true" /><span>{signingOut ? 'Signing out…' : 'Log out'}</span>
            </button>
          </div>
        </header>
        <main className="workspace" id="main-content" tabIndex={-1}>
          <h1>{title}</h1>
          <Outlet />
        </main>
        <footer>{projectName}</footer>
      </div>
    </div>
  )
}
