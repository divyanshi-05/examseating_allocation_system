import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import useAuth from '../hooks/useAuth.js'
import { projectName } from '../assets/project.js'

export default function LoginPage() {
  const { session, notice, login } = useAuth()
  const { state } = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)

  if (session) return <Navigate to={state?.from ?? '/'} replace />

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError(null)
    setPending(true)
    try {
      await login(form.get('username'), form.get('password'))
    } catch (failure) {
      setError(failure)
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="login">
      <section className="login-identity" aria-label="Project">
        <Brand />
        <p className="project-name">{projectName}</p>
      </section>
      <section className="login-content">
        <form className="login-card" onSubmit={submit} aria-busy={pending}>
          <span className="login-lock"><LockKeyhole size={23} aria-hidden="true" /></span>
          <h1>Admin sign in</h1>
          <p className="muted login-intro">Use your administrator account to access the workspace.</p>
          {notice && !error && <p className="notice" role="status">{notice}</p>}
          {error && (
            <div className="error" role="alert">
              {error.message}
              {!!error.issues?.length && <ul>{error.issues.map((issue, index) => (
                <li key={index}>{issue.field ? `${issue.field}: ` : ''}{issue.message}</li>
              ))}</ul>}
            </div>
          )}
          <label htmlFor="username">Username</label>
          <input id="username" name="username" autoComplete="username" maxLength={80} required />
          <label htmlFor="password">Password</label>
          <div className="password-field">
            <input id="password" name="password" type={showPassword ? 'text' : 'password'}
              autoComplete="current-password" maxLength={256} required />
            <button type="button" className="icon-button" aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
            </button>
          </div>
          <button className="primary-button" disabled={pending}>
            {pending ? 'Signing in…' : 'Sign in'}
            {pending ? <LoaderCircle className="spin" size={17} aria-hidden="true" /> : <ArrowRight size={17} aria-hidden="true" />}
          </button>
        </form>
      </section>
    </main>
  )
}
