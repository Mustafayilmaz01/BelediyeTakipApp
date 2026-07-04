import {
  BrowserRouter, Routes, Route, Navigate,
  NavLink, useNavigate, useParams
} from 'react-router-dom'
import {
  QueryClient, QueryClientProvider,
  useQuery, useMutation, useQueryClient
} from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import {
  createContext, useContext, useState,
  useCallback, useEffect, useRef
} from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, CartesianGrid, Legend
} from 'recharts'
import './index.css'

// ─────────────────────────────────────────────
// API
// ─────────────────────────────────────────────
const api = axios.create({ baseURL: '', timeout: 20000, headers: { 'Content-Type': 'application/json' } })

api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('token')
  if (t) cfg.headers.Authorization = `Bearer ${t}`
  return cfg
})
api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
    localStorage.clear()
    window.location.replace('/login')
  }
  return Promise.reject(err)
})

const deptAPI   = {
  getAll:  ()    => api.get('/api/departments'),
  create:  d     => api.post('/api/departments', d),
  update:  (id,d)=> api.put(`/api/departments/${id}`, d),
  delete:  id    => api.delete(`/api/departments/${id}`),
}
const authAPI   = { login: d => api.post('/api/auth/login', d) }
const userAPI   = {
  getAll:    ()      => api.get('/api/users'),
  getWorkers:id      => api.get(`/api/users/workers/department/${id}`),
  create:    d       => api.post('/api/users', d),
  delete:    id      => api.delete(`/api/users/${id}`),
}
const ticketAPI = {
  getAll:      p     => api.get('/api/tickets', { params: p }),
  getById:     id    => api.get(`/api/tickets/${id}`),
  getMy:       ()    => api.get('/api/tickets/my'),
  getAssigned: ()    => api.get('/api/tickets/assigned-to-me'),
  create:      d     => api.post('/api/tickets', d),
  updateStatus:(id,d)=> api.patch(`/api/tickets/${id}/status`, d),
  addComment:  (id,d)=> api.post(`/api/tickets/${id}/comments`, d),
  getDashboard:()    => api.get('/api/tickets/dashboard/stats'),
}
const reportAPI = {
  excel: () => api.get('/api/reports/excel', { responseType: 'blob' }),
  pdf:   () => api.get('/api/reports/pdf',   { responseType: 'blob' }),
}
const dl = (blob, name) => {
  const u = URL.createObjectURL(blob)
  Object.assign(document.createElement('a'), { href: u, download: name }).click()
  URL.revokeObjectURL(u)
}

// ─────────────────────────────────────────────
// Auth Context
// ─────────────────────────────────────────────
const AuthCtx = createContext(null)
function AuthProvider({ children }) {
  const [user,  setUser]  = useState(() => { try { return JSON.parse(localStorage.getItem('user') || 'null') } catch { return null } })
  const [token, setToken] = useState(() => localStorage.getItem('token') || null)

  const login = useCallback(async payload => {
    const { data } = await authAPI.login(payload)
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setToken(data.token); setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(() => {
    localStorage.clear()
    setToken(null); setUser(null)
  }, [])

  return (
    <AuthCtx.Provider value={{ user, token, login, logout, isAuth: !!token }}>
      {children}
    </AuthCtx.Provider>
  )
}
const useAuth = () => useContext(AuthCtx)

const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } } })

// ─────────────────────────────────────────────
// Constants & helpers
// ─────────────────────────────────────────────
const STATUS = {
  WAITING:     { label: 'Bekliyor',        cls: 'b-waiting'   },
  ASSIGNED:    { label: 'Atandı',          cls: 'b-assigned'  },
  IN_PROGRESS: { label: 'Devam Ediyor',    cls: 'b-progress'  },
  TESTING:     { label: 'Test',            cls: 'b-testing'   },
  DONE:        { label: 'Tamamlandı',      cls: 'b-done'      },
  CANCELLED:   { label: 'İptal',           cls: 'b-cancelled' },
}
const PRI = {
  URGENT: { label: 'Acil',   cls: 'p-urgent', dot: '#E24B4A' },
  HIGH:   { label: 'Yüksek', cls: 'p-high',   dot: '#EF9F27' },
  MEDIUM: { label: 'Orta',   cls: 'p-medium', dot: '#6B7280' },
  LOW:    { label: 'Düşük',  cls: 'p-low',    dot: '#3B9B39' },
}
// Departmanlar artık tamamen dynamic — backend'den gelir
const PIE_COLORS = ['#F59E0B','#3B82F6','#10B981','#EF4444','#8B5CF6']

const SBadge = ({ s }) => { const x = STATUS[s] || { label: s, cls: '' }; return <span className={`sbadge ${x.cls}`}>{x.label}</span> }
const PBadge = ({ p }) => {
  const x = PRI[p] || { label: p, dot: '#888' }
  return <span className="pbadge"><span style={{ width: 6, height: 6, borderRadius: '50%', background: x.dot, display: 'inline-block', marginRight: 5 }} />{x.label}</span>
}
const Avatar = ({ name = '', size = 32 }) => {
  const ini = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  return <div className="av" style={{ width: size, height: size, fontSize: size * 0.35 }}>{ini}</div>
}
const Spinner = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, gap: 12, color: 'var(--muted)' }}>
    <div className="spin-ring" />
    Yükleniyor…
  </div>
)
const fmt = d => d ? new Date(d).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

// ─────────────────────────────────────────────
// Guard & redirect
// ─────────────────────────────────────────────
function RequireAuth({ children, roles }) {
  const { isAuth, user } = useAuth()
  if (!isAuth) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user?.role)) return <Navigate to="/" replace />
  return children
}
function Root() {
  const { isAuth, user } = useAuth()
  if (!isAuth) return <Navigate to="/login" replace />
  return <Navigate to={user?.role === 'REQUESTER' ? '/my-tickets' : '/dashboard'} replace />
}

