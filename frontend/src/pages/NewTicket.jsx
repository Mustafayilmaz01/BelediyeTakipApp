import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ticketAPI, userAPI } from '../api/apiClient'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function NewTicket() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [workers, setWorkers] = useState([])
  const [form, setForm] = useState({
    title: '', description: '', priority: 'MEDIUM',
    assignedUserId: '', departmentId: user?.departmentId || ''
  })

  useEffect(() => {
    if (user?.departmentId) {
      userAPI.getWorkers(user.departmentId)
        .then(r => setWorkers(r.data))
        .catch(() => {})
    }
  }, [user?.departmentId])

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

  const mutation = useMutation({
    mutationFn: () => ticketAPI.create({
      ...form,
      assignedUserId: Number(form.assignedUserId),
      departmentId:   Number(form.departmentId),
    }),
    onSuccess: (res) => {
      toast.success('Talep oluşturuldu!')
      navigate(`/tickets/${res.data.id}`)
    },
    onError: err => toast.error(err.response?.data?.message || 'Hata oluştu')
  })

  const handleSubmit = e => {
    e.preventDefault()
    if (!form.assignedUserId) { toast.error('Personel seçin'); return }
    mutation.mutate()
  }

  return (
    <div style={{maxWidth:620}}>
      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:20}}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Geri</button>
        <h2 style={{fontSize:16,fontWeight:600}}>Yeni İş Talebi</h2>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="form-group">
            <label className="form-label">Talep Başlığı *</label>
            <input className="form-control" type="text" required
              placeholder="Kısa ve açıklayıcı bir başlık girin"
              value={form.title} onChange={set('title')} maxLength={200}/>
          </div>

          <div className="form-group">
            <label className="form-label">Açıklama</label>
            <textarea className="form-control" rows={5}
              placeholder="Talep detaylarını açıklayın. Ne olduğunu, nerede yaşandığını belirtin..."
              value={form.description} onChange={set('description')}/>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Öncelik *</label>
              <select className="form-control" value={form.priority} onChange={set('priority')}>
                <option value="LOW">Düşük</option>
                <option value="MEDIUM">Orta</option>
                <option value="HIGH">Yüksek</option>
                <option value="URGENT">Acil</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Atanacak Personel *</label>
              <select className="form-control" value={form.assignedUserId} onChange={set('assignedUserId')} required>
                <option value="">Personel seçin...</option>
                {workers.map(w => (
                  <option key={w.id} value={w.id}>{w.fullName}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Dosya yükleme (UI only - gerçek upload için ek endpoint gerekli) */}
          <div className="form-group">
            <label className="form-label">Dosya Eki (opsiyonel)</label>
            <div className="upload-area">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
                strokeWidth="1.5" style={{margin:'0 auto 8px',display:'block'}}>
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
              </svg>
              Dosya sürükleyin veya tıklayın
              <br/><span style={{fontSize:11}}>PDF, Word, Excel, resim — maks. 20MB</span>
              <input type="file" style={{display:'none'}} multiple/>
            </div>
          </div>

          <div style={{display:'flex',gap:10,justifyContent:'flex-end',marginTop:8}}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>İptal</button>
            <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>
              {mutation.isPending ? 'Gönderiliyor...' : '✓ Talebi Oluştur'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
