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
  Image,
  Trophy,
  Loader2,
  ArrowLeft,
  Mail,
  Phone
} from 'lucide-react'
import { getEventBySlug } from '../../services/registrationService.js'
import { formatDate, formatDateShort, getCurrentPrice, getPricingTier } from '../../utils/date.js'
import { formatIDR } from '../../utils/currency.js'

const TABS = [
  { key: 'info', label: 'Info Event', icon: Info },
  { key: 'categories', label: 'Kategori & Harga', icon: Tag },
  { key: 'route', label: 'Rute', icon: Map },
  { key: 'gallery', label: 'Galeri', icon: Image },
  { key: 'results', label: 'Hasil', icon: Trophy }
]

const mockEvent = {
  id: 1,
  name: 'Mountain Trail Challenge 2025',
  slug: 'mountain-trail-challenge-2025',
  eventDate: '2025-08-17',
  location: 'Gunung Prau, Wonosobo, Jawa Tengah',
  description:
    'Mountain Trail Challenge 2025 adalah ajang lari trail bergengsi melintasi keindahan alam Pegunungan Dieng. Rasakan tantangan trek menanjak, panorama sunrise terbaik, dan nuansa budaya Wonosobo yang autentik.',
  status: 'REGISTRATION_OPEN',
  organizer: 'PT. REMS Indonesia',
  registrationOpenDate: '2025-01-01',
  registrationCloseDate: '2025-08-01',
  contactEmail: 'info@mountaintrail.id',
  contactPhone: '0812-3456-7890',
  categories: [
    {
      id: 1,
      name: '10K',
      distance: 10,
      earlyBirdPrice: 150000,
      regularPrice: 200000,
      latePrice: 250000,
      earlyBirdUntil: '2025-05-31',
      lateFrom: '2025-07-15',
      maxParticipants: 500,
      currentCount: 125,
      description: 'Kategori pemula — 10 kilometer'
    },
    {
      id: 2,
      name: '25K',
      distance: 25,
      earlyBirdPrice: 300000,
      regularPrice: 400000,
      latePrice: 500000,
      earlyBirdUntil: '2025-05-31',
      lateFrom: '2025-07-15',
      maxParticipants: 300,
      currentCount: 87,
      description: 'Kategori menengah — 25 kilometer'
    },
    {
      id: 3,
      name: '45K',
      distance: 45,
      earlyBirdPrice: 500000,
      regularPrice: 650000,
      latePrice: 750000,
      earlyBirdUntil: '2025-05-31',
      lateFrom: '2025-07-15',
      maxParticipants: 200,
      currentCount: 64,
      description: 'Kategori lanjutan — 45 kilometer'
    },
    {
      id: 4,
      name: '85K',
      distance: 85,
      earlyBirdPrice: 850000,
      regularPrice: 1000000,
      latePrice: 1200000,
      earlyBirdUntil: '2025-05-31',
      lateFrom: '2025-07-15',
      maxParticipants: 100,
      currentCount: 23,
      description: 'Kategori ultra — 85 kilometer'
    }
  ]
}

function PricingTierBadge({ tier }) {
  if (tier === 'EARLY_BIRD')
    return <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800">Early Bird</span>
  if (tier === 'LATE')
    return <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800">Late Registration</span>
  return <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">Regular</span>
}

