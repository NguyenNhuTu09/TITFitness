import { api } from './client'

const data = (request) => request.then((response) => response.data)

export const authApi = {
  login: (credentials) => data(api.post('/auth/login', credentials)),
  register: (body) => data(api.post('/auth/register', body)),
  logout: (refreshToken) => api.post('/auth/logout', { refreshToken }),
}

export const userApi = {
  me: () => data(api.get('/users/me')),
  findById: (id) => data(api.get(`/users/${id}`)),
}

export const foodApi = {
  findAll: () => data(api.get('/foods')),
  search: (name) => data(api.get('/foods/search', { params: { name } })),
  findById: (id) => data(api.get(`/foods/${id}`)),
  create: (body) => data(api.post('/foods', body)),
  update: (id, body) => data(api.put(`/foods/${id}`, body)),
  remove: (id) => api.delete(`/foods/${id}`),
  like: (id) => data(api.put(`/foods/${id}/like`)),
  unlike: (id) => data(api.delete(`/foods/${id}/like`)),
}

export const exerciseApi = {
  findAll: () => data(api.get('/exercises')),
  findById: (id) => data(api.get(`/exercises/${id}`)),
}

export const planApi = {
  findMine: () => data(api.get('/plans')),
  findById: (id) => data(api.get(`/plans/${id}`)),
  create: (body) => data(api.post('/plans', body)),
  remove: (id) => api.delete(`/plans/${id}`),
  findDays: (id) => data(api.get(`/plans/${id}/days`)),
  updateDay: (planId, dayId, body) => data(api.put(`/plans/${planId}/days/${dayId}`, body)),
}

export const mediaApi = {
  /** Uploads an image (JPEG, PNG or WebP, max 5 MB) and returns its URL. */
  uploadImage: async (file) => {
    const form = new FormData()
    form.append('image', file)
    const stored = await data(api.post('/media/images', form))
    return stored.url
  },
}
