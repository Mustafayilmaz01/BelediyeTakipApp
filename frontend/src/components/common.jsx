// components/common.jsx
import { format } from 'date-fns'
import { tr } from 'date-fns/locale'

// ---- Status Badge ----
const STATUS_MAP = {
  WAITING:     { label: 'Bekliyor',       cls: 'badge-waiting'   },
  ASSIGNED:    { label: 'Atandı',         cls: 'badge-assigned'  },
  IN_PROGRESS: { label: 'Devam Ediyor',   cls: 'badge-progress'  },
  TESTING:     { label: 'Test Aşamasında',cls: 'badge-testing'   },
  DONE:        { label: 'Tamamlandı',     cls: 'badge-done'      },
  CANCELLED:   { label: 'İptal Edildi',   cls: 'badge-cancelled' },
}

export function StatusBadge({ status }) {
  const s = STATUS_MAP[status] || { label: status, cls: '' }
  return <span className={`badge ${s.cls}`}>{s.label}</span>
}

// ---- Priority Badge ----
const PRI_MAP = {
  URGENT: { label: 'Acil',    cls: 'pri-urgent' },
  HIGH:   { label: 'Yüksek', cls: 'pri-high'   },
  MEDIUM: { label: 'Orta',   cls: 'pri-medium' },
  LOW:    { label: 'Düşük',  cls: 'pri-low'    },
}

export function PriorityBadge({ priority }) {
  const p = PRI_MAP[priority] || { label: priority, cls: '' }
  return <span className={p.cls}>{p.label}</span>
}

// ---- Avatar ---- 
export function Avatar({ name = '', size = 'md' }) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  return (
    <div className={`avatar ${size === 'sm' ? 'avatar-sm' : ''}`}>
      {initials}
    </div>
  )
}

// ---- Date formatter ----
export function DateDisplay({ date }) {
  if (!date) return <span className="text-muted">—</span>
  return (
    <span className="text-sm text-muted">
      {format(new Date(date), 'dd MMM yyyy HH:mm', { locale: tr })}
    </span>
  )
}

// ---- Loading spinner ----
export function Spinner() {
  return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',padding:'40px'}}>
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" style={{animation:'spin 0.8s linear infinite'}}>
        <circle cx="16" cy="16" r="14" stroke="#e5e7eb" strokeWidth="3"/>
        <path d="M16 2 A14 14 0 0 1 30 16" stroke="#2D6BE4" strokeWidth="3" strokeLinecap="round"/>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </svg>
    </div>
  )
}

// ---- Empty state ----
export function EmptyState({ message = 'Kayıt bulunamadı' }) {
  return (
    <div style={{textAlign:'center',padding:'40px',color:'var(--text-tertiary)'}}>
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{margin:'0 auto 12px'}}>
        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
      </svg>
      <p>{message}</p>
    </div>
  )
}

// ---- Modal wrapper ----
export function Modal({ title, onClose, children, footer }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-title">
          {title}
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        {children}
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  )
}

export { STATUS_MAP, PRI_MAP }
