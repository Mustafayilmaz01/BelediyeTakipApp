import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { ticketAPI } from '../api/apiClient'
import { Spinner } from '../components/common'
import { useNavigate } from 'react-router-dom'

const COLORS = ['#EF9F27', '#2D6BE4', '#3B9B39', '#E24B4A']

export default function Dashboard() {
  const navigate = useNavigate()
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn:  () => ticketAPI.getDashboard().then(r => r.data)
  })

  if (isLoading) return <Spinner/>

  const stats = data || {}
  const pieData = [
    { name: 'Bekliyor',    value: stats.waitingTickets    || 0 },
    { name: 'Devam Eden',  value: stats.inProgressTickets || 0 },
    { name: 'Tamamlandı',  value: stats.doneTickets       || 0 },
    { name: 'İptal',       value: stats.cancelledTickets  || 0 },
  ]

  return (
    <div>
      {/* Stat kartları */}
      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-label">Toplam Talep</div>
          <div className="stat-value">{stats.totalTickets || 0}</div>
          <div className="stat-sub">Tüm zamanlar</div>
          <div className="stat-bar" style={{background:'var(--accent)'}}/>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Devam Eden</div>
          <div className="stat-value">{stats.inProgressTickets || 0}</div>
          <div className="stat-sub">Aktif işler</div>
          <div className="stat-bar" style={{background:'#EF9F27'}}/>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Tamamlanan</div>
          <div className="stat-value">{stats.doneTickets || 0}</div>
          <div className="stat-sub">
            {stats.totalTickets
              ? `%${Math.round((stats.doneTickets/stats.totalTickets)*100)} tamamlanma`
              : '—'}
          </div>
          <div className="stat-bar" style={{background:'#3B9B39'}}/>
        </div>
        <div className="card stat-card">
          <div className="stat-label" style={{display:'flex',alignItems:'center',gap:4}}>
            <span style={{width:7,height:7,borderRadius:'50%',background:'#E24B4A',display:'inline-block'}}/>
            Acil Talepler
          </div>
          <div className="stat-value" style={{color:'#E24B4A'}}>{stats.urgentTickets || 0}</div>
          <div className="stat-sub">Bekleyen acil</div>
          <div className="stat-bar" style={{background:'#E24B4A'}}/>
        </div>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'1fr 320px',gap:16,marginBottom:20}}>
        {/* Pie chart */}
        <div className="card">
          <div className="card-header"><span className="card-title">Talep Durumu Dağılımı</span></div>
          <div style={{height:220}}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={80}
                     dataKey="value" nameKey="name" label={({name,value})=>`${name}: ${value}`}>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                </Pie>
                <Tooltip/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Personel iş yükü */}
        <div className="card">
          <div className="card-header"><span className="card-title">Personel İş Yükü</span></div>
          {(stats.workerStats || []).map(w => (
            <div key={w.userId} style={{display:'flex',alignItems:'center',gap:10,padding:'8px 0',borderBottom:'1px solid var(--border)'}}>
              <div className="avatar avatar-sm">{w.fullName.split(' ').map(x=>x[0]).join('').slice(0,2)}</div>
              <div style={{flex:1}}>
                <div style={{fontSize:13,fontWeight:500}}>{w.fullName}</div>
                <div style={{fontSize:11,color:'var(--text-secondary)'}}>{w.activeCount} aktif · {w.doneCount} tamamlandı</div>
              </div>
              <div style={{width:50,height:4,background:'var(--bg)',borderRadius:2,overflow:'hidden'}}>
                <div style={{
                  height:'100%',background:'var(--accent)',borderRadius:2,
                  width: stats.totalTickets ? `${Math.min(100,Math.round(w.activeCount/stats.totalTickets*100*4))}%` : '0%'
                }}/>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Son talepler */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Son Talepler</span>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/tickets')}>Tümünü Gör →</button>
        </div>
        <RecentTickets/>
      </div>
    </div>
  )
}

function RecentTickets() {
  const { data, isLoading } = useQuery({
    queryKey: ['tickets-recent'],
    queryFn:  () => ticketAPI.getAll({ limit: 5 }).then(r => r.data)
  })
  const navigate = useNavigate()

  if (isLoading) return <Spinner/>

  const tickets = (data || []).slice(0, 5)
  if (!tickets.length) return <p style={{padding:16,color:'var(--text-tertiary)'}}>Henüz talep yok.</p>

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ID</th><th>Başlık</th><th>Durum</th><th>Öncelik</th><th>Atanan</th><th>Tarih</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map(t => (
            <tr key={t.id} onClick={() => navigate(`/tickets/${t.id}`)}>
              <td style={{fontFamily:'monospace',fontSize:12,color:'var(--text-tertiary)'}}>#{t.id}</td>
              <td style={{fontWeight:500}}>{t.title}</td>
              <td><StatusBadge status={t.status}/></td>
              <td><PriorityBadge priority={t.priority}/></td>
              <td style={{fontSize:12}}>{t.assignedUser?.fullName || '—'}</td>
              <td style={{fontSize:12,color:'var(--text-secondary)'}}>
                {t.createdAt ? new Date(t.createdAt).toLocaleDateString('tr') : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// İnline imports to avoid circular dep
import { StatusBadge, PriorityBadge } from '../components/common'
