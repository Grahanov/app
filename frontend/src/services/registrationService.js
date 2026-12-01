import api from './api.js'

export async function createRegistration(data) {
  const response = await api.post('/registrations', data)
  return response.data
}

export async function getMyRegistrations() {
  const response = await api.get('/registrations/me')
  return response.data
}

export async function getRegistrationById(id) {
  const response = await api.get(`/registrations/${id}`)
  return response.data
}
