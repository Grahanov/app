import React, { Suspense, lazy } from 'react'
import { Routes, Route } from 'react-router-dom'
import ProtectedRoute from './components/common/ProtectedRoute.jsx'
import PublicLayout from './layouts/PublicLayout.jsx'

const HomePage = lazy(() => import('./pages/public/HomePage.jsx'))
const EventsPage = lazy(() => import('./pages/public/EventsPage.jsx'))
const EventDetailPage = lazy(() => import('./pages/public/EventDetailPage.jsx'))
const ResultsPage = lazy(() => import('./pages/public/ResultsPage.jsx'))
const LoginPage = lazy(() => import('./pages/auth/LoginPage.jsx'))
const SignupPage = lazy(() => import('./pages/auth/SignupPage.jsx'))
const RegisterPage = lazy(() => import('./pages/participant/RegisterPage.jsx'))
const DashboardPage = lazy(() => import('./pages/participant/DashboardPage.jsx'))
const AdminLayout = lazy(() => import('./layouts/AdminLayout.jsx'))
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'))

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Routes>
        {/* Public routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:slug" element={<EventDetailPage />} />
          <Route path="/events/:slug/results" element={<ResultsPage />} />
        </Route>

        {/* Auth routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<SignupPage />} />

        {/* Protected participant routes */}
        <Route
          path="/events/:slug/register"
          element={
            <ProtectedRoute>
              <PublicLayout>
                <RegisterPage />
              </PublicLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Protected admin routes */}
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute role="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
