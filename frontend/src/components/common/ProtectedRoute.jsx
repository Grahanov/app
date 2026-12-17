import { Navigate } from 'react-router-dom'
import useAuthStore from '../../store/authStore.js'

export default function ProtectedRoute({ children, role, roles }) {
  const token = useAuthStore((state) => state.token)
  const user = useAuthStore((state) => state.user)
  const isAuthenticated = !!token && !!user

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Handle single role or array of roles
  const allowedRoles = roles || (role ? (Array.isArray(role) ? role : [role]) : null)

  if (allowedRoles) {
    const userRole = (user?.role || '').toUpperCase()
    const isAllowed = allowedRoles.some((r) => {
      const targetRole = r.toUpperCase()
      if (targetRole === 'ADMIN' || targetRole === 'SUPER_ADMIN') {
        return userRole === 'SUPER_ADMIN' || userRole === 'EVENT_ORGANIZER' || userRole === 'ADMIN'
      }
      return userRole === targetRole
    })

    if (!isAllowed) {
      return <Navigate to="/dashboard" replace />
    }
  }

  return children
}
