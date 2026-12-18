import { Link } from 'react-router-dom'
import { Instagram, ArrowUpRight } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-gradient-to-b from-[#0e2118] via-[#142b1f] to-[#0a1811] text-white pt-16 pb-10 border-t border-lime/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-10 border-b border-white/15 gap-8">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-3 group">
            <span className="w-11 h-11 rounded-full border border-lime/40 bg-forest/40 flex items-center justify-center text-2xl font-bold text-lime group-hover:border-lime group-hover:bg-forest transition-colors shadow">
              ↟
            </span>
            <div className="font-heading font-extrabold tracking-tight text-xl">
              NORTH BANDUNG TRAIL
              <div className="flex items-center gap-1.5 mt-1">
                <span className="font-sans text-[10px] tracking-[0.2em] font-medium text-lime/80">
                  BY
                </span>
                <a
                  href="https://www.instagram.com/haikauyou/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-sans text-[11px] tracking-[0.18em] font-bold text-lime hover:text-white transition-colors bg-lime/10 hover:bg-lime/25 px-2 py-0.5 rounded border border-lime/30"
                  title="Follow KauYou on Instagram"
                >
                  <Instagram className="w-3 h-3" />
                  <span>KauYou!</span>
                </a>
              </div>
            </div>
          </Link>

          {/* Slogan note */}
          <div className="font-sans text-sm tracking-wider uppercase text-white/60 font-medium">
            Run · Explore · Connect · Repeat
          </div>
        </div>

        {/* Links & Information */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-10 border-b border-white/10 text-sm">
          <div>
            <h4 className="font-heading font-bold text-white mb-3 text-xs uppercase tracking-wider text-lime">
              Navigation
            </h4>
            <ul className="space-y-2 text-white/70">
              <li>
                <Link to="/" className="hover:text-lime transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-lime transition-colors">
                  Events & Races
                </Link>
              </li>
              <li>
                <Link to="/results" className="hover:text-lime transition-colors">
                  Leaderboard & Results
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-bold text-white mb-3 text-xs uppercase tracking-wider text-lime">
              Community
            </h4>
            <ul className="space-y-2 text-white/70">
              <li>
                <a href="#about" className="hover:text-lime transition-colors">
                  Our Story
                </a>
              </li>
              <li>
                <a href="#experience" className="hover:text-lime transition-colors">
                  The Experience
                </a>
              </li>
              <li>
                <a href="#gallery" className="hover:text-lime transition-colors">
                  Trail Moments
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-bold text-white mb-3 text-xs uppercase tracking-wider text-lime">
              Portal
            </h4>
            <ul className="space-y-2 text-white/70">
              <li>
                <Link to="/login" className="hover:text-lime transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-lime transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-lime transition-colors">
                  Participant Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-bold text-white mb-3 text-xs uppercase tracking-wider text-lime">
              Connect
            </h4>
            <p className="text-white/60 text-xs mb-3">
              Mari terhubung dan jelajahi jalur bersama komunitas KauYou!
            </p>
            <a
              href="https://www.instagram.com/haikauyou/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-bold bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 rounded-full transition-colors border border-lime/30"
            >
              <Instagram className="w-3.5 h-3.5 text-lime" />
              <span>@haikauyou</span>
              <ArrowUpRight className="w-3 h-3 text-lime" />
            </a>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="flex flex-col sm:flex-row justify-between items-center pt-8 text-xs text-white/50 gap-4">
          <span>© 2026 North Bandung Trail · KauYou!</span>
          <span>Made for the love of trails and togetherness.</span>
        </div>
      </div>
    </footer>
  )
}
