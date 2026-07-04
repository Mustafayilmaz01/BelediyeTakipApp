import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ticketAPI } from '../api/apiClient'
import { StatusBadge, PriorityBadge, Spinner, EmptyState } from '../components/common'

const STATUSES = [
  { key: '', label: 'Tümü' },
  { key: 'WAITING',     label: 'Bekliyor' },
  { key: 'ASSIGNED',    label: 'Atandı' },
  { key: 'IN_PROGRESS', label: 'Devam Ediyor' },
  { key: 'TESTING',     label: 'Test' },
  { key: 'DONE',        label: 'Tamamlandı' },
  { key: 'CANCELLED',   label: 'İptal' },
]

const PRIORITIES = [
  { key: '', label: 'Tüm Öncelikler' },
  { key: 'URGENT', label: 'Acil' },
  { key: 'HIGH',   label: 'Yüksek' },
  { key: 'MEDIUM', label: 'Orta' },
  { key: 'LOW',    label: 'Düşük' },
]

export default function TicketList({ mode = 'all' }) {
  const [status,   setStatus]   = useState('')
  const [priority, setPriority] = useState('')
  const [search,   setSearch]   = useState('')
  const navigate = useNavigate()

  const queryFn = mode === 'my'       ? () => ticketAPI.getMy().then(r => r.data)
                : mode === 'assigned' ? () => ticketAPI.getAssigned().then(r => r.data)
                : () => ticketAPI.getAll({ status: status || undefined, priority: priority || undefined }).then(r => r.data)

  const { data, isLoading } = useQuery({
    queryKey: ['tickets', mode, status, priority],
    queryFn
  })

  const tickets = (data || []).filter(t =>
    !search || t.title.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      {/* Toolbar */}
      <div style={{display:'flex',gap:10,marginBottom:14,flexWrap:'wrap',alignItems:'center'}}>
        <input className="form-control" style={{width:220,marginBottom:0}}
          placeholder="Talep ara..." value={search}
          onChange={e => setSearch(e.target.value)}/>
        <select className="form-control" style={{width:160}}
          value={status} onChange={e => setStatus(e.target.value)}>
          {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
        <select className="form-control" style={{width:160}}
          value={priority} onChange={e => setPriority(e.target.value)}>
          {PRIORITIES.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
        </select>
        <button className="btn btn-primary" style={{marginLeft:'auto'}} onClick={() => navigate('/tickets/new')}>
          + Yeni Talep
        </button>
      </div>

      {/* Durum filtreleri */}
      {mode === 'all' && (
        <div className="filter-bar">
          {STATUSES.map(s => (
            <button key={s.key} className={`filter-chip${status===s.key?' active':''}`}
              onClick={() => setStatus(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
      )}

      {/* Tablo */}
      <div className="card" style={{padding:0,overflow:'hidden'}}>
        {isLoading ? <Spinner/> : tickets.length === 0 ? <EmptyState message="Talep bulunamadı"/> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{width:60}}>ID</th>
                  <th>Başlık</th>
                  <th style={{width:140}}>Durum</th>
                  <th style={{width:100}}>Öncelik</th>
                  <th style={{width:140}}>Atanan</th>
                  <th style={{width:130}}>Talep Eden</th>
                  <th style={{width:100}}>Tarih</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map(t => (
                  <tr key={t.id} onClick={() => navigate(`/tickets/${t.id}`)}>
                    <td style={{fontFamily:'monospace',fontSize:12,color:'var(--text-tertiary)'}}>#{t.id}</td>
                    <td>
                      <div style={{fontWeight:500}}>{t.title}</div>
                      {t.description && (
                        <div style={{fontSize:11,color:'var(--text-tertiary)',marginTop:2,
                          overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:280}}>
                          {t.description}
                        </div>
                      )}
                    </td>
                    <td><StatusBadge status={t.status}/></td>
                    <td><PriorityBadge priority={t.priority}/></td>
                    <td style={{fontSize:12}}>
                      {t.assignedUser
                        ? <div style={{display:'flex',alignItems:'center',gap:6}}>
                            <div className="avatar avatar-sm">
                              {t.assignedUser.fullName.split(' ').map(x=>x[0]).join('').slice(0,2)}
                            </div>
                            {t.assignedUser.fullName}
                          </div>
                        : '—'}
                    </td>
                    <td style={{fontSize:12,color:'var(--text-secondary)'}}>
                      {t.requester?.fullName || '—'}
                    </td>
                    <td style={{fontSize:12,color:'var(--text-secondary)'}}>
                      {t.createdAt ? new Date(t.createdAt).toLocaleDateString('tr') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div style={{marginTop:8,fontSize:12,color:'var(--text-tertiary)'}}>
        {tickets.length} talep listeleniyor
      </div>
    </div>
  )
}
