import { Link, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AdminLayout from './layouts/AdminLayout.jsx'
import { navigation } from './layouts/navigation.js'
import DashboardPage from './pages/DashboardPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import StudentsPage from './pages/StudentsPage.jsx'
import PlaceholderPage from './pages/PlaceholderPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/students" element={<StudentsPage />} />
          {navigation.slice(1).filter(({ path }) => path !== '/students').map((entry) => (
            <Route key={entry.path} path={entry.path} element={<PlaceholderPage entry={entry} />} />
          ))}
          <Route path="*" element={<Link to="/">Return to dashboard</Link>} />
        </Route>
      </Route>
    </Routes>
  )
}
