import { create } from 'zustand'

const getInitialToken = () => localStorage.getItem('rems_token') || null
const getInitialUser = () => {
  try {
    const user = localStorage.getItem('rems_user')
    return user ? JSON.parse(user) : null
  } catch {
    return null
  }
}

const useAuthStore = create((set) => ({
  user: getInitialUser(),
  token: getInitialToken(),
  get isAuthenticated() {
    return !!this.token && !!this.user
  },

  login: (user, token) => {
    localStorage.setItem('rems_token', token)
    localStorage.setItem('rems_user', JSON.stringify(user))
    set({ user, token })
  },

  logout: () => {
    localStorage.removeItem('rems_token')
    localStorage.removeItem('rems_user')
    set({ user: null, token: null })
  },

  setUser: (user) => {
    localStorage.setItem('rems_user', JSON.stringify(user))
    set({ user })
  }
}))

export default useAuthStore
