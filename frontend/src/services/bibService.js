import api from './api.js'

// Get BIB stats for an event
export async function getBIBStats(eventId) {
  const response = await api.get(`/bib/stats/${eventId}`)
  return response.data
}

// Get paginated list of BIB numbers
export async function getBIBNumbers(eventId, params = {}) {
  const response = await api.get(`/bib/numbers/${eventId}`, { params })
  return response.data
}

// Generate stock of BIB numbers for an event
export async function generateBIBs(eventId, data) {
  const response = await api.post(`/bib/generate/${eventId}`, data)
  return response.data
}

// Assign BIB to a registration
export async function assignBIB(data) {
  const response = await api.post('/bib/assign', data)
  return response.data
}

// Get BIB assignment by registration ID
export async function getBIBByRegistration(registrationId) {
  const response = await api.get(`/bib/${registrationId}`)
  return response.data
}

// Update print status
export async function updatePrintStatus(assignmentId, data) {
  const response = await api.put(`/bib/${assignmentId}/status`, data)
  return response.data
}

// Get print jobs for an event
export async function getPrintJobs(eventId) {
  const response = await api.get('/bib/jobs', { params: { eventId } })
  return response.data
}

// Create a new print job
export async function createPrintJob(data) {
  const response = await api.post('/bib/jobs', data)
  return response.data
}

// Complete print job
export async function completePrintJob(jobId) {
  const response = await api.put(`/bib/jobs/${jobId}/complete`)
  return response.data
}

// Get BIB templates
export async function getBIBTemplates() {
  const response = await api.get('/bib/templates')
  return response.data
}
