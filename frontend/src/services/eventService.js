import api from './api.js'

export const eventService = {
  /**
   * Fetch all events with optional filters (search, status, page, limit)
   */
  async getEvents(params = {}) {
    const response = await api.get('/events', { params })
    return response.data
  },

  /**
   * Fetch event details by slug (public)
   */
  async getEventBySlug(slug) {
    const response = await api.get(`/events/${slug}`)
    return response.data
  },

  /**
   * Fetch event details by ID (admin)
   */
  async getEventById(id) {
    const response = await api.get(`/admin/events/${id}`)
    return response.data
  },

  /**
   * Create a new event with optional categories
   */
  async createEvent(data) {
    const response = await api.post('/admin/events', data)
    return response.data
  },

  /**
   * Update an event by ID (including categories)
   */
  async updateEvent(id, data) {
    const response = await api.put(`/admin/events/${id}`, data)
    return response.data
  },

  /**
   * Delete an event by ID
   */
  async deleteEvent(id) {
    const response = await api.delete(`/admin/events/${id}`)
    return response.data
  },

  /**
   * Upload image (base64 data URL) and save to server
   */
  async uploadImage(imageDataUrl, folder = 'events') {
    const response = await api.post('/admin/upload', { image: imageDataUrl, folder })
    return response.data
  },

  /**
   * Delete or archive a category from an event
   */
  async deleteCategory(eventId, categoryId) {
    const response = await api.delete(`/admin/events/${eventId}/categories/${categoryId}`)
    return response.data
  }
}

export default eventService
