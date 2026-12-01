import api from './api.js'

export async function getEvents(params) {
  const response = await api.get('/registration/events', { params })
  return response.data
}

export async function getEventBySlug(slug) {
  const response = await api.get('/registration/events/' + slug)
  return response.data
}

export async function checkDuplicate(email, categoryId) {
  const response = await api.get('/registration/check-duplicate', { params: { email, categoryId } })
  return response.data
}

export async function verifyPromo(code, categoryId) {
  const response = await api.post('/registration/verify-promo', { code, categoryId })
  return response.data
}

export async function createRegistration(data) {
  const response = await api.post('/registration/register', data)
  return response.data
}

export async function getMyRegistrations() {
  const response = await api.get('/registration/my-registrations')
  return response.data
}

export async function getMyRegistrationById(id) {
  const response = await api.get('/registration/my-registrations/' + id)
  return response.data
}

export async function cancelRegistration(id) {
  const response = await api.put('/registration/my-registrations/' + id + '/cancel')
  return response.data
}

export async function initiatePayment(registrationId) {
  const response = await api.post('/registration/payment/initiate/' + registrationId)
  return response.data
}

export async function getPaymentStatus(registrationId) {
  const response = await api.get('/registration/payment/status/' + registrationId)
  return response.data
}

export async function adminGetRegistrations(params) {
  const response = await api.get('/registration/admin/registrations', { params })
  return response.data
}

export async function adminUpdateStatus(id, status) {
  const response = await api.put('/registration/admin/registrations/' + id + '/status', { status })
  return response.data
}

export async function adminExportCSV(params) {
  const response = await api.get('/registration/admin/export', { params, responseType: 'blob' })
  return response.data
}
