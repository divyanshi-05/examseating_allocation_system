import {
  Armchair, Bell, BookOpen, Building2, CalendarDays, ClipboardList,
  LayoutDashboard, ScanLine, Users,
} from 'lucide-react'

export const navigation = [
  { path: '/', title: 'Dashboard', icon: LayoutDashboard },
  { path: '/students', title: 'Students', available: true, icon: Users, description: 'Manage the student directory and import CSV or XLSX records.' },
  { path: '/subjects', title: 'Subjects', available: true, icon: BookOpen, description: 'Manage subject codes and names for exam scheduling.' },
  { path: '/exam-sessions', title: 'Exam Sessions', available: true, icon: CalendarDays, description: 'Set the time windows shared by simultaneous exams.' },
  { path: '/examinations', title: 'Examinations', available: true, icon: ClipboardList, description: 'Schedule subjects and register students for exams.' },
  { path: '/rooms', title: 'Rooms and Seats', available: true, icon: Building2, description: 'Configure examination rooms, capacities, and seat labels.' },
  { path: '/seating-allocation', title: 'Seating Allocation', icon: Armchair, description: 'Review and approve seat assignments by exam session.' },
  { path: '/notifications', title: 'Notifications', icon: Bell, description: 'Preview recipients and seat details after allocation approval.' },
  { path: '/verification', title: 'RFID and Verification', icon: ScanLine, description: 'Manage card bindings and monitor verification logs.' },
]
