import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { userAPI, departmentAPI } from '../../api/apiClient'
import { Spinner, EmptyState, Modal } from '../../components/common'
import toast from 'react-hot-toast'

const ROLES = ['REQUESTER','WORKER','ADMIN']
const ROLE_LABELS = { REQUESTER:'Talep Eden', WORKER:'Personel', ADMIN:'Yönetici' }

const emptyForm = { username:'', password:'', fullName:'', email:'', role:'WORKER', departmentId:'' }

export default function AdminUsers() {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editUser, setEditUser]   = useState(null)
  const [form, setForm]           = useState(emptyForm)

  const { data: users,  isLoading } = useQuery({ queryKey:['users'], queryFn: () => userAPI.getAll().then(r=>r.data) })
  const { data: depts }             = useQuery({ queryKey:['depts'], queryFn: () => departmentAPI.getAll().then(r=>r.data) })

  const set = k => e => setForm(f => ({...f, [k]: e.target.value}))

  const save = useMutation({
    mutationFn: () => editUser
      ? userAPI.update(editUser.id, { ...form, departmentId: Number(form.departmentId) })
      : userAPI.create({ ...form, departmentId: Number(form.departmentId) }),
    onSuccess: () => {
      toast.success(editUser ? 'Kullanıcı güncellendi' : 'Kullanıcı oluşturuldu')
      qc.invalidateQueries(['users'])
      setShowModal(false)
    },
    onError: err => toast.error(err.response?.data?.message || 'Hata oluştu')
  })

  const del = useMutation({
    mutationFn: (id) => userAPI.delete(id),
    onSuccess: () => { toast.success('Kullanıcı silindi'); qc.invalidateQueries(['users']) },
    onError: err => toast.error(err.response?.data?.message || 'Hata oluştu')
  })

  const openCreate = () => { setEditUser(null); setForm(emptyForm); setShowModal(true) }
  const openEdit   = u  => { setEditUser(u); setForm({...u, password:'', departmentId: u.departmentId||''}); setShowModal(true) }

  if (isLoading) return <Spinner/>

  return (
    <div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
        <h2 style={{fontSize:16,fontWeight:600}}>Kullanıcı Yönetimi</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ Kullanıcı Ekle</button>
      </div>

      <div className="card" style={{padding:0,overflow:'hidden'}}>
        {(users||[]).length === 0 ? <EmptyState message="Kullanıcı bulunamadı"/> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ad Soyad</th><th>Kullanıcı Adı</th><th>E-posta</th>
                  <th>Rol</th><th>Departman</th><th>Durum</th><th style={{width:120}}>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {(users||[]).map(u => (
                  <tr key={u.id}>
                    <td style={{fontWeight:500}}>{u.fullName}</td>
                    <td style={{fontFamily:'monospace',fontSize:12}}>{u.username}</td>
                    <td style={{fontSize:12}}>{u.email}</td>
                    <td><span className="badge badge-assigned">{ROLE_LABELS[u.role]||u.role}</span></td>
                    <td style={{fontSize:12}}>{u.departmentName||'—'}</td>
                    <td>
                      <span className={`badge ${u.active?'badge-done':'badge-cancelled'}`}>
                        {u.active ? 'Aktif' : 'Pasif'}
                      </span>
                    </td>
                    <td>
                      <div style={{display:'flex',gap:6}}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(u)}>Düzenle</button>
                        <button className="btn btn-danger btn-sm"
                          onClick={() => { if(window.confirm('Silinsin mi?')) del.mutate(u.id) }}>
                          Sil
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title={editUser ? 'Kullanıcı Düzenle' : 'Yeni Kullanıcı'}
          onClose={() => setShowModal(false)}
          footer={<>
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>İptal</button>
            <button className="btn btn-primary" onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </>}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Ad Soyad *</label>
              <input className="form-control" value={form.fullName} onChange={set('fullName')} required/>
            </div>
            <div className="form-group">
              <label className="form-label">Kullanıcı Adı *</label>
              <input className="form-control" value={form.username} onChange={set('username')}
                disabled={!!editUser} required/>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">E-posta *</label>
            <input className="form-control" type="email" value={form.email} onChange={set('email')} required/>
          </div>
          <div className="form-group">
            <label className="form-label">{editUser ? 'Şifre (boş bırakılırsa değişmez)' : 'Şifre *'}</label>
            <input className="form-control" type="password" value={form.password} onChange={set('password')}
              required={!editUser}/>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Rol *</label>
              <select className="form-control" value={form.role} onChange={set('role')}>
                {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Departman *</label>
              <select className="form-control" value={form.departmentId} onChange={set('departmentId')} required>
                <option value="">Seçin...</option>
                {(depts||[]).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>
          {editUser && (
            <div className="form-group">
              <label className="form-label">Durum</label>
              <select className="form-control" value={form.active ? 'true' : 'false'}
                onChange={e => setForm(f => ({...f, active: e.target.value === 'true'}))}>
                <option value="true">Aktif</option>
                <option value="false">Pasif</option>
              </select>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
