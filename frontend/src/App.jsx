import React, { Suspense, lazy } from 'react'
import { Routes, Route } from 'react-router-dom'
import ProtectedRoute from './components/common/ProtectedRoute.jsx'
import PublicLayout from './layouts/PublicLayout.jsx'

const HomePage = lazy(() => import('./pages/public/HomePage.jsx'))
const EventsPage = lazy(() => import('./pages/public/EventsPage.jsx'))
const EventDetailPage = lazy(() => import('./pages/public/EventDetailPage.jsx'))
const ResultsPage = lazy(() => import('./pages/public/ResultsPage.jsx'))
const RegistrationSuccessPage = lazy(() => import('./pages/public/RegistrationSuccessPage.jsx'))
const LoginPage = lazy(() => import('./pages/auth/LoginPage.jsx'))
const SignupPage = lazy(() => import('./pages/auth/SignupPage.jsx'))
const RegisterPage = lazy(() => import('./pages/participant/RegisterPage.jsx'))
const DashboardPage = lazy(() => import('./pages/participant/DashboardPage.jsx'))
const RegistrationDetailPage = lazy(() => import('./pages/participant/RegistrationDetailPage.jsx'))
const AdminLayout = lazy(() => import('./layouts/AdminLayout.jsx'))
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'))
const RegistrationsPage = lazy(() => import('./pages/admin/RegistrationsPage.jsx'))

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
          {/* Register page is public — auth check is handled inside the page */}
          <Route path="/events/:slug/register" element={<RegisterPage />} />
          <Route path="/registration/success/:code" element={<RegistrationSuccessPage />} />
        </Route>

        {/* Auth routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<SignupPage />} />

        {/* Protected participant routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/registrations/:id"
          element={
            <ProtectedRoute>
              <PublicLayout>
                <RegistrationDetailPage />
              </PublicLayout>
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
          <Route path="registrations" element={<RegistrationsPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
