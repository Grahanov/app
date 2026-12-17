import api from './api'

// ── Summary & Stats ──────────────────────────────────────────────────────────
export const getRacePackSummary = async (eventId = 1) => {
  const response = await api.get(`/racepack/summary/${eventId}`)
  return response.data
}

// ── Collection Slots ──────────────────────────────────────────────────────────
export const getCollectionSlots = async (eventId = 1) => {
  const response = await api.get(`/racepack/slots?eventId=${eventId}`)
  return response.data
}

export const getSlotById = async (id) => {
  const response = await api.get(`/racepack/slots/${id}`)
  return response.data
}

export const createCollectionSlot = async (data) => {
  const response = await api.post('/racepack/slots', data)
  return response.data
}

export const updateCollectionSlot = async (id, data) => {
  const response = await api.put(`/racepack/slots/${id}`, data)
  return response.data
}

export const deleteCollectionSlot = async (id) => {
  const response = await api.delete(`/racepack/slots/${id}`)
  return response.data
}

// ── Bookings ──────────────────────────────────────────────────────────────────
export const bookCollectionSlot = async (data) => {
  const response = await api.post('/racepack/book', data)
  return response.data
}

export const cancelSlotBooking = async (id) => {
  const response = await api.put(`/racepack/cancel/${id}`)
  return response.data
}

export const getBookingByRegistration = async (registrationId) => {
  const response = await api.get(`/racepack/registration/${registrationId}`)
  return response.data
}

// ── Check-in / Collection ─────────────────────────────────────────────────────
export const checkInRacePack = async (data) => {
  const response = await api.post('/racepack/checkin', data)
  return response.data
}

// ── Inventory & Items ─────────────────────────────────────────────────────────
export const getRacePackInventory = async (eventId = 1) => {
  const response = await api.get(`/racepack/inventory?eventId=${eventId}`)
  return response.data
}

export const createRacePackItem = async (data) => {
  const response = await api.post('/racepack/items', data)
  return response.data
}

export const updateRacePackInventory = async (itemId, data) => {
  const response = await api.put(`/racepack/inventory/${itemId}`, data)
  return response.data
}

export const deleteRacePackItem = async (id) => {
  const response = await api.delete(`/racepack/items/${id}`)
  return response.data
}
