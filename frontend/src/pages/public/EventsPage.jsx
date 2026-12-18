import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, Filter, Loader2 } from 'lucide-react'
import { getEvents } from '../../services/registrationService.js'
import EventCard from '../../components/events/EventCard.jsx'

const FILTER_TABS = [
  { key: 'all', label: 'Semua Event' },
  { key: 'REGISTRATION_OPEN', label: 'Pendaftaran Buka' },
  { key: 'DRAFT', label: 'Akan Datang' },
  { key: 'COMPLETED', label: 'Selesai' }
]

// Map API EventStatus enum to display status string
function mapEventStatus(status) {
  switch (status) {
    case 'REGISTRATION_OPEN':
      return 'open'
    case 'DRAFT':
    case 'PUBLISHED':
      return 'upcoming'
    case 'REGISTRATION_CLOSED':
    case 'COMPLETED':
      return 'closed'
    case 'CANCELLED':
      return 'cancelled'
    default:
      return 'upcoming'
  }
}

function normalizeEvent(event) {
  return {
    ...event,
    date: event.eventDate || event.date,
    categoryCount: Array.isArray(event.categories) ? event.categories.length : (event.categoryCount || 0),
    status: mapEventStatus(event.status),
    image: event.bannerUrl || event.imageUrl || event.image || '/image/gunung_bandung.jpg'
  }
}

export default function EventsPage() {
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')

  const { data, isLoading } = useQuery({
    queryKey: ['events', { status: activeFilter !== 'all' ? activeFilter : undefined }],
    queryFn: () => getEvents({ status: activeFilter !== 'all' ? activeFilter : undefined }),
    retry: 1
  })

  const rawEvents = Array.isArray(data?.data?.events)
    ? data.data.events
    : Array.isArray(data?.data)
      ? data.data
      : Array.isArray(data)
        ? data
        : []
  const events = rawEvents.map(normalizeEvent)

  const filtered = events.filter((event) => {
    const matchesSearch =
      !search ||
      event.name?.toLowerCase().includes(search.toLowerCase()) ||
      event.location?.toLowerCase().includes(search.toLowerCase())

    const statusFilterMap = {
      REGISTRATION_OPEN: 'open',
      DRAFT: 'upcoming',
      COMPLETED: 'closed'
    }
    const mappedFilter = statusFilterMap[activeFilter]
    const matchesFilter = activeFilter === 'all' || event.status === mappedFilter

    return matchesSearch && matchesFilter
  })

  return (
    <div>
      {/* Hero banner */}
      <div
        className="relative bg-[#0d2218] text-white py-16 sm:py-20 border-b border-lime/20 overflow-hidden shadow-md"
        style={{
          backgroundImage: `linear-gradient(to right, rgba(13, 34, 24, 0.94), rgba(13, 34, 24, 0.85), rgba(13, 34, 24, 0.78)), url("/image/gunung_bandung.jpg")`,
          backgroundPosition: 'center 40%',
          backgroundSize: 'cover'
        }}
      >
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-forest/80 border border-lime/30 text-lime text-xs font-mono font-bold tracking-widest uppercase mb-4 shadow-sm">
            <span>↟</span>
            <span>NORTH BANDUNG TRAIL EVENTS</span>
          </div>
          <h1 className="font-heading font-extrabold text-3xl sm:text-5xl text-white tracking-tight mb-4">
            Jelajahi &amp; Daftar Race Impianmu
          </h1>
          <p className="text-lime/90 text-base sm:text-lg max-w-2xl mx-auto font-sans leading-relaxed">
            Pilihan ajang lari trail, mountain race, dan eksplorasi alam terbuka. Pilih kategori dan amankan slot race-mu sekarang.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Search and filters */}
        <div className="bg-paper rounded-2xl shadow-sm border border-ink/10 p-5 mb-8">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-forest" />
              <input
                type="text"
                placeholder="Cari event berdasarkan nama atau lokasi..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-ink/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-forest focus:border-transparent text-sm bg-white text-ink"
              />
            </div>
            <div className="flex items-center text-sm font-heading font-bold text-ink">
              <Filter className="h-4 w-4 mr-1 text-forest" />
              <span>{filtered.length} event</span>
            </div>
          </div>

          <div className="flex gap-2 mt-4 flex-wrap">
            {FILTER_TABS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setActiveFilter(key)}
                className={`px-4 py-1.5 rounded-full text-xs font-heading font-bold uppercase tracking-wider transition-all ${
                  activeFilter === key
                    ? 'bg-forest text-lime shadow-md border border-lime/30'
                    : 'bg-cream text-ink/75 hover:bg-forest/10 hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-forest" />
            <span className="ml-3 text-muted font-medium">Memuat event...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-paper rounded-2xl border border-ink/10 p-8">
            <div className="text-5xl mb-3 text-forest">↟</div>
            <h3 className="text-xl font-heading font-bold text-ink mb-2">Tidak ada event ditemukan</h3>
            <p className="text-muted text-sm">Coba ubah kata kunci pencarian atau pilih filter kategori lain.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((event) => (
              <EventCard key={event.id || event.slug} event={event} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
