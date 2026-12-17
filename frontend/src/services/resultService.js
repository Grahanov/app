import api from './api.js'

export const resultService = {
  /**
   * Fetch current user's race results
   * @param {object} params - { bib }
   */
  async getMyResults(params = {}) {
    const res = await api.get('/result/my', { params })
    return res.data
  },

  /**
   * Fetch leaderboard with filtering and search
   * @param {number|string} eventId
   * @param {object} params - { category, status, search, page, limit }
   */
  async getLeaderboard(eventId, params = {}) {
    const res = await api.get(`/result/${eventId}`, { params })
    return res.data
  },

  /**
   * Fetch individual result by BIB number
   * @param {number|string} eventId
   * @param {string} bibNo
   */
  async getResultByBIB(eventId, bibNo) {
    const res = await api.get(`/result/${eventId}/${bibNo}`)
    return res.data
  },

  /**
   * Fetch or generate e-certificate by result ID
   * @param {number|string} resultId
   */
  async getCertificate(resultId) {
    const res = await api.get(`/result/certificate/${resultId}`)
    return res.data
  },

  /**
   * Fetch event photo gallery (optionally filtered by BIB tag)
   * @param {number|string} eventId
   * @param {object} params - { bib, page, limit }
   */
  async getGallery(eventId, params = {}) {
    const res = await api.get(`/result/photos/${eventId}`, { params })
    return res.data
  },

  /**
   * Fetch event race statistics
   * @param {number|string} eventId
   */
  async getStats(eventId) {
    const res = await api.get(`/result/stats/${eventId}`)
    return res.data
  },

  /**
   * Bulk import race results (Timing / Admin)
   * @param {Array} results
   */
  async importResults(results) {
    const res = await api.post('/result/import', { results })
    return res.data
  },

  /**
   * Record single race result manually
   * @param {object} data
   */
  async recordResult(data) {
    const res = await api.post('/result/record', data)
    return res.data
  },

  /**
   * Update an existing race result by ID
   * @param {number|string} id
   * @param {object} data
   */
  async updateResult(id, data) {
    const res = await api.put(`/result/${id}`, data)
    return res.data
  },

  /**
   * Delete a race result by ID
   * @param {number|string} id
   */
  async deleteResult(id) {
    const res = await api.delete(`/result/${id}`)
    return res.data
  },

  /**
   * Recalculate ranks and statistics for an event
   * @param {number|string} eventId
   */
  async recalculateRanks(eventId) {
    const res = await api.post(`/result/recalculate/${eventId}`)
    return res.data
  },

  /**
   * Upload event photos with bib tags
   * @param {Array} photos
   */
  async uploadPhotos(photos) {
    const res = await api.post('/result/photos', { photos })
    return res.data
  }
}

export default resultService
