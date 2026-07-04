import { useState } from 'react'
import { reportAPI, downloadBlob } from '../../api/apiClient'
import { useQuery } from '@tanstack/react-query'
import { ticketAPI } from '../../api/apiClient'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import toast from 'react-hot-toast'

export default function Reports() {
  const [exporting, setExporting] = useState(null)

  const { data: stats } = useQuery({
    queryKey: ['dashboard'],
    queryFn:  () => ticketAPI.getDashboard().then(r => r.data)
  })

  const handleExport = async (type) => {
    setExporting(type)
    try {
      const fn = type === 'excel' ? reportAPI.excel : reportAPI.pdf
      const res = await fn()
      downloadBlob(res.data, type === 'excel' ? 'talepler.xlsx' : 'talepler.pdf')
      toast.success(`${type === 'excel' ? 'Excel' : 'PDF'} indirildi`)
    } catch {
      toast.error('İndirme başarısız')
    } finally {
      setExporting(null)
    }
  }

  const workerChartData = (stats?.workerStats || []).map(w => ({
    name:  w.fullName.split(' ')[0],
    Aktif: w.activeCount,
    Biten: w.doneCount,
  }))

  return (
    <div>
      <h2 style={{fontSize:16,fontWeight:600,marginBottom:16}}>Raporlar ve İstatistikler</h2>

      {/* İndirme kartı */}
      <div className="card" style={{marginBottom:16}}>
        <div className="card-title" style={{marginBottom:14}}>Dışa Aktar</div>
        <div style={{display:'flex',gap:12,flexWrap:'wrap'}}>
          <button className="btn btn-primary" onClick={() => handleExport('excel')}
            disabled={exporting === 'excel'}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
            </svg>
            {exporting === 'excel' ? 'İndiriliyor...' : 'Excel İndir (.xlsx)'}
          </button>
          <button className="btn btn-secondary" onClick={() => handleExport('pdf')}
            disabled={exporting === 'pdf'}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
            </svg>
            {exporting === 'pdf' ? 'İndiriliyor...' : 'PDF İndir'}
          </button>
        </div>
      </div>

      {/* Personel performansı */}
      {workerChartData.length > 0 && (
        <div className="card">
          <div className="card-title" style={{marginBottom:16}}>Personel Performansı</div>
          <div style={{height:260}}>
            <ResponsiveContainer>
              <BarChart data={workerChartData} margin={{top:0,right:0,bottom:0,left:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
                <XAxis dataKey="name" tick={{fontSize:12}}/>
                <YAxis tick={{fontSize:12}}/>
                <Tooltip/>
                <Bar dataKey="Aktif" fill="#EF9F27" radius={[3,3,0,0]}/>
                <Bar dataKey="Biten" fill="#3B9B39" radius={[3,3,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{display:'flex',gap:16,marginTop:10,fontSize:12,color:'var(--text-secondary)'}}>
            <span style={{display:'flex',alignItems:'center',gap:4}}>
              <span style={{width:10,height:10,borderRadius:2,background:'#EF9F27',display:'inline-block'}}/>
              Aktif İş
            </span>
            <span style={{display:'flex',alignItems:'center',gap:4}}>
              <span style={{width:10,height:10,borderRadius:2,background:'#3B9B39',display:'inline-block'}}/>
              Tamamlanan
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
