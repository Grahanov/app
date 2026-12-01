import api from './api.js'

export async function getEvents(params = {}) {
  const response = await api.get('/events', { params })
  return response.data
}

export async function getEventBySlug(slug) {
  const response = await api.get(`/events/${slug}`)
  return response.data
}

export async function getCategories(eventId) {
  const response = await api.get(`/events/${eventId}/categories`)
  return response.data
}
