import { Link, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AdminLayout from './layouts/AdminLayout.jsx'
import { navigation } from './layouts/navigation.js'
import DashboardPage from './pages/DashboardPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ExaminationsPage from './pages/ExaminationsPage.jsx'
import ExamRegistrationsPage from './pages/ExamRegistrationsPage.jsx'
import ExamSessionsPage from './pages/ExamSessionsPage.jsx'
import RoomsPage from './pages/RoomsPage.jsx'
import RoomSeatsPage from './pages/RoomSeatsPage.jsx'
import SubjectsPage from './pages/SubjectsPage.jsx'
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
          <Route path="/subjects" element={<SubjectsPage />} />
          <Route path="/exam-sessions" element={<ExamSessionsPage />} />
          <Route path="/examinations" element={<ExaminationsPage />} />
          <Route path="/examinations/:examId/registrations" element={<ExamRegistrationsPage />} />
          <Route path="/rooms" element={<RoomsPage />} />
          <Route path="/rooms/:roomId/seats" element={<RoomSeatsPage />} />
          {navigation.slice(1).filter(({ available }) => !available).map((entry) => (
            <Route key={entry.path} path={entry.path} element={<PlaceholderPage entry={entry} />} />
          ))}
          <Route path="*" element={<Link to="/">Return to dashboard</Link>} />
        </Route>
      </Route>
    </Routes>
  )
}
