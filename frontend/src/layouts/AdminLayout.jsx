import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Calendar,
  ClipboardList,
  Tag,
  Package,
  Trophy,
  BarChart2,
  Flag,
  LogOut,
  Menu,
  X,
  User
} from 'lucide-react'
import useAuthStore from '../store/authStore.js'
import ErrorBoundary from '../components/common/ErrorBoundary.jsx'

const navItems = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/events', icon: Calendar, label: 'Events' },
  { to: '/admin/registrations', icon: ClipboardList, label: 'Registrations' },
  { to: '/admin/bib', icon: Tag, label: 'BIB Management' },
  { to: '/admin/racepack', icon: Package, label: 'Race Pack' },
  { to: '/admin/results', icon: Trophy, label: 'Race Results' },
  { to: '/admin/reports', icon: BarChart2, label: 'Reports' }
]

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="min-h-screen flex bg-cream text-ink font-sans">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-ink text-cream transform transition-transform duration-200 ease-in-out border-r border-ink/20 flex flex-col
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:inset-auto`}
      >
        {/* Logo */}
        <div className="flex items-center space-x-3 px-6 py-5 border-b border-white/10">
          <div className="w-10 h-10 rounded-full border border-lime/40 bg-forest flex items-center justify-center text-lime text-lg shadow">
            ↟
          </div>
          <div>
            <span className="font-heading font-extrabold text-sm tracking-[0.14em] text-cream uppercase block">
              North Bandung Trail
            </span>
            <p className="text-[10px] font-semibold text-lime uppercase tracking-widest">
              By KauYou! · Admin
            </p>
          </div>
          <button
            className="ml-auto lg:hidden text-cream/70 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav items */}
        <nav className="px-3 py-5 flex-1 space-y-1 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold uppercase tracking-wider transition-all
                ${isActive
                  ? 'bg-forest text-lime shadow-md border-l-4 border-lime'
                  : 'text-cream/70 hover:bg-forest/40 hover:text-cream'
                }`
              }
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-3 py-4 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="flex items-center space-x-3 w-full px-3.5 py-2.5 rounded-xl text-xs font-heading font-bold uppercase tracking-wider text-cream/70 hover:bg-red-950/40 hover:text-red-300 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-ink/70 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header */}
        <header className="bg-paper border-b border-ink/10 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between sticky top-0 z-30 shadow-xs">
          <button
            className="lg:hidden text-ink/70 hover:text-ink mr-3"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex-1 lg:flex-none">
            <h1 className="font-heading text-base font-bold text-ink">
              Trail Operations & Event Command
            </h1>
          </div>
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 text-xs text-ink bg-cream px-3 py-1.5 rounded-full border border-ink/10 font-heading">
              <div className="bg-forest rounded-full p-1 text-lime">
                <User className="h-3.5 w-3.5" />
              </div>
              <span className="hidden sm:block font-bold">
                {user?.fullName || user?.email || 'Admin'}
              </span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}
