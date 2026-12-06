import { useEffect, useState } from 'react'
import { listDepartments, listStudents } from '../services/students.js'

export default function useStudentDirectory() {
  const [version, setVersion] = useState(0)
  const [studentResult, setStudentResult] = useState(null)
  const [departmentResult, setDepartmentResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    listStudents(signal).then(
      (students) => { if (!signal.aborted) setStudentResult({ version, students }) },
      (error) => { if (!signal.aborted) setStudentResult({ version, error }) },
    )
    listDepartments(signal).then(
      (departments) => {
        if (!signal.aborted) {
          setDepartmentResult({ version, departments: [...departments].sort((a, b) => a.name.localeCompare(b.name)) })
        }
      },
      (error) => { if (!signal.aborted) setDepartmentResult({ version, error }) },
    )
    return () => controller.abort()
  }, [version])

  return {
    students: studentResult?.students,
    studentError: studentResult?.version === version ? studentResult.error : null,
    departments: departmentResult?.departments,
    departmentError: departmentResult?.version === version ? departmentResult.error : null,
    loadingStudents: studentResult?.version !== version,
    loadingDepartments: departmentResult?.version !== version,
    refresh: () => setVersion((current) => current + 1),
  }
}