function CategoryCard({ category, slug }) {
  const tier = getPricingTier(category)
  const currentPrice = getCurrentPrice(category)
  const fillPercent = Math.min(((category.currentCount || 0) / (category.maxParticipants || 1)) * 100, 100)
  const remaining = (category.maxParticipants || 0) - (category.currentCount || 0)
  const isFull = remaining <= 0

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 hover:border-primary-300 hover:shadow-md transition-all">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-xl font-bold text-gray-900">{category.name}</h3>
          {category.description && <p className="text-gray-500 text-sm mt-0.5">{category.description}</p>}
          {category.distance && (
            <p className="text-xs text-gray-400 mt-0.5">{category.distance} km</p>
          )}
        </div>
        <PricingTierBadge tier={tier} />
      </div>

      {/* Pricing */}
      <div className="mb-4 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-2xl font-extrabold text-primary-600">{formatIDR(currentPrice)}</span>
        </div>
        {tier !== 'EARLY_BIRD' && category.earlyBirdPrice && (
          <p className="text-xs text-gray-400">Early Bird: {formatIDR(category.earlyBirdPrice)}</p>
        )}
        {tier !== 'REGULAR' && category.regularPrice && (
          <p className="text-xs text-gray-400">Regular: {formatIDR(category.regularPrice)}</p>
        )}
        {tier !== 'LATE' && category.latePrice && (
          <p className="text-xs text-gray-400">Late: {formatIDR(category.latePrice)}</p>
        )}
      </div>

      {/* Quota progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
          <div className="flex items-center">
            <Users className="h-4 w-4 mr-1" />
            <span>{(category.currentCount || 0).toLocaleString('id-ID')} terdaftar</span>
          </div>
          <span className={isFull ? 'text-red-600 font-medium' : 'text-green-600 font-medium'}>
            {isFull ? 'Penuh' : `${remaining.toLocaleString('id-ID')} slot tersisa`}
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${isFull ? 'bg-red-500' : fillPercent > 80 ? 'bg-yellow-500' : 'bg-green-500'}`}
            style={{ width: `${fillPercent}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-1">Total kuota: {(category.maxParticipants || 0).toLocaleString('id-ID')}</p>
      </div>

      {isFull ? (
        <button
          disabled
          className="w-full bg-gray-200 text-gray-500 py-2.5 px-4 rounded-lg cursor-not-allowed font-medium text-sm"
        >
          Kuota Penuh
        </button>
      ) : (
        <Link
          to={`/events/${slug}/register?categoryId=${category.id}`}
          className="flex items-center justify-center w-full bg-secondary-500 text-white py-2.5 px-4 rounded-lg hover:bg-secondary-600 transition-colors font-medium text-sm"
        >
          Daftar Sekarang
        </Link>
      )}
    </div>
  )
}

export default function EventDetailPage() {
  const { slug } = useParams()
  const [activeTab, setActiveTab] = useState('info')

  const { data: eventData, isLoading } = useQuery({
    queryKey: ['event', slug],
    queryFn: () => getEventBySlug(slug),
    retry: false
  })

  const event = eventData?.data || eventData || mockEvent
  const categories = event?.categories || mockEvent.categories

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        <span className="ml-3 text-gray-500">Memuat event...</span>
      </div>
    )
  }

  const statusLabel = {
    REGISTRATION_OPEN: 'Pendaftaran Buka',
    DRAFT: 'Akan Datang',
    PUBLISHED: 'Akan Datang',
    REGISTRATION_CLOSED: 'Pendaftaran Tutup',
    COMPLETED: 'Selesai',
    CANCELLED: 'Dibatalkan'
  }[event?.status] || 'Akan Datang'

  const statusColor = {
    REGISTRATION_OPEN: 'bg-green-400 text-green-900',
    DRAFT: 'bg-yellow-400 text-yellow-900',
    PUBLISHED: 'bg-yellow-400 text-yellow-900',
    REGISTRATION_CLOSED: 'bg-gray-400 text-gray-900',
    COMPLETED: 'bg-gray-400 text-gray-900',
    CANCELLED: 'bg-red-400 text-red-900'
  }[event?.status] || 'bg-yellow-400 text-yellow-900'

  const eventDateStr = event?.eventDate || event?.date
  const isOpen = event?.status === 'REGISTRATION_OPEN'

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
            Kembali ke Events
          </Link>
          <div className="max-w-3xl">
            <div className="mb-3">
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${statusColor}`}>
                {statusLabel}
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold mb-6">{event?.name}</h1>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-blue-100">
              {eventDateStr && (
                <div className="flex items-center space-x-2">
                  <Calendar className="h-5 w-5 text-blue-300" />
                  <span className="text-sm">{formatDate(eventDateStr)}</span>
                </div>
              )}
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
          <div className="flex space-x-1 overflow-x-auto">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex items-center space-x-2 px-4 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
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
                <h2 className="text-xl font-bold text-gray-900 mb-4">Tentang Event Ini</h2>
                <p className="text-gray-600 leading-relaxed">{event?.description || event?.shortDesc}</p>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Detail Event</h2>
                <dl className="space-y-4">
                  <div className="flex">
                    <dt className="w-44 text-gray-500 text-sm font-medium flex-shrink-0">Penyelenggara</dt>
                    <dd className="text-gray-900 text-sm">{event?.organizer || '-'}</dd>
                  </div>
                  <div className="flex">
                    <dt className="w-44 text-gray-500 text-sm font-medium flex-shrink-0">Tanggal Event</dt>
                    <dd className="text-gray-900 text-sm">{eventDateStr ? formatDate(eventDateStr) : '-'}</dd>
                  </div>
                  <div className="flex">
                    <dt className="w-44 text-gray-500 text-sm font-medium flex-shrink-0">Lokasi</dt>
                    <dd className="text-gray-900 text-sm">{event?.location}</dd>
                  </div>
                  <div className="flex">
                    <dt className="w-44 text-gray-500 text-sm font-medium flex-shrink-0">Pendaftaran Dibuka</dt>
                    <dd className="text-gray-900 text-sm">
                      {event?.registrationOpenDate ? formatDateShort(event.registrationOpenDate) : '-'}
                    </dd>
                  </div>
                  <div className="flex">
                    <dt className="w-44 text-gray-500 text-sm font-medium flex-shrink-0">Batas Pendaftaran</dt>
                    <dd className="text-gray-900 text-sm">
                      {event?.registrationCloseDate ? formatDateShort(event.registrationCloseDate) : '-'}
                    </dd>
                  </div>
                  {event?.contactEmail && (
                    <div className="flex">
                      <dt className="w-44 text-gray-500 text-sm font-medium flex-shrink-0">
                        <span className="flex items-center"><Mail className="h-3.5 w-3.5 mr-1" />Email</span>
                      </dt>
                      <dd className="text-gray-900 text-sm">{event.contactEmail}</dd>
                    </div>
                  )}
                  {event?.contactPhone && (
                    <div className="flex">
                      <dt className="w-44 text-gray-500 text-sm font-medium flex-shrink-0">
                        <span className="flex items-center"><Phone className="h-3.5 w-3.5 mr-1" />Telepon</span>
                      </dt>
                      <dd className="text-gray-900 text-sm">{event.contactPhone}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            <div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-32">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Aksi Cepat</h3>
                {isOpen ? (
                  <button
                    onClick={() => setActiveTab('categories')}
                    className="w-full bg-primary-600 text-white py-3 px-4 rounded-lg hover:bg-primary-700 font-semibold transition-colors mb-3"
                  >
                    Daftar Sekarang
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full bg-gray-200 text-gray-500 py-3 px-4 rounded-lg cursor-not-allowed font-semibold mb-3"
                  >
                    Pendaftaran Tutup
                  </button>
                )}
                <div className="flex items-center text-sm text-gray-500">
                  <Users className="h-4 w-4 mr-2" />
                  <span>{categories.length} kategori tersedia</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'categories' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Kategori &amp; Harga</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {categories.map((cat) => (
                <CategoryCard key={cat.id} category={cat} slug={slug} />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'route' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
            <Map className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-700 mb-2">Peta Rute</h3>
            <p className="text-gray-400 text-sm">
              Peta rute dan profil elevasi akan dipublikasikan mendekati hari lomba.
            </p>
          </div>
        )}

        {activeTab === 'gallery' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
            <Image className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-700 mb-2">Galeri Foto</h3>
            <p className="text-gray-400 text-sm">
              Foto-foto event akan ditampilkan di sini setelah event berlangsung.
            </p>
          </div>
        )}

        {activeTab === 'results' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
            <Trophy className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-700 mb-2">Hasil Lomba</h3>
            <p className="text-gray-400 text-sm">
              Hasil lomba akan dipublikasikan pada hari race atau maksimal 24 jam setelah event selesai.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
