import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, Filter, Loader2 } from 'lucide-react'
import { getEvents } from '../../services/eventService.js'
import EventCard from '../../components/events/EventCard.jsx'

const FILTER_TABS = [
  { key: 'all', label: 'All Events' },
  { key: 'open', label: 'Open' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'closed', label: 'Closed' }
]

// Fallback mock data when API is not available
const mockEvents = [
  {
    id: 1,
    name: 'Borobudur Marathon 2024',
    slug: 'borobudur-marathon-2024',
    date: '2024-11-17',
    location: 'Magelang, Jawa Tengah',
    categoryCount: 4,
    status: 'open'
  },
  {
    id: 2,
    name: 'Bali International Marathon',
    slug: 'bali-international-marathon-2024',
    date: '2024-08-25',
    location: 'Gianyar, Bali',
    categoryCount: 3,
    status: 'upcoming'
  },
  {
    id: 3,
    name: 'Jakarta Night Run 2024',
    slug: 'jakarta-night-run-2024',
    date: '2024-12-07',
    location: 'Jakarta Pusat, DKI Jakarta',
    categoryCount: 2,
    status: 'open'
  },
  {
    id: 4,
    name: 'Dieng Caldera Race 2024',
    slug: 'dieng-caldera-race-2024',
    date: '2024-09-15',
    location: 'Dieng, Jawa Tengah',
    categoryCount: 3,
    status: 'closed'
  },
  {
    id: 5,
    name: 'Rinjani 100 Ultra Trail',
    slug: 'rinjani-100-ultra-trail-2024',
    date: '2024-10-05',
    location: 'Lombok, NTB',
    categoryCount: 2,
    status: 'upcoming'
  },
  {
    id: 6,
    name: 'Bandung Color Run 5K',
    slug: 'bandung-color-run-2024',
    date: '2024-07-20',
    location: 'Bandung, Jawa Barat',
    categoryCount: 1,
    status: 'completed'
  }
]

export default function EventsPage() {
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')

  const { data, isLoading, isError } = useQuery({
    queryKey: ['events', { status: activeFilter !== 'all' ? activeFilter : undefined }],
    queryFn: () => getEvents({ status: activeFilter !== 'all' ? activeFilter : undefined }),
    retry: false
  })

  const events = data?.data || data || mockEvents

  const filtered = events.filter((event) => {
    const matchesSearch =
      !search ||
      event.name?.toLowerCase().includes(search.toLowerCase()) ||
      event.location?.toLowerCase().includes(search.toLowerCase())
    const matchesFilter =
      activeFilter === 'all' || event.status === activeFilter
    return matchesSearch && matchesFilter
  })

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Race Events</h1>
        <p className="text-gray-500">Find and register for your next running race</p>
      </div>

      {/* Search and filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-8">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search events by name or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
            />
          </div>
          <div className="flex items-center text-sm text-gray-500">
            <Filter className="h-4 w-4 mr-1" />
            <span>{filtered.length} events</span>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mt-4 flex-wrap">
          {FILTER_TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveFilter(key)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                activeFilter === key
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Events grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
          <span className="ml-3 text-gray-500">Loading events...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🏁</div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No events found</h3>
          <p className="text-gray-400">Try adjusting your search or filter</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((event) => (
            <EventCard key={event.id || event.slug} event={event} />
          ))}
        </div>
      )}
    </div>
  )
}
