import { Navigate } from 'react-router-dom'
import useAuthStore from '../../store/authStore.js'

export default function ProtectedRoute({ children, role }) {
  const token = useAuthStore((state) => state.token)
  const user = useAuthStore((state) => state.user)
  const isAuthenticated = !!token && !!user

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (role && user?.role !== role) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
