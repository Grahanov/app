import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Calendar,
  MapPin,
  Users,
  Clock,
  Info,
  Tag,
  Map,
  Loader2,
  ArrowLeft
} from 'lucide-react'
import { getEventBySlug, getCategories } from '../../services/eventService.js'
import CategoryCard from '../../components/events/CategoryCard.jsx'

const TABS = [
  { key: 'info', label: 'Event Info', icon: Info },
  { key: 'categories', label: 'Categories', icon: Tag },
  { key: 'route', label: 'Route', icon: Map }
]

const mockEvent = {
  id: 1,
  name: 'Borobudur Marathon 2024',
  slug: 'borobudur-marathon-2024',
  date: '2024-11-17',
  time: '05:00 WIB',
  location: 'Borobudur Temple, Magelang, Jawa Tengah',
  description:
    'The Borobudur Marathon is one of Indonesia\'s most iconic running races, set against the backdrop of the magnificent Borobudur Temple UNESCO World Heritage Site. Run through scenic rice paddies, village roads, and finish at the foot of this ancient wonder.',
  status: 'open',
  organizer: 'PT. Borobudur Marathon Indonesia',
  website: 'https://borobudurmarathon.com',
  registrationDeadline: '2024-10-31',
  maxParticipants: 10000
}

const mockCategories = [
  { id: 1, name: 'Marathon 42K', price: 450000, quota: 2000, registered: 1245, description: 'Full marathon — 42.195 km' },
  { id: 2, name: 'Half Marathon 21K', price: 350000, quota: 3000, registered: 2100, description: 'Half marathon — 21.0975 km' },
  { id: 3, name: '10K Run', price: 250000, quota: 3000, registered: 1800, description: '10 kilometer run' },
  { id: 4, name: '5K Fun Run', price: 150000, quota: 2000, registered: 950, description: '5 kilometer fun run, open to all ages' }
]

export default function EventDetailPage() {
  const { slug } = useParams()
  const [activeTab, setActiveTab] = useState('info')

  const { data: eventData, isLoading: eventLoading } = useQuery({
    queryKey: ['event', slug],
    queryFn: () => getEventBySlug(slug),
    retry: false
  })

  const event = eventData?.data || eventData || mockEvent

  const { data: categoriesData } = useQuery({
    queryKey: ['categories', event?.id],
    queryFn: () => getCategories(event?.id),
    enabled: !!event?.id,
    retry: false
  })

  const categories = categoriesData?.data || categoriesData || mockCategories

  if (eventLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        <span className="ml-3 text-gray-500">Loading event...</span>
      </div>
    )
  }

  const formattedDate = event?.date
    ? new Date(event.date).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
    : ''

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Hero */}
      <div className="bg-gradient-to-br from-primary-800 to-primary-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <Link
            to="/events"
            className="inline-flex items-center text-blue-200 hover:text-white mb-6 text-sm transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Events
          </Link>
          <div className="max-w-3xl">
            <div className="mb-3">
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                  event?.status === 'open'
                    ? 'bg-green-400 text-green-900'
                    : event?.status === 'upcoming'
                    ? 'bg-yellow-400 text-yellow-900'
                    : 'bg-gray-400 text-gray-900'
                }`}
              >
                {event?.status === 'open'
                  ? 'Registration Open'
                  : event?.status === 'upcoming'
                  ? 'Coming Soon'
                  : 'Registration Closed'}
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold mb-6">{event?.name}</h1>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-blue-100">
              <div className="flex items-center space-x-2">
                <Calendar className="h-5 w-5 text-blue-300" />
                <span className="text-sm">{formattedDate}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="h-5 w-5 text-blue-300" />
                <span className="text-sm">{event?.time || '05:00 WIB'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <MapPin className="h-5 w-5 text-blue-300" />
                <span className="text-sm">{event?.location}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex items-center space-x-2 px-4 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === key
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {activeTab === 'info' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">About This Event</h2>
                <p className="text-gray-600 leading-relaxed">{event?.description}</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Event Details</h2>
                <dl className="space-y-4">
                  <div className="flex">
                    <dt className="w-40 text-gray-500 text-sm font-medium flex-shrink-0">Organizer</dt>
                    <dd className="text-gray-900 text-sm">{event?.organizer}</dd>
                  </div>
                  <div className="flex">
                    <dt className="w-40 text-gray-500 text-sm font-medium flex-shrink-0">Date</dt>
                    <dd className="text-gray-900 text-sm">{formattedDate}</dd>
                  </div>
                  <div className="flex">
                    <dt className="w-40 text-gray-500 text-sm font-medium flex-shrink-0">Location</dt>
                    <dd className="text-gray-900 text-sm">{event?.location}</dd>
                  </div>
                  <div className="flex">
                    <dt className="w-40 text-gray-500 text-sm font-medium flex-shrink-0">Reg. Deadline</dt>
                    <dd className="text-gray-900 text-sm">
                      {event?.registrationDeadline
                        ? new Date(event.registrationDeadline).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                          })
                        : '-'}
                    </dd>
                  </div>
                  <div className="flex">
                    <dt className="w-40 text-gray-500 text-sm font-medium flex-shrink-0">Max Participants</dt>
                    <dd className="text-gray-900 text-sm">
                      {event?.maxParticipants?.toLocaleString('id-ID') || '-'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-32">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
                {event?.status === 'open' ? (
                  <button
                    onClick={() => setActiveTab('categories')}
                    className="w-full bg-primary-600 text-white py-3 px-4 rounded-lg hover:bg-primary-700 font-semibold transition-colors mb-3"
                  >
                    Register Now
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full bg-gray-200 text-gray-500 py-3 px-4 rounded-lg cursor-not-allowed font-semibold mb-3"
                  >
                    Registration Closed
                  </button>
                )}
                <div className="flex items-center text-sm text-gray-500">
                  <Users className="h-4 w-4 mr-2" />
                  <span>{categories.length} categories available</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'categories' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Race Categories</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-6">
              {categories.map((cat) => (
                <CategoryCard key={cat.id} category={cat} />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'route' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
            <Map className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-700 mb-2">Route Map</h3>
            <p className="text-gray-400 text-sm">
              Detailed route map and elevation profile will be published closer to race day.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
