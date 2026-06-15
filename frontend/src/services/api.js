import api from '../api/axios'

export const getFiles = (page = 1, limit = 10) => api.get('/files', { params: { page, limit } })
