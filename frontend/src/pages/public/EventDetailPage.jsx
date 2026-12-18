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
  Phone,
  Globe,
  Instagram,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Mountain,
  Medal,
  CheckCircle2,
  X
} from 'lucide-react'
import { getEventBySlug } from '../../services/registrationService.js'
import { resultService } from '../../services/resultService.js'
import { formatDate, formatDateShort, getCurrentPrice, getPricingTier } from '../../utils/date.js'
import { formatIDR } from '../../utils/currency.js'

const TABS = [
  { key: 'info', label: 'Info Event', icon: Info },
  { key: 'categories', label: 'Kategori & Harga', icon: Tag },
  { key: 'route', label: 'Rute & Profil', icon: Map },
  { key: 'gallery', label: 'Galeri Foto', icon: Image },
  { key: 'results', label: 'Hasil Lomba', icon: Trophy }
]

function PricingTierBadge({ tier }) {
  if (tier === 'EARLY_BIRD') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
        <Sparkles className="h-3 w-3 text-emerald-600" />
        Early Bird
      </span>
    )
  }
  if (tier === 'LATE') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
        Late Registration
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-forest/10 text-forest border border-forest/25">
      Regular
    </span>
  )
}

function CategoryCard({ category, slug, isOpen }) {
  const tier = getPricingTier(category)
  const currentPrice = getCurrentPrice(category)
  const max = category.maxParticipants || 0
  const current = category.currentCount || 0
  const fillPercent = max > 0 ? Math.min((current / max) * 100, 100) : 0
  const remaining = max > 0 ? Math.max(0, max - current) : null
  const isFull = max > 0 && remaining === 0

  return (
    <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-primary-300 transition-all flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-extrabold text-gray-900">{category.name}</h3>
              {category.elevationGain && (
                <span className="inline-flex items-center text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  <Mountain className="h-3 w-3 mr-1" />+{category.elevationGain}m
                </span>
              )}
            </div>
            {category.description && (
              <p className="text-gray-500 text-xs sm:text-sm mt-1 leading-relaxed">
                {category.description}
              </p>
            )}
            {category.distance && (
              <p className="text-xs font-semibold text-primary-700 mt-1">
                Jarak Tempuh: {parseFloat(category.distance)} km
              </p>
            )}
          </div>
          <PricingTierBadge tier={tier} />
        </div>

        {/* Pricing Breakdown */}
        <div className="bg-gray-50/80 rounded-xl p-3.5 mb-5 space-y-2 border border-gray-100">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-gray-500">Harga Saat Ini:</span>
            <span className="text-2xl font-black text-primary-600">
              {formatIDR(currentPrice)}
            </span>
          </div>

          <div className="pt-2 border-t border-gray-200/60 grid grid-cols-3 gap-2 text-[11px] text-gray-500">
            <div>
              <span className="block text-gray-400">Early Bird</span>
              <span className="font-semibold text-gray-700">
                {category.earlyBirdPrice ? formatIDR(category.earlyBirdPrice) : '-'}
              </span>
            </div>
            <div>
              <span className="block text-gray-400">Regular</span>
              <span className="font-semibold text-gray-700">
                {category.regularPrice ? formatIDR(category.regularPrice) : '-'}
              </span>
            </div>
            <div>
              <span className="block text-gray-400">Late</span>
              <span className="font-semibold text-gray-700">
                {category.latePrice ? formatIDR(category.latePrice) : '-'}
              </span>
            </div>
          </div>
        </div>

        {/* Quota Progress */}
        {max > 0 && (
          <div className="mb-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span className="flex items-center gap-1 font-medium">
                <Users className="h-3.5 w-3.5 text-gray-400" />
                {current.toLocaleString('id-ID')} terdaftar
              </span>
              <span
                className={`font-semibold ${
                  isFull ? 'text-rose-600' : remaining < 50 ? 'text-amber-600' : 'text-emerald-600'
                }`}
              >
                {isFull ? 'Kuota Penuh' : `${remaining.toLocaleString('id-ID')} slot tersisa`}
              </span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${
                  isFull ? 'bg-rose-500' : fillPercent > 80 ? 'bg-amber-500' : 'bg-primary-600'
                }`}
                style={{ width: `${fillPercent}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-400 text-right">
              Maksimum kuota: {max.toLocaleString('id-ID')} peserta
            </p>
          </div>
        )}
      </div>

      {/* Action Button */}
      <div className="pt-2">
        {!isOpen ? (
          <button
            disabled
            className="w-full bg-gray-100 text-gray-400 py-2.5 px-4 rounded-xl cursor-not-allowed font-medium text-xs sm:text-sm text-center"
          >
            Pendaftaran Belum/Tidak Buka
          </button>
        ) : isFull ? (
          <button
            disabled
            className="w-full bg-rose-50 text-rose-400 border border-rose-200 py-2.5 px-4 rounded-xl cursor-not-allowed font-medium text-xs sm:text-sm text-center"
          >
            Kuota Penuh
          </button>
        ) : (
          <Link
            to={`/events/${slug}/register?categoryId=${category.id}`}
            className="flex items-center justify-center gap-1.5 w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-4 rounded-xl transition-colors font-bold text-xs sm:text-sm shadow-sm shadow-emerald-700/20"
          >
            <span>Daftar Kategori Ini</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  )
}

export default function EventDetailPage() {
  const { slug } = useParams()
  const [activeTab, setActiveTab] = useState('info')
  const [selectedPhoto, setSelectedPhoto] = useState(null)

  // Fetch real event data by slug from database
  const {
    data: eventData,
    isLoading,
    isError
  } = useQuery({
    queryKey: ['event', slug],
    queryFn: () => getEventBySlug(slug),
    retry: 1
  })

  // Extract clean event and categories object from API response
  const event =
    eventData?.data?.event ||
    eventData?.event ||
    (eventData?.data && typeof eventData?.data?.id === 'number' ? eventData.data : null) ||
    (typeof eventData?.id === 'number' ? eventData : null)

  const categories = event?.categories || []

  // Fetch real gallery photos for this event from database
  const { data: galleryData, isLoading: galleryLoading } = useQuery({
    queryKey: ['event-gallery', event?.id],
    queryFn: () => resultService.getGallery(event.id),
    enabled: !!event?.id && activeTab === 'gallery'
  })
  const photos = galleryData?.data?.photos || []

  // Fetch real leaderboard / race results for this event from database
  const { data: leaderboardData, isLoading: leaderboardLoading } = useQuery({
    queryKey: ['event-leaderboard', event?.id],
    queryFn: () => resultService.getLeaderboard(event.id, { limit: 10 }),
    enabled: !!event?.id && activeTab === 'results'
  })
  const results = leaderboardData?.data?.results || []

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-primary-600" />
        <p className="text-gray-500 font-medium text-sm">Mengambil data event resmi...</p>
      </div>
    )
  }

  // Not Found State
  if (isError || !event) {
    return (
      <div className="max-w-2xl mx-auto my-16 px-4 text-center">
        <div className="bg-white rounded-3xl border border-gray-200/80 p-10 sm:p-14 shadow-sm">
          <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-rose-100">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-2">
            Event Tidak Ditemukan
          </h1>
          <p className="text-gray-500 text-sm mb-6 leading-relaxed">
            Event dengan tautan <code className="bg-gray-100 px-2 py-0.5 rounded text-gray-800 font-mono">"{slug}"</code> tidak ditemukan dalam database atau belum dipublikasikan.
          </p>
          <Link
            to="/events"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
            Jelajahi Event Lainnya
          </Link>
        </div>
      </div>
    )
  }

  const statusConfig = {
    REGISTRATION_OPEN: {
      label: 'Pendaftaran Buka',
      pillClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
    },
    DRAFT: {
      label: 'Akan Datang',
      pillClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40'
    },
    PUBLISHED: {
      label: 'Akan Datang',
      pillClass: 'bg-forest/40 text-lime border-lime/40'
    },
    ONGOING: {
      label: 'Sedang Berlangsung',
      pillClass: 'bg-forest-light/40 text-lime border-lime/30'
    },
    REGISTRATION_CLOSED: {
      label: 'Pendaftaran Tutup',
      pillClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40'
    },
    COMPLETED: {
      label: 'Selesai',
      pillClass: 'bg-gray-500/20 text-gray-200 border-gray-400/40'
    },
    CANCELLED: {
      label: 'Dibatalkan',
      pillClass: 'bg-red-500/20 text-red-200 border-red-400/40'
    }
  }[event.status] || {
    label: 'Akan Datang',
    pillClass: 'bg-forest/40 text-lime border-lime/40'
  }

  const eventDateStr = event.eventDate || event.startDate
  const isOpen = event.status === 'REGISTRATION_OPEN'

  return (
    <div className="bg-gray-50/60 min-h-screen pb-16">
      {/* ── HERO BANNER ──────────────────────────────────────────────────────── */}
      <div className="relative bg-gradient-to-br from-[#0c1f16] via-[#153424] to-[#0c1f16] text-white overflow-hidden border-b border-lime/20 shadow-md">
        {/* Background banner image with dark overlay */}
        {(event.bannerUrl || event.imageUrl) ? (
          <div
            className="absolute inset-0 bg-cover bg-center opacity-45"
            style={{ backgroundImage: `url(${event.bannerUrl || event.imageUrl})` }}
          />
        ) : (
          <div
            className="absolute inset-0 bg-cover bg-center opacity-35"
            style={{ backgroundImage: `url("/image/gunung_bandung.jpg")` }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a1a12] via-[#0a1a12]/75 to-transparent pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <Link
            to="/events"
            className="inline-flex items-center text-primary-200 hover:text-white mb-6 text-xs sm:text-sm transition-colors group"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5 transition-transform group-hover:-translate-x-1" />
            Kembali ke Daftar Event
          </Link>

          <div className="max-w-4xl space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${statusConfig.pillClass}`}
              >
                {statusConfig.label}
              </span>
              {event.province && (
                <span className="text-xs bg-white/10 text-white/80 px-2.5 py-1 rounded-full border border-white/10">
                  {event.province}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
              {event.name}
            </h1>

            {event.shortDesc && (
              <p className="text-sm sm:text-base text-gray-300 leading-relaxed max-w-2xl">
                {event.shortDesc}
              </p>
            )}

            {/* Quick Metadata Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-white/10 text-xs sm:text-sm text-gray-200">
              {eventDateStr && (
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 rounded-lg bg-white/10 text-primary-300">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="block text-[11px] text-gray-400">Tanggal Lomba</span>
                    <span className="font-semibold">{formatDate(eventDateStr)}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-lg bg-white/10 text-primary-300">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <span className="block text-[11px] text-gray-400">Waktu Mulai</span>
                  <span className="font-semibold">{event.time || '05:30 WIB (Race Start)'}</span>
                </div>
              </div>

              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-lg bg-white/10 text-primary-300">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <span className="block text-[11px] text-gray-400">Lokasi / Venue</span>
                  <span className="font-semibold truncate max-w-[200px]" title={event.location}>
                    {event.location}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── STICKY NAVIGATION TABS ────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1 sm:space-x-3 overflow-x-auto scrollbar-none py-1">
            {TABS.map(({ key, label, icon: Icon }) => {
              const isActive = activeTab === key
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`flex items-center space-x-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                    isActive
                      ? 'border-primary-600 text-primary-600 bg-primary-50/40 rounded-t-lg'
                      : 'border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? 'text-primary-600' : 'text-gray-400'}`} />
                  <span>{label}</span>
                  {key === 'categories' && categories.length > 0 && (
                    <span
                      className={`ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] ${
                        isActive ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {categories.length}
                    </span>
                  )}
                  {key === 'gallery' && photos.length > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-700 font-bold">
                      {photos.length}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── TAB CONTENT ────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* ── TAB 1: INFO EVENT ────────────────────────────────────────────── */}
        {activeTab === 'info' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {/* About */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
                <h2 className="text-xl font-extrabold text-gray-900 mb-4 flex items-center gap-2">
                  <Info className="h-5 w-5 text-primary-600" />
                  <span>Tentang Event Ini</span>
                </h2>
                <div className="text-gray-600 text-sm sm:text-base leading-relaxed whitespace-pre-line space-y-3">
                  {event.description ||
                    event.shortDesc ||
                    'Informasi detail event belum ditambahkan oleh pihak penyelenggara.'}
                </div>
              </div>

              {/* Event Specification & Contacts */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
                <h2 className="text-xl font-extrabold text-gray-900 mb-6 flex items-center gap-2">
                  <Tag className="h-5 w-5 text-primary-600" />
                  <span>Spesifikasi &amp; Informasi Teknis</span>
                </h2>

                <dl className="divide-y divide-gray-100 text-xs sm:text-sm">
                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <dt className="text-gray-500 font-medium">Penyelenggara Resmi</dt>
                    <dd className="text-gray-900 font-semibold">{event.organizer || 'North Bandung Trail Official Partner'}</dd>
                  </div>

                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <dt className="text-gray-500 font-medium">Tanggal Pelaksanaan</dt>
                    <dd className="text-gray-900 font-semibold">
                      {eventDateStr ? formatDate(eventDateStr) : '-'}
                    </dd>
                  </div>

                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <dt className="text-gray-500 font-medium">Lokasi Venue &amp; Titik Start</dt>
                    <dd className="text-gray-900 font-semibold text-right">
                      <span>{event.location}</span>
                      {event.locationDetail && (
                        <span className="block text-[11px] text-gray-500">{event.locationDetail}</span>
                      )}
                    </dd>
                  </div>

                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <dt className="text-gray-500 font-medium">Periode Pendaftaran</dt>
                    <dd className="text-gray-900 font-semibold">
                      {event.registrationOpenDate ? formatDateShort(event.registrationOpenDate) : 'Buka'} s/d{' '}
                      {event.registrationCloseDate ? formatDateShort(event.registrationCloseDate) : 'Ditutup menjelang event'}
                    </dd>
                  </div>

                  {event.maxParticipants > 0 && (
                    <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <dt className="text-gray-500 font-medium">Kapasitas Maksimal Peserta</dt>
                      <dd className="text-gray-900 font-semibold">
                        {event.maxParticipants.toLocaleString('id-ID')} Runners
                      </dd>
                    </div>
                  )}

                  {event.contactEmail && (
                    <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <dt className="text-gray-500 font-medium flex items-center gap-1.5">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <span>Email Panitia</span>
                      </dt>
                      <dd className="text-primary-600 font-semibold">
                        <a href={`mailto:${event.contactEmail}`} className="hover:underline">
                          {event.contactEmail}
                        </a>
                      </dd>
                    </div>
                  )}

                  {event.contactPhone && (
                    <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <dt className="text-gray-500 font-medium flex items-center gap-1.5">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <span>WhatsApp / Hotline</span>
                      </dt>
                      <dd className="text-gray-900 font-semibold">{event.contactPhone}</dd>
                    </div>
                  )}

                  {event.instagramHandle && (
                    <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <dt className="text-gray-500 font-medium flex items-center gap-1.5">
                        <Instagram className="h-4 w-4 text-pink-500" />
                        <span>Instagram Resmi</span>
                      </dt>
                      <dd className="text-gray-900 font-semibold">
                        <a
                          href={`https://instagram.com/${event.instagramHandle.replace('@', '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-pink-600 hover:underline inline-flex items-center gap-1"
                        >
                          @{event.instagramHandle.replace('@', '')}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </dd>
                    </div>
                  )}

                  {event.website && (
                    <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <dt className="text-gray-500 font-medium flex items-center gap-1.5">
                        <Globe className="h-4 w-4 text-gray-400" />
                        <span>Situs Web</span>
                      </dt>
                      <dd className="text-gray-900 font-semibold">
                        <a
                          href={event.website.startsWith('http') ? event.website : `https://${event.website}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary-600 hover:underline inline-flex items-center gap-1"
                        >
                          {event.website}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            {/* Sticky Action Card */}
            <div>
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 p-6 sticky top-32 space-y-5">
                <div>
                  <h3 className="text-base font-extrabold text-gray-900">Pendaftaran Race</h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Daftar lebih awal untuk mengamankan slot dan menikmati tarif Early Bird.
                  </p>
                </div>

                {isOpen ? (
                  <button
                    onClick={() => setActiveTab('categories')}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 px-4 rounded-xl font-bold text-sm transition-all shadow-sm shadow-emerald-700/20 flex items-center justify-center gap-2"
                  >
                    <span>Pilih Kategori &amp; Daftar</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full bg-gray-100 text-gray-400 py-3.5 px-4 rounded-xl cursor-not-allowed font-semibold text-sm"
                  >
                    Pendaftaran Tidak Aktif
                  </button>
                )}

                <div className="border-t border-gray-100 pt-4 space-y-2.5 text-xs text-gray-600">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Kategori Tersedia</span>
                    <span className="font-bold text-gray-900">{categories.length} Kategori</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-500">Status Registrasi</span>
                    <span className="font-semibold text-emerald-600">{statusConfig.label}</span>
                  </div>
                  {eventDateStr && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-500">Hari Perlombaan</span>
                      <span className="font-semibold text-gray-900">{formatDate(eventDateStr)}</span>
                    </div>
                  )}
                </div>

                <div className="bg-primary-50/60 rounded-xl p-3 border border-primary-100 text-[11px] text-primary-900 leading-relaxed">
                  💡 Setiap peserta akan mendapatkan Race Pack resmi (Jersey, Nomor Dada BIB dengan RFID Timing Chip, Finisher Medal, dan Refreshment).
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: KATEGORI & HARGA ──────────────────────────────────────── */}
        {activeTab === 'categories' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">Kategori &amp; Biaya Pendaftaran</h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  Pilih kategori lomba yang sesuai dengan tingkat kesiapan dan target lari Anda.
                </p>
              </div>
              <span className="text-xs font-semibold bg-gray-100 text-gray-700 px-3 py-1.5 rounded-xl self-start sm:self-auto">
                {categories.length} Kategori Resmi
              </span>
            </div>

            {categories.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-md mx-auto">
                <Tag className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-800 mb-1">Belum Ada Kategori</h3>
                <p className="text-xs text-gray-500">
                  Kategori lomba untuk event ini sedang disiapkan oleh panitia pelaksana.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {categories.map((cat) => (
                  <CategoryCard key={cat.id} category={cat} slug={slug} isOpen={isOpen} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: RUTE & ELEVASI ────────────────────────────────────────── */}
        {activeTab === 'route' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-primary-50 text-primary-600 rounded-xl">
                  <Map className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-gray-900">Peta Rute &amp; Profil Ketinggian</h3>
                  <p className="text-xs sm:text-sm text-gray-500">
                    Informasi trek, titik water station, cut-off time (COT), dan elevasi.
                  </p>
                </div>
              </div>

              {/* Category Route Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 my-6">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="bg-gray-50/80 rounded-xl p-4 border border-gray-200/60 space-y-2"
                  >
                    <span className="text-xs font-bold text-primary-700 font-mono bg-primary-100/60 px-2 py-0.5 rounded">
                      {cat.name}
                    </span>
                    <div className="text-xl font-extrabold text-gray-900">
                      {cat.distance ? `${parseFloat(cat.distance)} km` : '-'}
                    </div>
                    {cat.elevationGain ? (
                      <p className="text-xs text-emerald-700 flex items-center gap-1 font-semibold">
                        <Mountain className="h-3.5 w-3.5" />
                        Gain: +{cat.elevationGain}m
                      </p>
                    ) : (
                      <p className="text-xs text-gray-400">Road / Flat Course</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-8 text-center">
                <Map className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <h4 className="text-base font-bold text-gray-700 mb-1">
                  Peta Detail &amp; File GPX Segera Dirilis
                </h4>
                <p className="text-xs text-gray-500 max-w-md mx-auto leading-relaxed">
                  Peta rute resmi resolusi tinggi beserta titik Water Station (WS), Pos Medis, dan file GPX navigasi jam tangan pintar akan dirilis paling lambat H-14 lomba.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 4: GALERI FOTO ───────────────────────────────────────────── */}
        {activeTab === 'gallery' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">Galeri Foto Resmi</h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  Dokumentasi visual momen perlombaan yang diabadikan oleh fotografer resmi.
                </p>
              </div>
              <span className="text-xs font-semibold bg-gray-100 text-gray-700 px-3 py-1.5 rounded-xl self-start sm:self-auto">
                {photos.length} Foto
              </span>
            </div>

            {galleryLoading ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <Loader2 className="h-8 w-8 text-primary-600 animate-spin mx-auto mb-2" />
                <p className="text-xs text-gray-500">Memuat galeri foto...</p>
              </div>
            ) : photos.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-md mx-auto">
                <Image className="h-14 w-14 text-gray-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-800 mb-1">Belum Ada Foto</h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Dokumentasi foto perlombaan akan diunggah oleh tim dokumentasi setelah event selesai berlangsung.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    onClick={() => setSelectedPhoto(photo)}
                    className="group bg-white rounded-2xl border border-gray-200/80 overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div className="aspect-4/3 overflow-hidden bg-gray-100 relative">
                      <img
                        src={photo.thumbnailUrl || photo.url}
                        alt={photo.caption || 'Foto Race'}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      {photo.bibTags && (
                        <div className="absolute top-2 left-2 bg-black/70 backdrop-blur-xs text-white text-[10px] font-mono px-2 py-0.5 rounded">
                          BIB: {photo.bibTags}
                        </div>
                      )}
                    </div>
                    {photo.caption && (
                      <div className="p-3">
                        <p className="text-xs text-gray-700 line-clamp-2">{photo.caption}</p>
                        {photo.photographer && (
                          <p className="text-[10px] text-gray-400 mt-1">📷 {photo.photographer}</p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 5: HASIL LOMBA ───────────────────────────────────────────── */}
        {activeTab === 'results' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">Hasil &amp; Peringkat Perlombaan</h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  Catatan waktu resmi (Official Chip &amp; Gun Time) peserta lomba.
                </p>
              </div>
              <Link
                to={`/results?eventId=${event.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow-xs self-start sm:self-auto transition-colors"
              >
                <Trophy className="h-4 w-4" />
                <span>Lihat Leaderboard Lengkap</span>
              </Link>
            </div>

            {leaderboardLoading ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <Loader2 className="h-8 w-8 text-primary-600 animate-spin mx-auto mb-2" />
                <p className="text-xs text-gray-500">Mengambil catatan waktu pelari...</p>
              </div>
            ) : results.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-md mx-auto">
                <Trophy className="h-14 w-14 text-gray-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-800 mb-1">Hasil Belum Dipublikasikan</h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Catatan waktu resmi akan dipublikasikan secara langsung pada hari perlombaan setelah timing system menyelesaikan verifikasi data finisher.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <Medal className="h-4 w-4 text-amber-500" />
                    <span>Top Finishers ({results.length} Terdepan)</span>
                  </h3>
                  <span className="text-[11px] text-gray-400">Diurutkan berdasarkan Chip Time</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-gray-50/80 text-gray-500 font-semibold border-b border-gray-200/60">
                        <th className="py-3 px-4">Pos</th>
                        <th className="py-3 px-4">BIB</th>
                        <th className="py-3 px-4">Nama Pelari</th>
                        <th className="py-3 px-4">Kategori</th>
                        <th className="py-3 px-4">Chip Time</th>
                        <th className="py-3 px-4">Gun Time</th>
                        <th className="py-3 px-4">Pace</th>
                        <th className="py-3 px-4 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {results.map((res, idx) => (
                        <tr key={res.id} className="hover:bg-primary-50/30 transition-colors">
                          <td className="py-3 px-4 font-bold">
                            {idx === 0 ? (
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-700 font-extrabold text-xs">
                                🥇
                              </span>
                            ) : idx === 1 ? (
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-200 text-slate-700 font-extrabold text-xs">
                                🥈
                              </span>
                            ) : idx === 2 ? (
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-200/60 text-amber-900 font-extrabold text-xs">
                                🥉
                              </span>
                            ) : (
                              <span className="text-gray-500 font-mono pl-1">#{res.rank || idx + 1}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-primary-700">
                            {res.bibNumber}
                          </td>
                          <td className="py-3 px-4 font-semibold text-gray-900">
                            {res.fullName}
                          </td>
                          <td className="py-3 px-4 text-gray-600">
                            <span className="bg-gray-100 px-2 py-0.5 rounded text-xs">
                              {res.categoryName}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-emerald-600">
                            {res.chipTime}
                          </td>
                          <td className="py-3 px-4 font-mono text-gray-500">{res.gunTime}</td>
                          <td className="py-3 px-4 text-gray-500 font-mono text-xs">{res.pace}</td>
                          <td className="py-3 px-4 text-center">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              <CheckCircle2 className="h-3 w-3" />
                              {res.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 bg-gray-50 border-t border-gray-100 text-center">
                  <Link
                    to={`/results?eventId=${event.id}`}
                    className="text-xs font-bold text-primary-600 hover:text-primary-700 hover:underline"
                  >
                    Buka Halaman Pencarian Hasil &amp; Unduh E-Sertifikat &rarr;
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── PHOTO LIGHTBOX MODAL ───────────────────────────────────────────── */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-slate-900 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/90 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex-1 flex items-center justify-center bg-black overflow-hidden">
              <img
                src={selectedPhoto.url}
                alt={selectedPhoto.caption || 'Foto Race'}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>

            <div className="p-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-800">
              <div>
                <p className="text-sm font-semibold">{selectedPhoto.caption || 'Dokumentasi Resmi'}</p>
                {selectedPhoto.photographer && (
                  <p className="text-xs text-slate-400 mt-0.5">Fotografer: {selectedPhoto.photographer}</p>
                )}
              </div>
              {selectedPhoto.bibTags && (
                <div className="text-xs font-mono bg-slate-800 text-primary-300 px-2.5 py-1 rounded">
                  BIB: {selectedPhoto.bibTags}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
