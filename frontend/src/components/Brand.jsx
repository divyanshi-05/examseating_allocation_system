import { GraduationCap } from 'lucide-react'

export default function Brand({ compact = false }) {
  return (
    <div className="brand">
      <span className="brand-mark"><GraduationCap aria-hidden="true" size={24} /></span>
      {!compact && <span>Examination Admin<span className="brand-caption">MODULE 1</span></span>}
    </div>
  )
}
