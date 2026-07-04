import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { departmentAPI } from '../../api/apiClient'
import { Spinner, EmptyState, Modal } from '../../components/common'
import toast from 'react-hot-toast'

export default function Departments() {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name:'', code:'', description:'' })

  const { data: depts, isLoading } = useQuery({
    queryKey: ['depts'],
    queryFn:  () => departmentAPI.getAll().then(r => r.data)
  })

  const set = k => e => setForm(f => ({...f, [k]: e.target.value}))

  const create = useMutation({
    mutationFn: () => departmentAPI.create(form),
    onSuccess:  () => { toast.success('Departman oluşturuldu'); qc.invalidateQueries(['depts']); setShowModal(false) },
    onError: err => toast.error(err.response?.data?.message || 'Hata')
  })

  const del = useMutation({
    mutationFn: (id) => departmentAPI.delete(id),
    onSuccess:  () => { toast.success('Departman silindi'); qc.invalidateQueries(['depts']) },
    onError: err => toast.error(err.response?.data?.message || 'Hata')
  })

  if (isLoading) return <Spinner/>

  return (
    <div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
        <h2 style={{fontSize:16,fontWeight:600}}>Departman / Kurum Yönetimi</h2>
        <button className="btn btn-primary" onClick={() => { setForm({name:'',code:'',description:''}); setShowModal(true) }}>
          + Departman Ekle
        </button>
      </div>

      <div className="card" style={{padding:0,overflow:'hidden'}}>
        {!(depts||[]).length ? <EmptyState message="Departman bulunamadı"/> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Ad</th><th>Kod</th><th>Açıklama</th><th>Durum</th><th style={{width:100}}>İşlem</th></tr>
              </thead>
              <tbody>
                {(depts||[]).map(d => (
                  <tr key={d.id}>
                    <td style={{fontWeight:500}}>{d.name}</td>
                    <td style={{fontFamily:'monospace',fontSize:12}}>{d.code}</td>
                    <td style={{fontSize:12,color:'var(--text-secondary)'}}>{d.description||'—'}</td>
                    <td><span className={`badge ${d.active?'badge-done':'badge-cancelled'}`}>{d.active?'Aktif':'Pasif'}</span></td>
                    <td>
                      <button className="btn btn-danger btn-sm"
                        onClick={() => { if(window.confirm('Silinsin mi?')) del.mutate(d.id) }}>
                        Sil
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title="Yeni Departman" onClose={() => setShowModal(false)}
          footer={<>
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>İptal</button>
            <button className="btn btn-primary" onClick={() => create.mutate()} disabled={create.isPending}>Kaydet</button>
          </>}>
          <div className="form-group">
            <label className="form-label">Departman Adı *</label>
            <input className="form-control" value={form.name} onChange={set('name')} required/>
          </div>
          <div className="form-group">
            <label className="form-label">Kod * (örn: BI, ASKI)</label>
            <input className="form-control" value={form.code} onChange={set('code')} required
              style={{textTransform:'uppercase'}} placeholder="2-6 harf"/>
          </div>
          <div className="form-group">
            <label className="form-label">Açıklama</label>
            <textarea className="form-control" rows={2} value={form.description} onChange={set('description')}/>
          </div>
        </Modal>
      )}
    </div>
  )
}