// ─────────────────────────────────────────────
// LOGIN — iki adım: firma seçimi (talep eden) veya direkt giriş
// ─────────────────────────────────────────────
function Login() {
  const { login, isAuth, user } = useAuth()
  const nav = useNavigate()
  const [role, setRole]   = useState('')
  const [form, setForm]   = useState({ username: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [step, setStep]   = useState(1)

  useEffect(() => {
    if (isAuth) nav(user?.role === 'REQUESTER' ? '/my-tickets' : '/dashboard', { replace: true })
  }, [isAuth])

  // Login artık departmentId göndermez — backend kullanıcının kendi dept'ini bilir
  const submit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      // Backend'e departmentId göndermiyoruz — kullanıcının kaydındaki dept kullanılır
      const u = await login({ username: form.username, password: form.password, departmentId: 1 })
      toast.success(`Hoş geldiniz, ${u.fullName}!`)
      nav(u.role === 'REQUESTER' ? '/my-tickets' : '/dashboard', { replace: true })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Kullanıcı adı veya şifre hatalı')
    } finally { setLoading(false) }
  }

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  return (
    <div className="login-bg">
      <div className="login-left">
        <div className="login-brand">
          <div className="login-logo">🏛️</div>
          <h1>Belediye<br />İş Takip</h1>
          <p>Kurumsal talep süreçlerini tek platformda yönetin. Şeffaf, hızlı ve izlenebilir.</p>
        </div>
        <div className="login-stats">
          <div className="ls-item"><span className="ls-num">5</span><span className="ls-lbl">Kurum</span></div>
          <div className="ls-item"><span className="ls-num">3</span><span className="ls-lbl">Rol Seviyesi</span></div>
          <div className="ls-item"><span className="ls-num">∞</span><span className="ls-lbl">Talep Kapasitesi</span></div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          {step === 1 ? (
            <>
              <div className="lc-head">
                <h2>Sisteme Giriş</h2>
                <p>Hesabınızın türünü seçin</p>
              </div>
              <div className="role-cards">
                <button className={`role-card ${role === 'requester' ? 'selected' : ''}`}
                  onClick={() => { setRole('requester'); setStep(2) }}>
                  <div className="rc-icon">📝</div>
                  <div className="rc-title">Talep Eden</div>
                  <div className="rc-desc">İş talebi oluşturun ve takip edin</div>
                </button>
                <button className={`role-card ${role === 'staff' ? 'selected' : ''}`}
                  onClick={() => { setRole('staff'); setStep(2) }}>
                  <div className="rc-icon">⚙️</div>
                  <div className="rc-title">Personel / Yönetici</div>
                  <div className="rc-desc">Talepleri yönetin ve güncelleyin</div>
                </button>
              </div>
            </>
          ) : (
            <>
              <button className="back-btn" onClick={() => setStep(1)}>← Geri</button>
              <div className="lc-head">
                <h2>{role === 'requester' ? 'Talep Eden Girişi' : 'Personel Girişi'}</h2>
                <p>Kullanıcı adı ve şifrenizi girin</p>
              </div>

              <form onSubmit={submit}>
                <div className="fg">
                  <label>Kullanıcı Adı</label>
                  <input className="fi" type="text" value={form.username} onChange={set('username')} required placeholder="kullanici.adi" autoComplete="username" />
                </div>
                <div className="fg">
                  <label>Şifre</label>
                  <input className="fi" type="password" value={form.password} onChange={set('password')} required placeholder="••••••••" autoComplete="current-password" />
                </div>

                <button type="submit" className="login-btn" disabled={loading}>
                  {loading ? <><div className="btn-spin" /> Giriş yapılıyor…</> : 'Giriş Yap →'}
                </button>
              </form>

              <div className="test-hint">
                <strong>Test hesapları (şifre: Admin123!)</strong>
                <div className="th-row"><code>talep_eden</code><span>Talep Eden</span></div>
                <div className="th-row"><code>muhendis</code><span>Personel</span></div>
                <div className="th-row"><code>admin</code><span>Yönetici</span></div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// REQUESTER LAYOUT
// ─────────────────────────────────────────────
function ReqLayout({ children }) {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const doLogout = () => { logout(); nav('/login', { replace: true }); toast('Çıkış yapıldı.') }

  return (
    <div className="shell">
      <aside className="side req-side">
        <div className="side-top">
          <div className="side-brand">
            <span className="sb-icon">🏛️</span>
            <div><div className="sb-name">İş Takip</div><div className="sb-sub">Talep Portalı</div></div>
          </div>
          <nav className="side-nav">
            <NavLink to="/my-tickets" className={({ isActive }) => `sn-link${isActive ? ' active' : ''}`}>
              <span className="sn-icon">📋</span> Taleplerim
            </NavLink>
            <NavLink to="/new-ticket" className={({ isActive }) => `sn-link${isActive ? ' active' : ''}`}>
              <span className="sn-icon">➕</span> Yeni Talep
            </NavLink>
          </nav>
        </div>
        <div className="side-foot">
          <Avatar name={user?.fullName} />
          <div className="sf-info">
            <div className="sf-name">{user?.fullName}</div>
            <div className="sf-role req-chip">Talep Eden</div>
          </div>
          <button className="logout-ico" onClick={doLogout} title="Çıkış Yap">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
          </button>
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <div className="tb-left">
            <span className="tb-title">Belediye İş Takip Sistemi</span>
          </div>
          <div className="tb-right">
            <span className="role-pill req-pill">Talep Eden</span>
            <div className="tb-user">
              <Avatar name={user?.fullName} size={28} />
              <span>{user?.fullName}</span>
            </div>
            <button className="tb-logout" onClick={doLogout}>Çıkış</button>
          </div>
        </div>
        <div className="page">{children}</div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// WORKER/ADMIN LAYOUT
// ─────────────────────────────────────────────
function StaffLayout({ children }) {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const isAdmin = user?.role === 'ADMIN'
  const doLogout = () => { logout(); nav('/login', { replace: true }); toast('Çıkış yapıldı.') }

  return (
    <div className="shell">
      <aside className="side">
        <div className="side-top">
          <div className="side-brand">
            <span className="sb-icon">🏛️</span>
            <div><div className="sb-name">İş Takip Sistemi</div><div className="sb-sub">{user?.departmentName || 'Yönetim'}</div></div>
          </div>
          <nav className="side-nav">
            <div className="sn-section">Genel</div>
            <NavLink to="/dashboard" className={({ isActive }) => `sn-link${isActive ? ' active' : ''}`}>
              <span className="sn-icon">📊</span> Dashboard
            </NavLink>
            <NavLink to="/tickets" className={({ isActive }) => `sn-link${isActive ? ' active' : ''}`}>
              <span className="sn-icon">📋</span> Tüm Talepler
            </NavLink>
            <NavLink to="/assigned" className={({ isActive }) => `sn-link${isActive ? ' active' : ''}`}>
              <span className="sn-icon">✅</span> Bana Atananlar
            </NavLink>
            {isAdmin && (
              <>
                <div className="sn-section">Yönetim</div>
                <NavLink to="/admin/users" className={({ isActive }) => `sn-link${isActive ? ' active' : ''}`}>
                  <span className="sn-icon">👥</span> Kullanıcılar
                </NavLink>
                <NavLink to="/admin/departments" className={({ isActive }) => `sn-link${isActive ? ' active' : ''}`}>
                  <span className="sn-icon">🏢</span> Departmanlar
                </NavLink>
                <NavLink to="/admin/reports" className={({ isActive }) => `sn-link${isActive ? ' active' : ''}`}>
                  <span className="sn-icon">📈</span> Raporlar
                </NavLink>
              </>
            )}
            {!isAdmin && (
              <>
                <div className="sn-section">Raporlar</div>
                <NavLink to="/admin/reports" className={({ isActive }) => `sn-link${isActive ? ' active' : ''}`}>
                  <span className="sn-icon">📈</span> Raporlar
                </NavLink>
              </>
            )}
          </nav>
        </div>
        <div className="side-foot">
          <Avatar name={user?.fullName} />
          <div className="sf-info">
            <div className="sf-name">{user?.fullName}</div>
            <div className={`sf-role ${isAdmin ? 'admin-chip' : 'worker-chip'}`}>{isAdmin ? 'Yönetici' : 'Personel'}</div>
          </div>
          <button className="logout-ico" onClick={doLogout} title="Çıkış Yap">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
          </button>
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <div className="tb-left"><span className="tb-title">Belediye İş Takip Sistemi</span></div>
          <div className="tb-right">
            <span className={`role-pill ${isAdmin ? 'admin-pill' : 'worker-pill'}`}>{isAdmin ? 'Yönetici' : 'Personel'}</span>
            <div className="tb-user"><Avatar name={user?.fullName} size={28} /><span>{user?.fullName}</span></div>
            <button className="tb-logout" onClick={doLogout}>Çıkış</button>
          </div>
        </div>
        <div className="page">{children}</div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// MY TICKETS — Requester
// ─────────────────────────────────────────────
function MyTickets() {
  const nav = useNavigate()
  const [filter, setFilter] = useState('')
  const { data, isLoading } = useQuery({ queryKey: ['my-tickets'], queryFn: () => ticketAPI.getMy().then(r => r.data) })
  const all = data || []
  const tickets = filter ? all.filter(t => t.status === filter) : all

  const counts = Object.keys(STATUS).reduce((a, k) => ({ ...a, [k]: all.filter(t => t.status === k).length }), {})

  return (
    <div>
      <div className="pg-header">
        <div>
          <h1 className="pg-title">Taleplerim</h1>
          <p className="pg-sub">{all.length} toplam talep</p>
        </div>
        <button className="btn-primary" onClick={() => nav('/new-ticket')}>+ Yeni Talep</button>
      </div>

      {/* Durum kartları */}
      <div className="status-cards">
        {Object.entries(STATUS).map(([k, v]) => (
          <button key={k} className={`sc-item ${filter === k ? 'sc-active' : ''}`}
            onClick={() => setFilter(filter === k ? '' : k)}>
            <span className={`sbadge ${v.cls}`} style={{ marginBottom: 6 }}>{v.label}</span>
            <span className="sc-count">{counts[k] || 0}</span>
          </button>
        ))}
      </div>

      {isLoading ? <Spinner /> : tickets.length === 0 ? (
        <div className="empty-box">
          <div style={{ fontSize: 56, marginBottom: 16 }}>📭</div>
          <h3>{filter ? `"${STATUS[filter]?.label}" durumunda talep yok` : 'Henüz talep oluşturmadınız'}</h3>
          <p>{filter ? 'Farklı bir durum filtresi deneyin.' : 'Yeni bir iş talebi oluşturarak başlayın.'}</p>
          {!filter && <button className="btn-primary" style={{ marginTop: 16 }} onClick={() => nav('/new-ticket')}>İlk Talebinizi Oluşturun</button>}
        </div>
      ) : (
        <div className="tcard-grid">
          {tickets.map(t => (
            <div key={t.id} className="tcard" onClick={() => nav(`/ticket/${t.id}`)}>
              <div className="tcard-head">
                <code className="tid">#{t.id}</code>
                <SBadge s={t.status} />
              </div>
              <h3 className="tcard-title">{t.title}</h3>
              {t.description && <p className="tcard-desc">{t.description.slice(0, 100)}{t.description.length > 100 ? '…' : ''}</p>}
              <div className="tcard-foot">
                <PBadge p={t.priority} />
                <span className="tcard-date">{fmt(t.createdAt)}</span>
              </div>
              {t.assignedUser && (
                <div className="tcard-assigned">
                  <Avatar name={t.assignedUser.fullName} size={20} />
                  <span>{t.assignedUser.fullName}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// NEW TICKET — Requester only
// ─────────────────────────────────────────────
function NewTicket() {
  const nav = useNavigate()
  const qcl = useQueryClient()
  const [form, setForm] = useState({ title: '', description: '', priority: 'MEDIUM', assignedUserId: '', departmentId: '' })
  const [workers, setWorkers] = useState([])
  const [loadingWorkers, setLoadingWorkers] = useState(false)

  // Tüm departmanları backend'den çek — dynamic
  const { data: depts = [] } = useQuery({ queryKey: ['depts'], queryFn: () => deptAPI.getAll().then(r => r.data) })

  // Departman değişince o departmanın personelini getir
  useEffect(() => {
    if (!form.departmentId) { setWorkers([]); return }
    setLoadingWorkers(true)
    setForm(f => ({ ...f, assignedUserId: '' }))
    userAPI.getWorkers(Number(form.departmentId))
      .then(r => setWorkers(r.data))
      .catch(() => setWorkers([]))
      .finally(() => setLoadingWorkers(false))
  }, [form.departmentId])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const mut = useMutation({
    mutationFn: () => ticketAPI.create({
      title: form.title, description: form.description,
      priority: form.priority,
      assignedUserId: Number(form.assignedUserId),
      departmentId:   Number(form.departmentId),
    }),
    onSuccess: res => { toast.success('Talep oluşturuldu!'); qcl.invalidateQueries(['my-tickets']); nav(`/ticket/${res.data.id}`) },
    onError: err => toast.error(err.response?.data?.message || 'Hata oluştu')
  })

  const submit = e => {
    e.preventDefault()
    if (!form.title.trim())     { toast.error('Başlık gerekli'); return }
    if (!form.departmentId)     { toast.error('Departman seçin'); return }
    if (!form.assignedUserId)   { toast.error('Personel seçin'); return }
    mut.mutate()
  }

  return (
    <div className="form-page">
      <div className="pg-header" style={{ marginBottom: 24 }}>
        <div>
          <button className="back-link" onClick={() => nav(-1)}>← Geri dön</button>
          <h1 className="pg-title">Yeni İş Talebi</h1>
        </div>
      </div>

      <form onSubmit={submit} className="form-card">
        <div className="fc-section">
          <h3 className="fc-sec-title">Talep Detayları</h3>
          <div className="fg">
            <label className="flabel">Başlık <span className="req">*</span></label>
            <input className="fi" type="text" required maxLength={200}
              placeholder="Kısa ve net bir başlık yazın"
              value={form.title} onChange={set('title')} />
          </div>
          <div className="fg">
            <label className="flabel">Açıklama</label>
            <textarea className="fi" rows={5}
              placeholder="Sorunun detaylarını, nerede yaşandığını ve ne zaman başladığını açıklayın…"
              value={form.description} onChange={set('description')} />
          </div>
        </div>

        <div className="fc-divider" />

        <div className="fc-section">
          <h3 className="fc-sec-title">Departman ve Atama</h3>

          {/* Departman — backend'den dinamik olarak gelir */}
          <div className="fg">
            <label className="flabel">Talep Departmanı <span className="req">*</span></label>
            {depts.length === 0 ? (
              <div className="dept-loading">Departmanlar yükleniyor…</div>
            ) : (
              <div className="dept-grid">
                {depts.map(d => (
                  <button key={d.id} type="button"
                    className={`dept-btn ${form.departmentId === String(d.id) ? 'dept-sel' : ''}`}
                    onClick={() => setForm(f => ({ ...f, departmentId: String(d.id) }))}>
                    <span className="dept-ico">🏢</span>
                    <span>{d.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="fc-row">
            <div className="fg">
              <label className="flabel">Öncelik</label>
              <div className="pri-select">
                {Object.entries(PRI).map(([k, v]) => (
                  <button key={k} type="button"
                    className={`pri-btn ${form.priority === k ? 'pri-sel' : ''}`}
                    onClick={() => setForm(f => ({ ...f, priority: k }))}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: v.dot, display: 'inline-block' }} />
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="fg">
              <label className="flabel">Atanacak Personel <span className="req">*</span></label>
              <select className="fi" value={form.assignedUserId} onChange={set('assignedUserId')}
                disabled={!form.departmentId || loadingWorkers} required>
                <option value="">
                  {!form.departmentId ? 'Önce departman seçin…'
                    : loadingWorkers ? 'Yükleniyor…'
                    : 'Personel seçin…'}
                </option>
                {workers.map(w => <option key={w.id} value={w.id}>{w.fullName}</option>)}
              </select>
              {form.departmentId && !loadingWorkers && workers.length === 0 && (
                <span className="fg-warn">⚠ Bu departmanda personel bulunamadı</span>
              )}
            </div>
          </div>
        </div>

        <div className="fc-divider" />

        <div className="fc-actions">
          <button type="button" className="btn-ghost" onClick={() => nav(-1)}>İptal</button>
          <button type="submit" className="btn-primary"
            disabled={mut.isPending || !form.departmentId || !form.assignedUserId}>
            {mut.isPending ? 'Gönderiliyor…' : '✓ Talebi Oluştur'}
          </button>
        </div>
      </form>
    </div>
  )
}

// ─────────────────────────────────────────────
// TICKET DETAIL — shared
// ─────────────────────────────────────────────
function TicketDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const nav = useNavigate()
  const qcl = useQueryClient()
  const [comment, setComment]         = useState('')
  const [newStatus, setNewStatus]     = useState('')
  const [closingNote, setClosingNote] = useState('')
  const [statusNote, setStatusNote]   = useState('')

  const { data: ticket, isLoading } = useQuery({
    queryKey: ['ticket', id],
    queryFn:  () => ticketAPI.getById(id).then(r => r.data)
  })

  const updStatus = useMutation({
    mutationFn: () => ticketAPI.updateStatus(id, { status: newStatus, note: statusNote || undefined, closingNote: newStatus === 'DONE' ? closingNote : undefined }),
    onSuccess: () => {
      toast.success('Durum güncellendi')
      qcl.invalidateQueries(['ticket', id])
      qcl.invalidateQueries(['tickets']); qcl.invalidateQueries(['assigned']); qcl.invalidateQueries(['dashboard'])
      setNewStatus(''); setStatusNote(''); setClosingNote('')
    },
    onError: err => toast.error(err.response?.data?.message || 'Güncelleme başarısız')
  })

  const addCom = useMutation({
    mutationFn: () => ticketAPI.addComment(id, { comment }),
    onSuccess: () => { toast.success('Yorum eklendi'); qcl.invalidateQueries(['ticket', id]); setComment('') },
    onError: err => toast.error(err.response?.data?.message || 'Yorum eklenemedi')
  })

  if (isLoading) return <Spinner />
  if (!ticket) return <div className="empty-box"><h3>Talep bulunamadı.</h3></div>

  const canUpdate = user?.role === 'WORKER' || user?.role === 'ADMIN'
  const isOpen    = ticket.status !== 'DONE' && ticket.status !== 'CANCELLED'
  const back      = user?.role === 'REQUESTER' ? '/my-tickets' : '/tickets'

  return (
    <div>
      <div className="pg-header" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="back-link" onClick={() => nav(back)}>← Geri dön</button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <code className="tid" style={{ fontSize: 13 }}>#{ticket.id}</code>
              <SBadge s={ticket.status} />
              <PBadge p={ticket.priority} />
            </div>
            <h1 className="pg-title" style={{ marginTop: 4 }}>{ticket.title}</h1>
          </div>
        </div>
        {/* Firma bilgisi — worker/admin görsün */}
        {user?.role !== 'REQUESTER' && ticket.requester?.departmentName && (
          <span className="company-tag">🏢 {ticket.requester.departmentName}</span>
        )}
      </div>

      <div className="detail-grid">
        {/* SOL */}
        <div className="detail-left">
          {/* Açıklama */}
          {ticket.description && (
            <div className="dcard">
              <h4 className="dcard-title">Açıklama</h4>
              <p className="dcard-body">{ticket.description}</p>
            </div>
          )}

          {/* Kapanış notu */}
          {ticket.closingNote && (
            <div className="dcard dcard-success">
              <h4 className="dcard-title">✅ Kapanış Notu</h4>
              <p className="dcard-body">{ticket.closingNote}</p>
            </div>
          )}

          {/* Yorumlar */}
          <div className="dcard">
            <h4 className="dcard-title">💬 Yorumlar</h4>
            {(ticket.comments || []).length === 0
              ? <p className="dcard-empty">Henüz yorum yok.</p>
              : (ticket.comments || []).map(c => (
                <div key={c.id} className="comment">
                  <div className="cm-head">
                    <Avatar name={c.user?.fullName} size={28} />
                    <div>
                      <span className="cm-name">{c.user?.fullName}</span>
                      <span className="cm-date">{fmt(c.createdAt)}</span>
                    </div>
                  </div>
                  <p className="cm-body">{c.comment}</p>
                </div>
              ))
            }
            <div className="cm-form">
              <textarea className="fi" rows={3} placeholder="Yorum veya güncelleme notu yazın…"
                value={comment} onChange={e => setComment(e.target.value)} />
              <button className="btn-primary btn-sm" onClick={() => addCom.mutate()}
                disabled={!comment.trim() || addCom.isPending}>
                {addCom.isPending ? 'Gönderiliyor…' : 'Yorum Ekle'}
              </button>
            </div>
          </div>

          {/* Geçmiş */}
          <div className="dcard">
            <h4 className="dcard-title">📜 İş Geçmişi</h4>
            {(ticket.history || []).length === 0
              ? <p className="dcard-empty">Geçmiş kaydı yok.</p>
              : (
                <div className="timeline">
                  {(ticket.history || []).map(h => (
                    <div key={h.id} className="tl-item">
                      <div className="tl-dot" />
                      <div className="tl-body">
                        <div className="tl-text">
                          {h.oldStatus ? <><span className="tl-from">{STATUS[h.oldStatus]?.label}</span> → </> : ''}
                          <strong>{STATUS[h.newStatus]?.label}</strong>
                          <span className="tl-who"> · {h.changedBy?.fullName}</span>
                          {h.note && <span className="tl-note"> — {h.note}</span>}
                        </div>
                        <div className="tl-date">{fmt(h.changedAt)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            }
          </div>
        </div>

        {/* SAĞ */}
        <div className="detail-right">
          {/* Meta */}
          <div className="dcard">
            <h4 className="dcard-title">ℹ Bilgiler</h4>
            <dl className="meta-list">
              <dt>Talep Eden</dt>
              <dd>
                <Avatar name={ticket.requester?.fullName} size={20} />
                {ticket.requester?.fullName}
              </dd>
              {user?.role !== 'REQUESTER' && (
                <>
                  <dt>Firma</dt>
                  <dd>{ticket.requester?.departmentName || '—'}</dd>
                </>
              )}
              <dt>Atanan Personel</dt>
              <dd>{ticket.assignedUser ? (
                <><Avatar name={ticket.assignedUser.fullName} size={20} />{ticket.assignedUser.fullName}</>
              ) : 'Atanmadı'}</dd>
              <dt>Departman</dt>
              <dd>{ticket.departmentName || '—'}</dd>
              <dt>Oluşturulma</dt>
              <dd>{fmt(ticket.createdAt)}</dd>
              <dt>Son Güncelleme</dt>
              <dd>{fmt(ticket.updatedAt)}</dd>
              {ticket.closedAt && <><dt>Kapanış</dt><dd>{fmt(ticket.closedAt)}</dd></>}
            </dl>
          </div>

          {/* Durum güncelle */}
          {canUpdate && isOpen && (
            <div className="dcard">
              <h4 className="dcard-title">🔄 Durum Güncelle</h4>
              <div className="fg">
                <label className="flabel">Yeni Durum</label>
                <select className="fi" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                  <option value="">Seçin…</option>
                  {Object.entries(STATUS).filter(([k]) => k !== ticket.status && k !== 'WAITING')
                    .map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              {newStatus && (
                <div className="fg">
                  <label className="flabel">Not (opsiyonel)</label>
                  <textarea className="fi" rows={2} placeholder="Kısa açıklama…"
                    value={statusNote} onChange={e => setStatusNote(e.target.value)} />
                </div>
              )}
              {newStatus === 'DONE' && (
                <div className="fg">
                  <label className="flabel">Kapanış Notu <span className="req">*</span></label>
                  <textarea className="fi" rows={3} placeholder="Yapılan işi özetleyin…"
                    value={closingNote} onChange={e => setClosingNote(e.target.value)} />
                </div>
              )}
              <button className="btn-primary w-full" onClick={() => updStatus.mutate()}
                disabled={!newStatus || (newStatus === 'DONE' && !closingNote.trim()) || updStatus.isPending}>
                {updStatus.isPending ? 'Güncelleniyor…' : 'Durumu Güncelle'}
              </button>
            </div>
          )}

          {!isOpen && (
            <div className={`dcard ${ticket.status === 'DONE' ? 'dcard-success' : 'dcard-grey'}`} style={{ textAlign: 'center', padding: '20px 16px' }}>
              {ticket.status === 'DONE' ? '✅ Talep tamamlandı' : '🚫 Talep iptal edildi'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────
function Dashboard() {
  const nav = useNavigate()
  const { data: stats, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: () => ticketAPI.getDashboard().then(r => r.data) })
  const { data: tickets }          = useQuery({ queryKey: ['tickets'],   queryFn: () => ticketAPI.getAll().then(r => r.data) })

  if (isLoading) return <Spinner />
  const s = stats || {}

  const pieData = [
    { name: 'Bekliyor',   value: s.waitingTickets    || 0 },
    { name: 'Devam Eden', value: s.inProgressTickets || 0 },
    { name: 'Tamamlandı', value: s.doneTickets       || 0 },
    { name: 'İptal',      value: s.cancelledTickets  || 0 },
  ].filter(d => d.value > 0)

  const barData = Object.entries(STATUS).map(([k, v]) => ({
    durum: v.label,
    adet: (tickets || []).filter(t => t.status === k).length
  }))

  const statItems = [
    { label: 'Toplam Talep',  val: s.totalTickets,      color: '#3B82F6', bg: '#EFF6FF', icon: '📋' },
    { label: 'Devam Eden',    val: s.inProgressTickets, color: '#F59E0B', bg: '#FFFBEB', icon: '⚡' },
    { label: 'Tamamlanan',    val: s.doneTickets,       color: '#10B981', bg: '#ECFDF5', icon: '✅' },
    { label: 'Acil Bekleyen', val: s.urgentTickets,     color: '#EF4444', bg: '#FEF2F2', icon: '🚨' },
  ]

  return (
    <div>
      <div className="pg-header">
        <div>
          <h1 className="pg-title">Dashboard</h1>
          <p className="pg-sub">Güncel talep durumu ve özet istatistikler</p>
        </div>
      </div>

      {/* Stat kartları */}
      <div className="stat-row">
        {statItems.map(({ label, val, color, bg, icon }) => (
          <div key={label} className="stat-kart" style={{ '--sk-color': color, '--sk-bg': bg }}>
            <div className="sk-icon">{icon}</div>
            <div className="sk-body">
              <div className="sk-val">{val || 0}</div>
              <div className="sk-lbl">{label}</div>
            </div>
            <div className="sk-bar" />
          </div>
        ))}
      </div>

      {/* Grafikler */}
      <div className="chart-row">
        {pieData.length > 0 && (
          <div className="dcard chart-card">
            <h4 className="dcard-title">Talep Durumu Dağılımı</h4>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={85} innerRadius={40}
                  dataKey="value" nameKey="name">
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [v, n]} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
        <div className="dcard chart-card">
          <h4 className="dcard-title">Duruma Göre Talep Sayısı</h4>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData} margin={{ bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="durum" tick={{ fontSize: 10 }} angle={-35} textAnchor="end" interval={0} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="adet" fill="#3B82F6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Personel iş yükü */}
      {(s.workerStats || []).length > 0 && (
        <div className="dcard" style={{ marginBottom: 20 }}>
          <h4 className="dcard-title">👥 Personel İş Yükü</h4>
          <div className="worker-grid">
            {(s.workerStats || []).map(w => (
              <div key={w.userId} className="wk-card">
                <div className="wk-head">
                  <Avatar name={w.fullName} size={36} />
                  <div>
                    <div className="wk-name">{w.fullName}</div>
                    <div className="wk-stats">
                      <span style={{ color: '#F59E0B' }}>{w.activeCount} aktif</span>
                      <span style={{ color: '#9CA3AF' }}> · </span>
                      <span style={{ color: '#10B981' }}>{w.doneCount} tamamlandı</span>
                    </div>
                  </div>
                </div>
                <div className="wk-bar-wrap">
                  <div className="wk-bar" style={{ width: `${Math.min(100, (w.activeCount / (s.totalTickets || 1)) * 100 * 3)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Son talepler */}
      <div className="dcard" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-header">
          <h4 className="dcard-title" style={{ margin: 0 }}>Son Talepler</h4>
          <button className="btn-ghost btn-sm" onClick={() => nav('/tickets')}>Tümünü Gör →</button>
        </div>
        <TicketTable tickets={(tickets || []).slice(0, 10)} showCompany onRow={t => nav(`/ticket/${t.id}`)} />
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// TABLE (paylaşılan)
// ─────────────────────────────────────────────
function TicketTable({ tickets = [], onRow, showCompany }) {
  if (!tickets.length) return <div className="table-empty">Gösterilecek talep yok.</div>
  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead>
          <tr>
            {['ID','Başlık','Durum','Öncelik','Talep Eden',showCompany && 'Firma','Atanan','Tarih'].filter(Boolean).map(h => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tickets.map(t => (
            <tr key={t.id} onClick={() => onRow?.(t)}>
              <td><code className="tid">#{t.id}</code></td>
              <td>
                <div className="tbl-title">{t.title}</div>
                {t.description && <div className="tbl-sub">{t.description.slice(0, 55)}…</div>}
              </td>
              <td><SBadge s={t.status} /></td>
              <td><PBadge p={t.priority} /></td>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Avatar name={t.requester?.fullName || ''} size={22} />
                  <span style={{ fontSize: 12 }}>{t.requester?.fullName || '—'}</span>
                </div>
              </td>
              {showCompany && <td><span className="company-tag">{t.requester?.departmentName || '—'}</span></td>}
              <td>
                {t.assignedUser
                  ? <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Avatar name={t.assignedUser.fullName} size={22} /><span style={{ fontSize: 12 }}>{t.assignedUser.fullName}</span></div>
                  : <span style={{ color: '#9CA3AF', fontSize: 12 }}>Atanmadı</span>}
              </td>
              <td style={{ fontSize: 12, color: '#9CA3AF', whiteSpace: 'nowrap' }}>{fmt(t.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─────────────────────────────────────────────
// ALL TICKETS — Staff
// ─────────────────────────────────────────────
function AllTickets() {
  const nav = useNavigate()
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['tickets', status],
    queryFn: () => ticketAPI.getAll(status ? { status } : {}).then(r => r.data)
  })

  const tickets = (data || []).filter(t =>
    !search || t.title.toLowerCase().includes(search.toLowerCase()) ||
    t.requester?.fullName?.toLowerCase().includes(search.toLowerCase()) ||
    t.requester?.departmentName?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <div className="pg-header">
        <div>
          <h1 className="pg-title">Tüm Talepler</h1>
          <p className="pg-sub">{tickets.length} talep listeleniyor</p>
        </div>
      </div>

      <div className="filter-row">
        <div className="search-box">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input placeholder="Başlık, talep eden, firma…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="filter-chips">
          {[['', 'Tümü'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => (
            <button key={k} className={`fchip ${status === k ? 'fchip-on' : ''}`} onClick={() => setStatus(k)}>{l}</button>
          ))}
        </div>
      </div>

      <div className="dcard" style={{ padding: 0, overflow: 'hidden' }}>
        {isLoading ? <Spinner /> : <TicketTable tickets={tickets} showCompany onRow={t => nav(`/ticket/${t.id}`)} />}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// ASSIGNED TO ME
// ─────────────────────────────────────────────
function AssignedToMe() {
  const nav = useNavigate()
  const { data, isLoading } = useQuery({ queryKey: ['assigned'], queryFn: () => ticketAPI.getAssigned().then(r => r.data) })
  if (isLoading) return <Spinner />
  const tickets = data || []

  return (
    <div>
      <div className="pg-header">
        <div>
          <h1 className="pg-title">Bana Atanan İşler</h1>
          <p className="pg-sub">{tickets.length} iş bekliyor</p>
        </div>
      </div>
      {tickets.length === 0
        ? <div className="empty-box"><div style={{ fontSize: 56 }}>✅</div><h3>Atanmış işiniz yok</h3><p>Yeni talepler atandığında burada görünecek.</p></div>
        : (
          <div className="tcard-grid">
            {tickets.map(t => (
              <div key={t.id} className="tcard" onClick={() => nav(`/ticket/${t.id}`)}>
                <div className="tcard-head"><code className="tid">#{t.id}</code><SBadge s={t.status} /></div>
                <h3 className="tcard-title">{t.title}</h3>
                {t.description && <p className="tcard-desc">{t.description.slice(0, 100)}</p>}
                <div style={{ marginTop: 8 }}>
                  <span className="company-tag">🏢 {t.requester?.departmentName || '—'}</span>
                </div>
                <div className="tcard-foot"><PBadge p={t.priority} /><span className="tcard-date">{fmt(t.createdAt)}</span></div>
                <div className="tcard-assigned">
                  <Avatar name={t.requester?.fullName || ''} size={20} />
                  <span>{t.requester?.fullName || '—'}</span>
                </div>
              </div>
            ))}
          </div>
        )
      }
    </div>
  )
}

// ─────────────────────────────────────────────
// REPORTS
// ─────────────────────────────────────────────
function Reports() {
  const [exp, setExp] = useState(null)
  const { data: stats } = useQuery({ queryKey: ['dashboard'], queryFn: () => ticketAPI.getDashboard().then(r => r.data) })
  const workerBar = (stats?.workerStats || []).map(w => ({ isim: w.fullName.split(' ')[0], Aktif: w.activeCount, Tamamlanan: w.doneCount }))

  const handle = async type => {
    setExp(type)
    try {
      const r = await (type === 'excel' ? reportAPI.excel() : reportAPI.pdf())
      dl(r.data, type === 'excel' ? 'talepler.xlsx' : 'talepler.pdf')
      toast.success('Rapor indirildi')
    } catch { toast.error('İndirme başarısız') }
    finally { setExp(null) }
  }

  return (
    <div>
      <div className="pg-header">
        <div><h1 className="pg-title">Raporlar</h1><p className="pg-sub">Talep istatistikleri ve dışa aktarım</p></div>
      </div>

      <div className="dcard" style={{ marginBottom: 20 }}>
        <h4 className="dcard-title">📤 Dışa Aktar</h4>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>Tüm talepleri Excel veya PDF formatında indirin.</p>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn-primary" onClick={() => handle('excel')} disabled={exp === 'excel'}>
            {exp === 'excel' ? 'İndiriliyor…' : '📊 Excel İndir (.xlsx)'}
          </button>
          <button className="btn-ghost" onClick={() => handle('pdf')} disabled={exp === 'pdf'}>
            {exp === 'pdf' ? 'İndiriliyor…' : '📄 PDF İndir'}
          </button>
        </div>
      </div>

      {workerBar.length > 0 && (
        <div className="dcard">
          <h4 className="dcard-title">Personel Performans Karşılaştırması</h4>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={workerBar} margin={{ bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="isim" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip /><Legend />
              <Bar dataKey="Aktif"      fill="#F59E0B" radius={[4,4,0,0]} />
              <Bar dataKey="Tamamlanan" fill="#10B981" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// ADMIN USERS — tam yönetim ekranı
// ─────────────────────────────────────────────
const ROLE_META = {
  REQUESTER: { label: 'Talep Eden', pill: 'req-pill',    icon: '📝', desc: 'İş talebi oluşturabilir ve kendi taleplerini takip edebilir' },
  WORKER:    { label: 'Personel',   pill: 'worker-pill', icon: '⚙️', desc: 'Talepleri görüntüler, durum güncelleyebilir, rapor alabilir' },
  ADMIN:     { label: 'Yönetici',   pill: 'admin-pill',  icon: '👑', desc: 'Tüm yetkiler — kullanıcı ve departman yönetimi dahil' },
}

function AdminUsers() {
  const qcl = useQueryClient()
  const { data: users = [], isLoading } = useQuery({ queryKey: ['users'], queryFn: () => userAPI.getAll().then(r => r.data) })
  const { data: depts = [] }            = useQuery({ queryKey: ['depts'], queryFn: () => deptAPI.getAll().then(r => r.data) })

  const [search,     setSearch]   = useState('')
  const [roleFilter, setRoleF]    = useState('')
  const [showModal,  setModal]    = useState(false)
  const [editUser,   setEditUser] = useState(null)   // null = yeni, obj = düzenle
  const [showPw,     setShowPw]   = useState(false)
  const [form, setForm] = useState({
    fullName: '', username: '', email: '',
    password: '', role: 'REQUESTER', departmentId: ''
  })

  const resetForm = () => {
    setForm({ fullName:'', username:'', email:'', password:'', role:'REQUESTER', departmentId:'' })
    setShowPw(false)
    setEditUser(null)
  }

  const openNew = () => { resetForm(); setModal(true) }

  const openEdit = u => {
    setEditUser(u)
    setForm({
      fullName:     u.fullName,
      username:     u.username,
      email:        u.email || '',
      password:     '',          // şifre düzenlemede boş bırakılırsa değişmez
      role:         u.role,
      departmentId: String(u.departmentId || ''),
    })
    setShowPw(false)
    setModal(true)
  }

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        fullName:     form.fullName,
        username:     form.username,
        email:        form.email,
        role:         form.role,
        departmentId: Number(form.departmentId),
        ...(form.password ? { password: form.password } : {}),
      }
      return editUser
        ? userAPI.update(editUser.id, payload)
        : userAPI.create({ ...payload, password: form.password })
    },
    onSuccess: () => {
      toast.success(editUser ? 'Kullanıcı güncellendi' : 'Kullanıcı oluşturuldu')
      qcl.invalidateQueries(['users'])
      setModal(false)
    },
    onError: err => toast.error(err.response?.data?.message || 'Hata oluştu')
  })

  const del = useMutation({
    mutationFn: id => userAPI.delete(id),
    onSuccess: () => { toast.success('Kullanıcı silindi'); qcl.invalidateQueries(['users']) },
    onError: err => toast.error(err.response?.data?.message || 'Silinemedi')
  })

  const canSave = form.fullName.trim() && form.username.trim() && form.departmentId &&
    (editUser ? true : form.password.length >= 6)

  // Filtrele
  const filtered = users.filter(u => {
    const matchSearch = !search ||
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      (u.departmentName || '').toLowerCase().includes(search.toLowerCase())
    const matchRole = !roleFilter || u.role === roleFilter
    return matchSearch && matchRole
  })

  // Özet sayılar
  const counts = { REQUESTER: 0, WORKER: 0, ADMIN: 0 }
  users.forEach(u => { if (counts[u.role] !== undefined) counts[u.role]++ })

  return (
    <div>
      {/* Başlık */}
      <div className="pg-header">
        <div>
          <h1 className="pg-title">Kullanıcı Yönetimi</h1>
          <p className="pg-sub">{users.length} kayıtlı kullanıcı</p>
        </div>
        <button className="btn-primary" onClick={openNew}>+ Yeni Kullanıcı</button>
      </div>

      {/* Özet kartlar */}
      <div className="um-summary">
        {Object.entries(ROLE_META).map(([k, v]) => (
          <button key={k} className={`um-sum-card ${roleFilter === k ? 'um-sum-active' : ''}`}
            onClick={() => setRoleF(roleFilter === k ? '' : k)}>
            <span className="um-sum-icon">{v.icon}</span>
            <span className="um-sum-count">{counts[k]}</span>
            <span className="um-sum-label">{v.label}</span>
          </button>
        ))}
        <button className={`um-sum-card ${roleFilter === '' ? 'um-sum-active' : ''}`}
          onClick={() => setRoleF('')}>
          <span className="um-sum-icon">👥</span>
          <span className="um-sum-count">{users.length}</span>
          <span className="um-sum-label">Tümü</span>
        </button>
      </div>

      {/* Arama */}
      <div className="filter-row" style={{ marginBottom: 16 }}>
        <div className="search-box" style={{ flex: 1, maxWidth: 360 }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input placeholder="Ad, kullanıcı adı veya departman ara…"
            value={search} onChange={e => setSearch(e.target.value)} />
          {search && (
            <button onClick={() => setSearch('')}
              style={{ background:'none', border:'none', cursor:'pointer', color:'var(--subtle)', fontSize:16, lineHeight:1 }}>✕</button>
          )}
        </div>
        <span style={{ fontSize: 13, color: 'var(--muted)', alignSelf: 'center' }}>
          {filtered.length} sonuç
        </span>
      </div>

      {/* Kullanıcı listesi — kart görünümü */}
      {isLoading ? <Spinner /> : (
        <div className="um-grid">
          {filtered.map(u => {
            const rm = ROLE_META[u.role] || { label: u.role, pill: '', icon: '👤', desc: '' }
            return (
              <div key={u.id} className="um-card">
                <div className="um-card-top">
                  <Avatar name={u.fullName} size={44} />
                  <div className="um-card-info">
                    <div className="um-name">{u.fullName}</div>
                    <code className="um-username">@{u.username}</code>
                    {u.email && <div className="um-email">{u.email}</div>}
                  </div>
                  <span className={`um-status ${u.active ? 'um-active' : 'um-passive'}`}>
                    {u.active ? 'Aktif' : 'Pasif'}
                  </span>
                </div>

                <div className="um-card-mid">
                  <div className="um-role-row">
                    <span className="um-role-icon">{rm.icon}</span>
                    <span className={`role-pill ${rm.pill}`} style={{ fontSize: 11 }}>{rm.label}</span>
                  </div>
                  <div className="um-dept">
                    🏢 {u.departmentName || '—'}
                  </div>
                </div>

                <div className="um-card-foot">
                  <button className="btn-ghost btn-sm" onClick={() => openEdit(u)}>
                    ✏️ Düzenle
                  </button>
                  <button className="btn-danger btn-sm"
                    onClick={() => window.confirm(`"${u.fullName}" silinsin mi?`) && del.mutate(u.id)}>
                    Sil
                  </button>
                </div>
              </div>
            )
          })}

          {filtered.length === 0 && (
            <div className="empty-box" style={{ gridColumn: '1/-1' }}>
              <div style={{ fontSize: 48 }}>👤</div>
              <h3>{search || roleFilter ? 'Eşleşen kullanıcı bulunamadı' : 'Henüz kullanıcı yok'}</h3>
              <p>{search || roleFilter ? 'Arama kriterlerini değiştirin.' : 'İlk kullanıcıyı ekleyin.'}</p>
              {!search && !roleFilter && (
                <button className="btn-primary" style={{ marginTop: 16 }} onClick={openNew}>
                  + Yeni Kullanıcı
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODAL — yeni / düzenle */}
      {showModal && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal um-modal">
            <div className="modal-head">
              {editUser ? `${editUser.fullName} — Düzenle` : 'Yeni Kullanıcı Oluştur'}
              <button className="modal-x" onClick={() => setModal(false)}>✕</button>
            </div>

            {/* Rol seçimi — görsel */}
            <div className="um-role-select">
              <div className="flabel" style={{ marginBottom: 10 }}>Kullanıcı Rolü *</div>
              {Object.entries(ROLE_META).map(([k, v]) => (
                <button key={k} type="button"
                  className={`um-role-card ${form.role === k ? 'um-role-sel' : ''}`}
                  onClick={() => setForm(f => ({ ...f, role: k }))}>
                  <span className="um-rc-icon">{v.icon}</span>
                  <div>
                    <div className="um-rc-title">{v.label}</div>
                    <div className="um-rc-desc">{v.desc}</div>
                  </div>
                  <div className={`um-rc-check ${form.role === k ? 'checked' : ''}`}>
                    {form.role === k && '✓'}
                  </div>
                </button>
              ))}
            </div>

            <div className="um-modal-divider" />

            {/* Kişisel bilgiler */}
            <div className="flabel" style={{ marginBottom: 10, marginTop: 4 }}>Kişisel Bilgiler</div>
            <div className="fg-row">
              <div className="fg">
                <label className="flabel">Ad Soyad <span className="req">*</span></label>
                <input className="fi" value={form.fullName} onChange={set('fullName')}
                  placeholder="Ahmet Yılmaz" required />
              </div>
              <div className="fg">
                <label className="flabel">E-posta</label>
                <input className="fi" type="email" value={form.email} onChange={set('email')}
                  placeholder="ahmet@belediye.tr" />
              </div>
            </div>

            <div className="um-modal-divider" />

            {/* Hesap bilgileri */}
            <div className="flabel" style={{ marginBottom: 10, marginTop: 4 }}>Hesap Bilgileri</div>
            <div className="fg-row">
              <div className="fg">
                <label className="flabel">Kullanıcı Adı <span className="req">*</span></label>
                <input className="fi" value={form.username} onChange={set('username')}
                  placeholder="ahmet.yilmaz" autoComplete="off" />
                <span className="fg-hint">Giriş yaparken kullanılacak</span>
              </div>
              <div className="fg">
                <label className="flabel">
                  Şifre {editUser ? <span className="fg-hint" style={{ display:'inline' }}>(boş bırakılırsa değişmez)</span> : <span className="req">*</span>}
                </label>
                <div className="pw-wrap">
                  <input className="fi" type={showPw ? 'text' : 'password'}
                    value={form.password} onChange={set('password')}
                    placeholder={editUser ? 'Değiştirmek için yaz…' : 'Min. 6 karakter'}
                    autoComplete="new-password" />
                  <button type="button" className="pw-toggle"
                    onClick={() => setShowPw(p => !p)} title={showPw ? 'Gizle' : 'Göster'}>
                    {showPw ? '🙈' : '👁️'}
                  </button>
                </div>
                {form.password && form.password.length < 6 && (
                  <span className="fg-warn">En az 6 karakter gerekli</span>
                )}
              </div>
            </div>

            {/* Departman */}
            <div className="fg">
              <label className="flabel">Departman <span className="req">*</span></label>
              <div className="dept-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(130px,1fr))' }}>
                {depts.map(d => (
                  <button key={d.id} type="button"
                    className={`dept-btn ${form.departmentId === String(d.id) ? 'dept-sel' : ''}`}
                    onClick={() => setForm(f => ({ ...f, departmentId: String(d.id) }))}>
                    <span className="dept-ico">🏢</span>
                    <span>{d.name}</span>
                  </button>
                ))}
              </div>
              {depts.length === 0 && (
                <span className="fg-warn">⚠ Önce departman tanımlanmalı</span>
              )}
            </div>

            <div className="modal-foot">
              <button className="btn-ghost" onClick={() => setModal(false)}>İptal</button>
              <button className="btn-primary" onClick={() => save.mutate()}
                disabled={!canSave || save.isPending}>
                {save.isPending ? 'Kaydediliyor…' : editUser ? '✓ Güncelle' : '✓ Kullanıcı Oluştur'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// ADMIN DEPARTMENTS
// ─────────────────────────────────────────────
function AdminDepartments() {
  const qcl = useQueryClient()
  const { data: depts = [], isLoading } = useQuery({
    queryKey: ['depts'],
    queryFn: () => deptAPI.getAll().then(r => r.data)
  })
  const [show, setShow]     = useState(false)
  const [editDept, setEdit] = useState(null) // null = yeni, obj = düzenle
  const [form, setForm]     = useState({ name: '', code: '', description: '' })
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const openNew  = () => { setForm({ name: '', code: '', description: '' }); setEdit(null); setShow(true) }
  const openEdit = d => { setForm({ name: d.name, code: d.code || '', description: d.description || '' }); setEdit(d); setShow(true) }

  const save = useMutation({
    mutationFn: () => editDept
      ? deptAPI.update(editDept.id, form)
      : deptAPI.create(form),
    onSuccess: () => {
      toast.success(editDept ? 'Departman güncellendi' : 'Departman eklendi')
      qcl.invalidateQueries(['depts'])
      setShow(false)
    },
    onError: err => toast.error(err.response?.data?.message || 'Hata oluştu')
  })

  const del = useMutation({
    mutationFn: id => deptAPI.delete(id),
    onSuccess: () => { toast.success('Departman silindi'); qcl.invalidateQueries(['depts']) },
    onError: err => toast.error(err.response?.data?.message || 'Silinemedi — bu departmana bağlı kayıt olabilir')
  })

  return (
    <div>
      <div className="pg-header">
        <div>
          <h1 className="pg-title">Departman Yönetimi</h1>
          <p className="pg-sub">{depts.length} departman tanımlı · Yeni departman eklenince tüm ekranlara yansır</p>
        </div>
        <button className="btn-primary" onClick={openNew}>+ Departman Ekle</button>
      </div>

      {isLoading ? <Spinner /> : (
        <div className="dept-cards">
          {depts.map(d => (
            <div key={d.id} className="dept-card">
              <div className="dc-head">
                <div className="dc-icon">🏢</div>
                <div className="dc-info">
                  <div className="dc-name">{d.name}</div>
                  {d.code && <code className="dc-code">{d.code}</code>}
                </div>
              </div>
              {d.description && <p className="dc-desc">{d.description}</p>}
              <div className="dc-foot">
                <button className="btn-ghost btn-sm" onClick={() => openEdit(d)}>Düzenle</button>
                <button className="btn-danger btn-sm"
                  onClick={() => window.confirm(`"${d.name}" departmanı silinsin mi?`) && del.mutate(d.id)}>
                  Sil
                </button>
              </div>
            </div>
          ))}
          {depts.length === 0 && (
            <div className="empty-box" style={{ gridColumn: '1/-1' }}>
              <div style={{ fontSize: 48 }}>🏢</div>
              <h3>Henüz departman yok</h3>
              <p>İlk departmanı ekleyerek başlayın.</p>
              <button className="btn-primary" style={{ marginTop: 16 }} onClick={openNew}>Departman Ekle</button>
            </div>
          )}
        </div>
      )}

      {show && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setShow(false)}>
          <div className="modal">
            <div className="modal-head">
              {editDept ? 'Departmanı Düzenle' : 'Yeni Departman'}
              <button className="modal-x" onClick={() => setShow(false)}>✕</button>
            </div>
            <div className="fg">
              <label className="flabel">Departman Adı <span className="req">*</span></label>
              <input className="fi" value={form.name} onChange={set('name')} required placeholder="örn. Bilgi İşlem" />
            </div>
            <div className="fg">
              <label className="flabel">Kısa Kod</label>
              <input className="fi" value={form.code} onChange={set('code')} placeholder="örn. BI" maxLength={10} />
            </div>
            <div className="fg">
              <label className="flabel">Açıklama</label>
              <textarea className="fi" rows={3} value={form.description} onChange={set('description')}
                placeholder="Departman hakkında kısa bilgi…" />
            </div>
            <div className="modal-foot">
              <button className="btn-ghost" onClick={() => setShow(false)}>İptal</button>
              <button className="btn-primary" onClick={() => save.mutate()} disabled={!form.name.trim() || save.isPending}>
                {save.isPending ? 'Kaydediliyor…' : editDept ? 'Güncelle' : 'Ekle'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// DETAIL WRAPPER
// ─────────────────────────────────────────────
function DetailWrap() {
  const { user } = useAuth()
  if (user?.role === 'REQUESTER') return <ReqLayout><TicketDetail /></ReqLayout>
  return <StaffLayout><TicketDetail /></StaffLayout>
}

// ─────────────────────────────────────────────
// APP
// ─────────────────────────────────────────────
export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <BrowserRouter>
          <Toaster position="top-right" toastOptions={{ duration: 3500, style: { fontSize: 13 } }} />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/"      element={<Root />} />

            <Route path="/my-tickets" element={<RequireAuth roles={['REQUESTER']}><ReqLayout><MyTickets /></ReqLayout></RequireAuth>} />
            <Route path="/new-ticket" element={<RequireAuth roles={['REQUESTER']}><ReqLayout><NewTicket /></ReqLayout></RequireAuth>} />

            <Route path="/dashboard"     element={<RequireAuth roles={['WORKER','ADMIN']}><StaffLayout><Dashboard /></StaffLayout></RequireAuth>} />
            <Route path="/tickets"       element={<RequireAuth roles={['WORKER','ADMIN']}><StaffLayout><AllTickets /></StaffLayout></RequireAuth>} />
            <Route path="/assigned"      element={<RequireAuth roles={['WORKER','ADMIN']}><StaffLayout><AssignedToMe /></StaffLayout></RequireAuth>} />
            <Route path="/admin/users"       element={<RequireAuth roles={['ADMIN']}><StaffLayout><AdminUsers /></StaffLayout></RequireAuth>} />
            <Route path="/admin/departments" element={<RequireAuth roles={['ADMIN']}><StaffLayout><AdminDepartments /></StaffLayout></RequireAuth>} />
            <Route path="/admin/reports"     element={<RequireAuth roles={['WORKER','ADMIN']}><StaffLayout><Reports /></StaffLayout></RequireAuth>} />

            <Route path="/ticket/:id" element={<RequireAuth><DetailWrap /></RequireAuth>} />
            <Route path="*"           element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
