import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  ClipboardList,
  Tag,
  Package,
  Trophy,
  Flag,
  LogOut,
  Menu,
  X,
  User,
  Instagram
} from 'lucide-react'
import useAuthStore from '../store/authStore.js'

const navItems = [
  { to: '/dashboard', icon: ClipboardList, label: 'My Registrations', end: true },
  { to: '/dashboard/bib', icon: Tag, label: 'My BIB' },
  { to: '/dashboard/racepack', icon: Package, label: 'Race Pack' },
  { to: '/dashboard/results', icon: Trophy, label: 'My Results' }
]

export default function DashboardLayout({ children }) {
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
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-ink text-cream border-r border-ink/20 transform transition-transform duration-200 ease-in-out flex flex-col
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:inset-auto`}
      >
        <div className="flex items-center space-x-3 px-6 py-5 border-b border-white/10">
          <div className="w-10 h-10 rounded-full border border-lime/40 bg-forest flex items-center justify-center text-lime text-lg shadow">
            ↟
          </div>
          <div>
            <span className="font-heading font-extrabold text-sm tracking-[0.14em] text-cream uppercase block">
              North Bandung Trail
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <a
                href="https://www.instagram.com/haikauyou/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10px] font-bold text-lime hover:text-white uppercase tracking-wider bg-lime/10 px-1.5 py-0.5 rounded border border-lime/30 transition-colors"
              >
                <Instagram className="w-2.5 h-2.5" />
                <span>KauYou!</span>
              </a>
              <span className="text-[10px] text-cream/60">· Runner</span>
            </div>
          </div>
          <button
            className="ml-auto lg:hidden text-cream/70 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="px-3 py-5 space-y-1 flex-1 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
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

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-ink/70 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-gradient-to-r from-[#0e2218] via-[#183a2a] to-[#0e2218] border-b border-lime/20 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between sticky top-0 z-30 shadow-md text-white">
          <button
            className="lg:hidden text-white/80 hover:text-white mr-3"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex-1 lg:flex-none">
            <h1 className="font-heading text-base font-bold text-white flex items-center gap-2">
              <span className="text-lime">↟</span>
              <span>Runner Portal & Trail Passport</span>
            </h1>
          </div>
          <div className="flex items-center space-x-2 text-xs text-white bg-forest-dark/80 px-3 py-1.5 rounded-full border border-lime/30 font-heading">
            <div className="bg-forest rounded-full p-1 text-lime">
              <User className="h-3.5 w-3.5" />
            </div>
            <span className="font-bold">{user?.fullName || user?.email || 'Participant'}</span>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  )
}
