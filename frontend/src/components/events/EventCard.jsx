import { Link } from 'react-router-dom'
import { Calendar, MapPin, Tag, ArrowRight } from 'lucide-react'

function StatusBadge({ status }) {
  const styles = {
    open: 'bg-[#d5e6a4] text-[#17251f] font-bold',
    closed: 'bg-red-100 text-red-800',
    upcoming: 'bg-yellow-100 text-yellow-800',
    completed: 'bg-gray-100 text-gray-700'
  }
  const labels = {
    open: 'Registration Open',
    closed: 'Registration Closed',
    upcoming: 'Coming Soon',
    completed: 'Completed'
  }
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs uppercase tracking-wider font-semibold shadow-sm ${
        styles[status] || styles.upcoming
      }`}
    >
      {labels[status] || status}
    </span>
  )
}

export default function EventCard({ event }) {
  const {
    name = 'Race Event',
    slug = '#',
    date = '2026-08-17',
    location = 'Bandung Utara',
    categoryCount = 3,
    status = 'open',
    image = null
  } = event || {}

  const formattedDate = new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

  const fallbackImage =
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80'

  return (
    <div className="bg-paper rounded-2xl border border-ink/10 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group">
      {/* Event Image */}
      <div className="relative h-52 bg-forest overflow-hidden">
        <img
          src={image || fallbackImage}
          alt={name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
        <div className="absolute top-4 right-4">
          <StatusBadge status={status} />
        </div>
        <div className="absolute bottom-3 left-4 right-4 text-white">
          <span className="text-[10px] font-mono tracking-widest text-lime uppercase">
            TRAIL RACE
          </span>
        </div>
      </div>

      {/* Event info */}
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-heading font-extrabold text-xl text-ink mb-4 line-clamp-2 group-hover:text-forest transition-colors">
            {name}
          </h3>

          <div className="space-y-2.5 mb-6 text-sm text-muted">
            <div className="flex items-center">
              <Calendar className="h-4 w-4 mr-2.5 flex-shrink-0 text-forest" />
              <span>{formattedDate}</span>
            </div>
            <div className="flex items-center">
              <MapPin className="h-4 w-4 mr-2.5 flex-shrink-0 text-forest" />
              <span className="truncate">{location}</span>
            </div>
            <div className="flex items-center">
              <Tag className="h-4 w-4 mr-2.5 flex-shrink-0 text-forest" />
              <span>
                {categoryCount} {categoryCount === 1 ? 'Category' : 'Categories'}
              </span>
            </div>
          </div>
        </div>

        <Link
          to={`/events/${slug}`}
          className="inline-flex items-center justify-center w-full bg-forest hover:bg-forest-dark text-white font-heading font-bold py-3 px-5 rounded-xl transition-all shadow text-sm group/btn"
        >
          <span>Detail & Registrasi</span>
          <ArrowRight className="h-4 w-4 ml-2 group-hover/btn:translate-x-1 transition-transform" />
        </Link>
      </div>
    </div>
  )
}
