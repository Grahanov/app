import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X, User, LogOut, LayoutDashboard, Calendar, Trophy, ArrowUpRight, Instagram } from 'lucide-react'
import useAuthStore from '../../store/authStore.js'

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const navigate = useNavigate()
  const token = useAuthStore((state) => state.token)
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const isAuthenticated = !!token && !!user
  const isAdmin = ['SUPER_ADMIN', 'EVENT_ORGANIZER', 'ADMIN'].includes(user?.role?.toUpperCase())

  const handleLogout = () => {
    logout()
    setUserMenuOpen(false)
    navigate('/')
  }

  return (
    <nav className="bg-gradient-to-r from-[#0b1f16] via-[#153424] to-[#0b1f16] text-white sticky top-0 z-50 border-b border-lime/20 shadow-xl backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-3 group">
              <span className="w-10 h-10 rounded-full border border-lime/40 bg-forest/40 flex items-center justify-center text-xl font-bold text-lime group-hover:border-lime group-hover:bg-forest transition-colors shadow">
                ↟
              </span>
              <div className="font-heading font-extrabold tracking-tight leading-tight text-base sm:text-lg">
                NORTH BANDUNG TRAIL
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="font-sans text-[9px] tracking-[0.2em] font-medium text-lime/80">
                    BY
                  </span>
                  <a
                    href="https://www.instagram.com/haikauyou/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 font-sans text-[9px] tracking-[0.15em] font-bold text-lime hover:text-white transition-colors bg-lime/10 hover:bg-lime/25 px-1.5 py-0.5 rounded border border-lime/30"
                    title="Follow KauYou on Instagram"
                  >
                    <Instagram className="w-2.5 h-2.5" />
                    <span>KauYou!</span>
                  </a>
                </div>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-8 text-sm text-white/85">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `transition-colors hover:text-lime ${isActive ? 'text-lime font-bold' : ''
                }`
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/events"
              className={({ isActive }) =>
                `transition-colors hover:text-lime ${isActive ? 'text-lime font-bold' : ''
                }`
              }
            >
              Events
            </NavLink>
            <NavLink
              to="/results"
              className={({ isActive }) =>
                `transition-colors hover:text-lime ${isActive ? 'text-lime font-bold' : ''
                }`
              }
            >
              Results
            </NavLink>
          </div>

          {/* Desktop User / Auth CTA */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center space-x-2.5 bg-forest-dark hover:bg-forest border border-white/20 rounded-full px-4 py-2 text-sm transition-all"
                >
                  <div className="w-6 h-6 rounded-full bg-lime text-ink flex items-center justify-center text-xs font-bold">
                    {(user?.fullName || user?.email || 'U')[0].toUpperCase()}
                  </div>
                  <span className="font-medium text-white/90">
                    {user?.fullName || user?.email}
                  </span>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-paper text-ink rounded-xl shadow-2xl border border-ink/10 py-1.5 z-50">
                    <div className="px-4 py-2 border-b border-ink/10">
                      <p className="text-xs text-muted">Signed in as</p>
                      <p className="text-sm font-bold text-ink truncate">
                        {user?.fullName || user?.email}
                      </p>
                      <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded bg-forest/10 text-forest uppercase">
                        {user?.role || 'PARTICIPANT'}
                      </span>
                    </div>

                    <Link
                      to="/dashboard"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center space-x-2.5 px-4 py-2.5 text-sm text-ink hover:bg-cream transition-colors"
                    >
                      <LayoutDashboard className="h-4 w-4 text-forest" />
                      <span>My Dashboard</span>
                    </Link>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center space-x-2.5 px-4 py-2.5 text-sm text-ink hover:bg-cream transition-colors"
                      >
                        <span className="text-xs font-bold text-forest">⚙️</span>
                        <span className="font-semibold text-forest">Admin Panel</span>
                      </Link>
                    )}

                    <div className="border-t border-ink/10 my-1"></div>

                    <button
                      onClick={handleLogout}
                      className="flex items-center space-x-2.5 w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className="text-sm font-medium text-white/80 hover:text-white px-3 py-2 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 bg-lime hover:bg-lime-hover text-ink font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded-full transition-all transform hover:-translate-y-0.5 shadow-md"
                >
                  <span>Join Movement</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-white hover:text-lime p-2 focus:outline-none"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isOpen && (
        <div className="md:hidden bg-gradient-to-b from-[#0b1f16] to-[#12281d] border-t border-lime/20 px-4 pt-3 pb-6 space-y-2">
          <NavLink
            to="/"
            end
            onClick={() => setIsOpen(false)}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-lg text-base font-medium transition-colors ${isActive ? 'bg-forest text-lime font-bold' : 'text-white/80 hover:bg-forest/50'
              }`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/events"
            onClick={() => setIsOpen(false)}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-lg text-base font-medium transition-colors ${isActive ? 'bg-forest text-lime font-bold' : 'text-white/80 hover:bg-forest/50'
              }`
            }
          >
            Events
          </NavLink>
          <NavLink
            to="/results"
            onClick={() => setIsOpen(false)}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-lg text-base font-medium transition-colors ${isActive ? 'bg-forest text-lime font-bold' : 'text-white/80 hover:bg-forest/50'
              }`
            }
          >
            Results
          </NavLink>

          <div className="pt-4 border-t border-white/10">
            {isAuthenticated ? (
              <div className="space-y-2">
                <Link
                  to="/dashboard"
                  onClick={() => setIsOpen(false)}
                  className="block px-3 py-2 rounded-lg text-base font-medium text-white/90 hover:bg-forest"
                >
                  My Dashboard
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setIsOpen(false)}
                    className="block px-3 py-2 rounded-lg text-base font-bold text-lime hover:bg-forest"
                  >
                    Admin Panel
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 rounded-lg text-base font-medium text-red-400 hover:bg-red-950/40"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="text-center py-2.5 rounded-lg border border-white/30 text-white font-medium text-sm"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setIsOpen(false)}
                  className="text-center py-2.5 rounded-lg bg-lime text-ink font-bold text-sm"
                >
                  Join Movement ↗
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
