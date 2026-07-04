import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ticketAPI } from '../api/apiClient'
import { StatusBadge, PriorityBadge, Spinner, DateDisplay } from '../components/common'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const STATUSES = ['WAITING','ASSIGNED','IN_PROGRESS','TESTING','DONE','CANCELLED']
const STATUS_LABELS = {
  WAITING:'Bekliyor', ASSIGNED:'Atandı', IN_PROGRESS:'Devam Ediyor',
  TESTING:'Test Aşamasında', DONE:'Tamamlandı', CANCELLED:'İptal Edildi'
}

export default function TicketDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const qc = useQueryClient()

  const [newStatus, setNewStatus] = useState('')
  const [statusNote, setStatusNote] = useState('')
  const [closingNote, setClosingNote] = useState('')
  const [comment, setComment] = useState('')

  const { data: ticket, isLoading } = useQuery({
    queryKey: ['ticket', id],
    queryFn:  () => ticketAPI.getById(id).then(r => r.data)
  })

  const updateStatus = useMutation({
    mutationFn: () => ticketAPI.updateStatus(id, {
      status: newStatus, note: statusNote,
      closingNote: newStatus === 'DONE' ? closingNote : undefined
    }),
    onSuccess: () => {
      toast.success('Durum güncellendi')
      qc.invalidateQueries(['ticket', id])
      setNewStatus(''); setStatusNote(''); setClosingNote('')
    },
    onError: err => toast.error(err.response?.data?.message || 'Hata oluştu')
  })

  const addComment = useMutation({
    mutationFn: () => ticketAPI.addComment(id, { comment }),
    onSuccess: () => {
      toast.success('Yorum eklendi')
      qc.invalidateQueries(['ticket', id])
      setComment('')
    },
    onError: err => toast.error(err.response?.data?.message || 'Hata oluştu')
  })

  if (isLoading) return <Spinner/>
  if (!ticket) return <div className="card"><p>Talep bulunamadı.</p></div>

  const canUpdate = user?.role === 'ADMIN' || user?.role === 'WORKER'

  return (
    <div style={{maxWidth:900}}>
      {/* Başlık */}
      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:16}}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Geri</button>
        <h2 style={{fontSize:16,fontWeight:600}}>Talep #{ticket.id}</h2>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'1fr 280px',gap:16}}>
        {/* Sol: Detay + Yorumlar */}
        <div style={{display:'flex',flexDirection:'column',gap:16}}>
          {/* Talep bilgileri */}
          <div className="card">
            <h3 style={{fontSize:16,fontWeight:600,marginBottom:10}}>{ticket.title}</h3>
            <div style={{display:'flex',gap:8,marginBottom:14}}>
              <StatusBadge status={ticket.status}/>
              <PriorityBadge priority={ticket.priority}/>
            </div>
            {ticket.description && (
              <p style={{fontSize:13,color:'var(--text-secondary)',lineHeight:1.7,marginBottom:14}}>
                {ticket.description}
              </p>
            )}
            {ticket.closingNote && (
              <div style={{background:'#D1FAE5',border:'1px solid #6EE7B7',borderRadius:6,padding:'10px 12px',fontSize:13}}>
                <strong>Kapanış Notu:</strong> {ticket.closingNote}
              </div>
            )}
          </div>

          {/* Yorumlar */}
          <div className="card">
            <div className="card-header"><span className="card-title">Yorumlar ve Güncellemeler</span></div>
            {(ticket.comments || []).length === 0
              ? <p style={{fontSize:13,color:'var(--text-tertiary)'}}>Henüz yorum yok.</p>
              : ticket.comments.map(c => (
                  <div key={c.id} style={{borderBottom:'1px solid var(--border)',paddingBottom:12,marginBottom:12}}>
                    <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
                      <div className="avatar avatar-sm">
                        {c.user?.fullName?.split(' ').map(x=>x[0]).join('').slice(0,2)}
                      </div>
                      <span style={{fontSize:13,fontWeight:500}}>{c.user?.fullName}</span>
                      <DateDisplay date={c.createdAt}/>
                    </div>
                    <p style={{fontSize:13,color:'var(--text-secondary)',lineHeight:1.6}}>{c.comment}</p>
                  </div>
                ))
            }

            {/* Yorum formu */}
            <div style={{marginTop:16}}>
              <textarea className="form-control" rows={3}
                placeholder="Yorum veya güncelleme notu yazın..."
                value={comment} onChange={e => setComment(e.target.value)}/>
              <button className="btn btn-primary btn-sm" style={{marginTop:8}}
                onClick={() => addComment.mutate()}
                disabled={!comment.trim() || addComment.isPending}>
                {addComment.isPending ? 'Gönderiliyor...' : 'Yorum Ekle'}
              </button>
            </div>
          </div>

          {/* Geçmiş */}
          <div className="card">
            <div className="card-header"><span className="card-title">İş Geçmişi (Audit Log)</span></div>
            <div className="timeline">
              {(ticket.history || []).map((h, i) => (
                <div key={h.id} className={`timeline-item${i < ticket.history.length-1 ? ' tl-line' : ''}`}>
                  <div className="tl-dot"/>
                  <div>
                    <div className="tl-text">
                      {h.oldStatus ? `${STATUS_LABELS[h.oldStatus]} → ` : ''}
                      <strong>{STATUS_LABELS[h.newStatus]}</strong>
                      {' · '}{h.changedBy?.fullName}
                      {h.note && <span style={{color:'var(--text-secondary)'}}> — {h.note}</span>}
                    </div>
                    <div className="tl-time"><DateDisplay date={h.changedAt}/></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sağ: Meta bilgiler + Durum güncelle */}
        <div style={{display:'flex',flexDirection:'column',gap:16}}>
          {/* Meta */}
          <div className="card">
            <div className="card-title" style={{marginBottom:12}}>Talep Bilgileri</div>
            <MetaRow label="Talep Eden"  value={ticket.requester?.fullName}/>
            <MetaRow label="Atanan"      value={ticket.assignedUser?.fullName || 'Atanmadı'}/>
            <MetaRow label="Departman"   value={ticket.departmentName}/>
            <MetaRow label="Oluşturulma" value={<DateDisplay date={ticket.createdAt}/>}/>
            <MetaRow label="Güncelleme"  value={<DateDisplay date={ticket.updatedAt}/>}/>
            {ticket.closedAt && <MetaRow label="Kapanış" value={<DateDisplay date={ticket.closedAt}/>}/>}
          </div>

          {/* Ekler */}
          {(ticket.attachments || []).length > 0 && (
            <div className="card">
              <div className="card-title" style={{marginBottom:10}}>Ekler</div>
              {ticket.attachments.map(a => (
                <div key={a.id} style={{display:'flex',alignItems:'center',gap:8,padding:'6px 0',borderBottom:'1px solid var(--border)'}}>
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
                  </svg>
                  <span style={{fontSize:12,flex:1}}>{a.fileName}</span>
                  <span style={{fontSize:11,color:'var(--text-tertiary)'}}>
                    {a.fileSize ? `${Math.round(a.fileSize/1024)}KB` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Durum güncelle */}
          {canUpdate && ticket.status !== 'DONE' && ticket.status !== 'CANCELLED' && (
            <div className="card">
              <div className="card-title" style={{marginBottom:12}}>Durum Güncelle</div>
              <div className="form-group">
                <label className="form-label">Yeni Durum</label>
                <select className="form-control" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                  <option value="">Seçin...</option>
                  {STATUSES.filter(s => s !== ticket.status && s !== 'WAITING').map(s => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </div>
              {newStatus && (
                <div className="form-group">
                  <label className="form-label">Not (opsiyonel)</label>
                  <textarea className="form-control" rows={2}
                    placeholder="Durum değişikliği açıklaması..."
                    value={statusNote} onChange={e => setStatusNote(e.target.value)}/>
                </div>
              )}
              {newStatus === 'DONE' && (
                <div className="form-group">
                  <label className="form-label">Kapanış Notu *</label>
                  <textarea className="form-control" rows={3}
                    placeholder="Yapılan işi özetleyin..."
                    value={closingNote} onChange={e => setClosingNote(e.target.value)}/>
                </div>
              )}
              <button className="btn btn-primary w-full"
                onClick={() => updateStatus.mutate()}
                disabled={!newStatus || (newStatus === 'DONE' && !closingNote) || updateStatus.isPending}>
                {updateStatus.isPending ? 'Güncelleniyor...' : 'Durumu Güncelle'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function MetaRow({ label, value }) {
  return (
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',
      padding:'6px 0',borderBottom:'1px solid var(--border)'}}>
      <span style={{fontSize:12,color:'var(--text-secondary)'}}>{label}</span>
      <span style={{fontSize:13,fontWeight:500}}>{value}</span>
    </div>
  )
}
