import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { departmentAPI } from '../api/apiClient'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const { login, isAuth } = useAuth()
  const navigate = useNavigate()

  const [departments, setDepartments] = useState([])
  const [form, setForm] = useState({ username: '', password: '', departmentId: '' })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isAuth) { navigate('/dashboard'); return }
    departmentAPI.getAll()
      .then(r => setDepartments(r.data))
      .catch(() => {})
  }, [isAuth])

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async e => {
    e.preventDefault()
    if (!form.departmentId) { toast.error('Lütfen kurum seçin'); return }
    setLoading(true)
    try {
      const user = await login({
        username:     form.username,
        password:     form.password,
        departmentId: Number(form.departmentId)
      })
      toast.success(`Hoş geldiniz, ${user.fullName}!`)
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Giriş başarısız')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <div className="login-logo-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" width="24" height="24">
              <path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
            </svg>
          </div>
          <div>
            <div className="login-title">İş Takip Sistemi</div>
            <div className="login-sub">Belediye Kurumsal Portalı</div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Kurum</label>
            <select className="form-control" value={form.departmentId} onChange={set('departmentId')} required>
              <option value="">Kurum seçin...</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Kullanıcı Adı</label>
            <input className="form-control" type="text"
              value={form.username} onChange={set('username')}
              placeholder="kullanici.adi" required autoComplete="username"/>
          </div>

          <div className="form-group">
            <label className="form-label">Şifre</label>
            <input className="form-control" type="password"
              value={form.password} onChange={set('password')}
              placeholder="••••••••" required autoComplete="current-password"/>
          </div>

          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>

        <p style={{marginTop:20, textAlign:'center', fontSize:12, color:'var(--text-secondary)'}}>
          Şifrenizi unuttunuz mu? Yöneticinizle iletişime geçin.
        </p>
      </div>
    </div>
  )
}
