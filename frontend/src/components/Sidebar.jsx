import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d}/>
  </svg>
)

const icons = {
  dashboard: 'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  tickets:   'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
  newTicket: 'M12 5v14M5 12h14',
  myTickets: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  assigned:  'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  users:     'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
  reports:   'M18 20V10M12 20V4M6 20v-6',
  settings:  'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z',
  logout:    'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
  dept:      'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
}

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    toast.success('Çıkış yapıldı')
    navigate('/login')
  }

  const initials = user?.fullName?.split(' ').map(w => w[0]).join('').slice(0, 2) || 'KU'
  const isAdmin  = user?.role === 'ADMIN'
  const isWorker = user?.role === 'WORKER'

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">
          <Icon d={icons.dept}/>
        </div>
        <div>
          <div className="logo-text">İş Takip Sistemi</div>
          <div className="logo-sub">{user?.departmentName || 'Belediye'}</div>
        </div>
      </div>

      <div className="nav-section">
        <div className="nav-group-label">Genel</div>

        {(isAdmin || isWorker) && (
          <NavLink to="/dashboard" className={({isActive}) => `nav-link${isActive?' active':''}`}>
            <Icon d={icons.dashboard}/> Dashboard
          </NavLink>
        )}

        <NavLink to="/tickets" className={({isActive}) => `nav-link${isActive?' active':''}`}>
          <Icon d={icons.tickets}/> Tüm Talepler
        </NavLink>

        <NavLink to="/tickets/new" className={({isActive}) => `nav-link${isActive?' active':''}`}>
          <Icon d={icons.newTicket}/> Yeni Talep
        </NavLink>

        <NavLink to="/my-tickets" className={({isActive}) => `nav-link${isActive?' active':''}`}>
          <Icon d={icons.myTickets}/> Taleplerim
        </NavLink>

        {(isAdmin || isWorker) && (
          <NavLink to="/assigned" className={({isActive}) => `nav-link${isActive?' active':''}`}>
            <Icon d={icons.assigned}/> Bana Atananlar
          </NavLink>
        )}
      </div>

      {isAdmin && (
        <div className="nav-section">
          <div className="nav-group-label">Yönetim</div>
          <NavLink to="/admin/users" className={({isActive}) => `nav-link${isActive?' active':''}`}>
            <Icon d={icons.users}/> Kullanıcılar
          </NavLink>
          <NavLink to="/admin/departments" className={({isActive}) => `nav-link${isActive?' active':''}`}>
            <Icon d={icons.dept}/> Departmanlar
          </NavLink>
          <NavLink to="/admin/reports" className={({isActive}) => `nav-link${isActive?' active':''}`}>
            <Icon d={icons.reports}/> Raporlar
          </NavLink>
        </div>
      )}

      <div className="sidebar-footer">
        <div className="avatar">{initials}</div>
        <div style={{flex:1}}>
          <div className="avatar-name">{user?.fullName}</div>
          <div className="avatar-role">{user?.role}</div>
        </div>
        <button onClick={handleLogout} className="btn btn-icon btn-secondary" title="Çıkış">
          <Icon d={icons.logout}/>
        </button>
      </div>
    </aside>
  )
}
