import {
  Armchair, ArrowUpRight, BookOpen, Building2, CalendarDays, ClipboardList,
  Database, Layers, Network, RefreshCw, Server, Users,
} from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import UpcomingExams from '../components/dashboard/UpcomingExams.jsx'
import useDashboard from '../hooks/useDashboard.js'
import { navigation } from '../layouts/navigation.js'
import { formatExamDate, formatExamTime, groupStudents, summarizeRooms } from '../utils/dashboard.js'
import '../styles/dashboard.css'

const DashboardCharts = lazy(() => import('../components/dashboard/DashboardCharts.jsx'))

const number = new Intl.NumberFormat('en-IN')
const indicators = [
  ['students', 'Total students', Users],
  ['departments', 'Total departments', Network],
  ['subjects', 'Total subjects', BookOpen],
  ['exams', 'Total examinations', ClipboardList],
  ['sessions', 'Total exam sessions', CalendarDays],
  ['rooms', 'Total examination rooms', Building2],
  ['capacity', 'Total room capacity', Layers],
  ['configured', 'Total configured seats', Armchair],
]
const quickActions = [
  ['/students', 'Manage students'],
  ['/subjects', 'Manage subjects'],
  ['/exam-sessions', 'Manage exam sessions'],
  ['/examinations', 'Schedule examinations'],
  ['/rooms', 'Configure rooms and seats'],
  ['/seating-allocation', 'Review seating allocation'],
]
const resourceLabels = {
  students: 'Students', departments: 'Departments', subjects: 'Subjects',
  sessions: 'Exam sessions', exams: 'Examinations', rooms: 'Rooms',
  backend: 'FastAPI backend', database: 'MySQL database',
}

function SystemStatus({ resources, loading }) {
  return (
    <section className="dashboard-panel system-status" aria-label="System status">
      <h2>System status</h2>
      <ul>
        {[
          ['backend', 'FastAPI backend', Server, 'Healthy'],
          ['database', 'MySQL database', Database, 'Connected'],
        ].map(([key, label, Icon, successLabel]) => {
          const healthy = resources?.[key]?.data === true
          const tone = loading ? 'scheduled' : healthy ? 'positive' : 'negative'
          return (
            <li key={key}>
              <Icon size={17} aria-hidden="true" /><span>{label}</span>
              <span className={`dashboard-badge ${tone}`}>{loading ? 'Checking…' : healthy ? successLabel : 'Unavailable'}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Metrics({ resources, rooms, loading }) {
  const values = Object.fromEntries(
    Object.keys(resourceLabels).map((key) => [key, resources?.[key]?.data?.length]),
  )
  values.capacity = rooms?.reduce((sum, room) => sum + room.capacity, 0)
  values.configured = rooms?.every((room) => room.configured !== undefined)
    ? rooms.reduce((sum, room) => sum + room.configured, 0)
    : undefined

  return (
    <section className="dashboard-metrics" aria-label="Dashboard totals">
      {indicators.map(([key, label, Icon]) => (
        <article className="dashboard-panel dashboard-metric" key={key}>
          <span className="module-icon"><Icon size={19} aria-hidden="true" /></span>
          <h2>{label}</h2>
          {loading ? <span className="dashboard-skeleton metric-skeleton" aria-hidden="true" /> : (
            <p className={values[key] === undefined ? 'metric-unavailable' : 'metric-number'}>
              {values[key] === undefined ? 'Unavailable' : number.format(values[key])}
            </p>
          )}
        </article>
      ))}
    </section>
  )
}

function ChartSkeletons() {
  return (
    <div className="dashboard-charts" aria-hidden="true">
      <div className="dashboard-panel dashboard-skeleton chart-skeleton" />
      <div className="dashboard-panel dashboard-skeleton chart-skeleton" />
      <div className="dashboard-panel dashboard-skeleton chart-skeleton" />
    </div>
  )
}

function QuickActions() {
  return (
    <section aria-labelledby="quick-actions-title">
      <h2 id="quick-actions-title">Quick actions</h2>
      <div className="dashboard-actions">
        {quickActions.map(([path, label]) => {
          const { icon: Icon, available } = navigation.find((item) => item.path === path)
          return (
            <Link to={path} className="dashboard-panel dashboard-action" key={path}>
              <Icon size={18} aria-hidden="true" />
              <span>{label}<small>{available ? 'Available' : 'Planned'}</small></span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default function DashboardPage() {
  const { data, error, loading, refresh } = useDashboard()
  const resources = data?.resources
  const rooms = data && summarizeRooms(resources.rooms.data, data.roomSeats)
  const students = resources?.students.data
  const departments = resources?.departments.data
  const distribution = students && groupStudents(students, departments ?? [])
  const errors = Object.entries(resources ?? {}).flatMap(([key, result]) =>
    result.error ? [`${resourceLabels[key]}: ${result.error.message}`] : [],
  )
  const failedRooms = rooms?.filter((room) => room.configured === undefined)
  if (failedRooms?.length) {
    errors.push(`Configured seats could not be loaded for: ${failedRooms.map((room) => room.label).join(', ')}.`)
  }

  return (
    <div className="dashboard">
      <div className="dashboard-toolbar">
        <p className="muted" role="status">
          {loading ? 'Loading dashboard…' : data
            ? <>Last refreshed <time dateTime={new Date(data.refreshedAt).toISOString()}>
              {formatExamDate(data.refreshedAt)}, {formatExamTime(data.refreshedAt)} IST
            </time></> : 'Dashboard refresh failed.'}
        </p>
        <button type="button" className="secondary-button" onClick={refresh} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : undefined} aria-hidden="true" />
          {loading ? 'Refreshing…' : 'Refresh dashboard'}
        </button>
      </div>
      <SystemStatus resources={resources} loading={loading} />
      {!loading && (error || errors.length > 0) && (
        <section className="error dashboard-error">
          <div role="alert">
            <h2>{error ?? 'Some dashboard data is unavailable'}</h2>
            {errors.length > 0 && <ul>{errors.map((message) => <li key={message}>{message}</li>)}</ul>}
          </div>
          <button type="button" className="secondary-button" onClick={refresh}>Retry dashboard</button>
        </section>
      )}
      <div className="dashboard-data" aria-busy={loading}>
        <Metrics resources={resources} rooms={rooms} loading={loading} />
        {loading ? (
          <ChartSkeletons />
        ) : (
          <>
            <Suspense fallback={<ChartSkeletons />}>
              <DashboardCharts departments={departments && distribution?.departments}
                semesters={distribution?.semesters} rooms={rooms} />
            </Suspense>
            <UpcomingExams exams={resources?.exams.data} subjects={resources?.subjects.data}
              sessions={resources?.sessions.data} />
          </>
        )}
      </div>
      <QuickActions />
    </div>
  )
}
