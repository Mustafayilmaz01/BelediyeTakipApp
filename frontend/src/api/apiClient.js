import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
})

// Her istekte JWT ekle
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 401 => login'e yönlendir
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// ---- API fonksiyonları ----

// Auth
export const authAPI = {
  login: (data) => api.post('/api/auth/login', data),
}

// Departmanlar
export const departmentAPI = {
  getAll: () => api.get('/api/departments'),
  create: (data) => api.post('/api/departments', data),
  delete: (id) => api.delete(`/api/departments/${id}`),
}

// Kullanıcılar
export const userAPI = {
  getAll: () => api.get('/api/users'),
  getByDept: (deptId) => api.get(`/api/users/department/${deptId}`),
  getWorkers: (deptId) => api.get(`/api/users/workers/department/${deptId}`),
  create: (data) => api.post('/api/users', data),
  update: (id, data) => api.put(`/api/users/${id}`, data),
  delete: (id) => api.delete(`/api/users/${id}`),
}

// Talepler
export const ticketAPI = {
  getAll: (params) => api.get('/api/tickets', { params }),
  getById: (id) => api.get(`/api/tickets/${id}`),
  getMy: () => api.get('/api/tickets/my'),
  getAssigned: () => api.get('/api/tickets/assigned-to-me'),
  create: (data) => api.post('/api/tickets', data),
  updateStatus: (id, data) => api.patch(`/api/tickets/${id}/status`, data),
  addComment: (id, data) => api.post(`/api/tickets/${id}/comments`, data),
  getDashboard: () => api.get('/api/tickets/dashboard/stats'),
}

// Raporlar
export const reportAPI = {
  excel: () => api.get('/api/reports/excel', { responseType: 'blob' }),
  pdf:   () => api.get('/api/reports/pdf',   { responseType: 'blob' }),
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
