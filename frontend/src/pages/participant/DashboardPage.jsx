import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ClipboardList,
  Tag,
  Package,
  Trophy,
  Loader2,
  Calendar,
  MapPin,
  X,
  Eye,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  Search,
  Filter
} from 'lucide-react'
import {
  getMyRegistrations,
  initiatePayment,
  cancelRegistration
} from '../../services/registrationService.js'
import { getBIBByRegistration } from '../../services/bibService.js'
import { getBookingByRegistration, getCollectionSlots } from '../../services/racepackService.js'
import resultService from '../../services/resultService.js'
import useAuthStore from '../../store/authStore.js'
import DashboardLayout from '../../layouts/DashboardLayout.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import { formatIDR } from '../../utils/currency.js'
import { loadMidtransSnap } from '../../utils/midtrans.js'
import DigitalBibCard from '../../components/participant/DigitalBibCard.jsx'
import RacepackCard from '../../components/participant/RacepackCard.jsx'
import MyResultsSection from '../../components/participant/MyResultsSection.jsx'
import toast from 'react-hot-toast'

const TABS = [
  { key: 'registrations', path: '/dashboard', label: 'Registrasi Saya', icon: ClipboardList },
  { key: 'bib', path: '/dashboard/bib', label: 'BIB Saya', icon: Tag },
  { key: 'racepack', path: '/dashboard/racepack', label: 'Race Pack', icon: Package },
  { key: 'results', path: '/dashboard/results', label: 'Hasil Lomba', icon: Trophy }
]

export default function DashboardPage({ defaultTab }) {
  const location = useLocation()
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)

  // Determine active tab from URL path or defaultTab prop
  const currentTabFromPath = () => {
    if (defaultTab) return defaultTab
    if (location.pathname.includes('/bib')) return 'bib'
    if (location.pathname.includes('/racepack')) return 'racepack'
    if (location.pathname.includes('/results')) return 'results'
    return 'registrations'
  }

  const [activeTab, setActiveTab] = useState(currentTabFromPath)
  const [cancellingId, setCancellingId] = useState(null)
  const [payingId, setPayingId] = useState(null)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    setActiveTab(currentTabFromPath())
  }, [location.pathname, defaultTab])

  // 1. Fetch Registrations
  const {
    data: regData,
    isLoading: regLoading,
    refetch: refetchRegistrations
  } = useQuery({
    queryKey: ['myRegistrations'],
    queryFn: getMyRegistrations,
    retry: 1
  })

  const registrations =
    regData?.data?.registrations ||
    (Array.isArray(regData?.data) ? regData.data : Array.isArray(regData) ? regData : [])

  // 2. Fetch My Results
  const {
    data: resultsData,
    isLoading: resultsLoading,
    refetch: refetchResults
  } = useQuery({
    queryKey: ['myRaceResults', user?.id],
    queryFn: () => resultService.getMyResults(),
    retry: 1
  })

  const myResults = resultsData?.data?.results || resultsData?.results || []

  // 3. Fetch Racepack Available Slots for first event
  const firstEventId = registrations[0]?.eventId || 1
  const { data: slotsData, refetch: refetchSlots } = useQuery({
    queryKey: ['racepackSlots', firstEventId],
    queryFn: () => getCollectionSlots(firstEventId),
    retry: 1
  })
  const availableSlots = slotsData?.data?.slots || []

  // Handle Tab Switch
  const handleTabChange = (key, path) => {
    setActiveTab(key)
    navigate(path)
  }

  // Handle Midtrans Snap Payment
  const handlePay = async (reg) => {
    setPayingId(reg.id)
    try {
      const res = await initiatePayment(reg.id)
      const payData = res?.data || res
      const snapToken = payData?.token
      if (!snapToken) {
        toast.error('Gagal mendapatkan token pembayaran')
        return
      }
      await loadMidtransSnap()
      if (window.snap) {
        window.snap.pay(snapToken, {
          onSuccess: () => {
            toast.success('Pembayaran berhasil!')
            refetchRegistrations()
          },
          onPending: () => {
            toast('Pembayaran sedang diproses', { icon: '⏳' })
            refetchRegistrations()
          },
          onError: () => {
            toast.error('Pembayaran gagal')
          },
          onClose: () => {
            refetchRegistrations()
          }
        })
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Terjadi kesalahan saat memulai pembayaran')
    } finally {
      setPayingId(null)
    }
  }

  // Handle Cancel Registration
  const handleCancel = async (reg) => {
    if (!window.confirm('Yakin ingin membatalkan registrasi ini?')) return
    setCancellingId(reg.id)
    try {
      await cancelRegistration(reg.id)
      toast.success('Registrasi berhasil dibatalkan')
      refetchRegistrations()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Gagal membatalkan registrasi')
    } finally {
      setCancellingId(null)
    }
  }

  // Filter registrations
  const filteredRegistrations = registrations.filter((reg) => {
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'PAID' && (reg.status === 'CONFIRMED' || reg.payment?.status === 'PAID')) ||
      (statusFilter === 'WAITING' && (reg.status === 'WAITING_PAYMENT' || reg.payment?.status === 'PENDING')) ||
      (statusFilter === 'CANCELLED' && reg.status === 'CANCELLED')

    const matchesSearch =
      searchTerm.trim() === '' ||
      reg.event?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reg.registrationCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reg.category?.name?.toLowerCase().includes(searchTerm.toLowerCase())

    return matchesStatus && matchesSearch
  })

  // Confirmed registrations for BIB and Racepack
  const confirmedRegistrations = registrations.filter(
    (r) => r.status === 'CONFIRMED' || r.payment?.status === 'PAID'
  )

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Welcome Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-100 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Halo, {user?.fullName || user?.email || 'Runner'}! 👋
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Selamat datang di portal peserta North Bandung Trail. Kelola tiket, BIB, race pack, dan hasil lomba Anda di sini.
            </p>
          </div>

          <div className="flex-shrink-0">
            <Link
              to="/events"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-sm shadow-primary-600/20 transition-all"
            >
              Daftar Event Baru
            </Link>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-1.5 flex gap-1 overflow-x-auto">
          {TABS.map(({ key, path, label, icon: Icon }) => {
            const isActive = activeTab === key
            return (
              <button
                key={key}
                onClick={() => handleTabChange(key, path)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex-1 justify-center ${
                  isActive
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                <span>{label}</span>
                {key === 'registrations' && registrations.length > 0 && (
                  <span
                    className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] ${
                      isActive ? 'bg-primary-700 text-white' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {registrations.length}
                  </span>
                )}
                {key === 'results' && myResults.length > 0 && (
                  <span
                    className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] ${
                      isActive ? 'bg-emerald-700 text-white' : 'bg-emerald-100 text-emerald-700 font-bold'
                    }`}
                  >
                    {myResults.length}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* ── TAB 1: REGISTRASI SAYA ────────────────────────────────────────── */}
        {activeTab === 'registrations' && (
          <div className="space-y-4">
            {/* Filter and Search Bar */}
            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Cari event atau kode..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-xs pl-9 pr-4 py-2 rounded-xl border-gray-200 focus:border-primary-500 focus:ring-primary-500"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Filter className="h-4 w-4 text-gray-400 hidden sm:block" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full sm:w-auto text-xs rounded-xl border-gray-200 focus:border-primary-500 focus:ring-primary-500 py-2 px-3"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="PAID">Lunas (Confirmed)</option>
                  <option value="WAITING">Menunggu Pembayaran</option>
                  <option value="CANCELLED">Dibatalkan</option>
                </select>
              </div>
            </div>

            {regLoading ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <Loader2 className="h-8 w-8 text-primary-600 animate-spin mx-auto mb-3" />
                <p className="text-gray-500 text-sm">Memuat data registrasi...</p>
              </div>
            ) : filteredRegistrations.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <ClipboardList className="h-14 w-14 text-gray-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-800 mb-1">Belum Ada Registrasi</h3>
                <p className="text-xs text-gray-500 mb-4 max-w-sm mx-auto">
                  Anda belum memiliki riwayat pendaftaran event. Temukan dan ikuti race menarik berikutnya!
                </p>
                <Link
                  to="/events"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
                >
                  Jelajahi Event Lari
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRegistrations.map((reg) => {
                  const isPaid = reg.status === 'CONFIRMED' || reg.payment?.status === 'PAID'
                  const isWaiting =
                    reg.status === 'WAITING_PAYMENT' ||
                    reg.payment?.status === 'PENDING' ||
                    reg.payment?.status === 'WAITING'
                  const canCancel = !isPaid && reg.status !== 'CANCELLED'

                  return (
                    <div
                      key={reg.id}
                      className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-5 sm:p-6 hover:shadow-md transition-shadow"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold bg-primary-50 text-primary-700 px-2.5 py-0.5 rounded">
                              {reg.registrationCode}
                            </span>
                            <StatusBadge status={reg.status} type="registration" />
                            {reg.payment && (
                              <StatusBadge status={reg.payment.status} type="payment" />
                            )}
                          </div>

                          <h3 className="text-lg font-bold text-gray-900">
                            {reg.event?.name || 'Race Event'}
                          </h3>

                          <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
                            <span className="flex items-center gap-1 font-medium text-gray-700">
                              Kategori: {reg.category?.name || 'Open'} ({reg.category?.distance || '-'}K)
                            </span>
                            {reg.event?.eventDate && (
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                                {new Date(reg.event.eventDate).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric'
                                })}
                              </span>
                            )}
                            {reg.event?.location && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-gray-400" />
                                {reg.event.location}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Amount & Actions */}
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 border-gray-100">
                          <div className="text-left sm:text-right">
                            <span className="text-[10px] text-gray-400 uppercase font-bold block">
                              Total Biaya
                            </span>
                            <span className="text-base font-extrabold text-primary-700 font-mono">
                              {formatIDR(reg.amount || reg.payment?.amount || 0)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 w-full sm:w-auto">
                            <Link
                              to={`/dashboard/registrations/${reg.id}`}
                              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-50 transition-colors flex-1 sm:flex-initial"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Detail Tiket
                            </Link>

                            {isWaiting && (
                              <button
                                onClick={() => handlePay(reg)}
                                disabled={payingId === reg.id}
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 flex-1 sm:flex-initial"
                              >
                                {payingId === reg.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <CreditCard className="h-3.5 w-3.5" /> Bayar
                                  </>
                                )}
                              </button>
                            )}

                            {canCancel && (
                              <button
                                onClick={() => handleCancel(reg)}
                                disabled={cancellingId === reg.id}
                                className="inline-flex items-center justify-center px-3 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium transition-colors disabled:opacity-50"
                              >
                                {cancellingId === reg.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <X className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: BIB SAYA ─────────────────────────────────────────────── */}
        {activeTab === 'bib' && (
          <div className="space-y-6">
            {confirmedRegistrations.length > 0 ? (
              <div className="space-y-6">
                <div className="bg-primary-50/70 border border-primary-200 rounded-2xl p-5 text-sm text-primary-900 flex items-start gap-3">
                  <Tag className="h-5 w-5 text-primary-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold">Nomor Dada Resmi (BIB Number)</h4>
                    <p className="text-xs text-primary-700 mt-0.5">
                      Kartu nomor dada di bawah ini merupakan identitas resmi Anda pada hari perlombaan. Dilengkapi dengan chip pencatat waktu (RFID B-Tag).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {confirmedRegistrations.map((reg) => (
                    <DigitalBibCard
                      key={reg.id}
                      bibNumber={reg.bibNumber || '1001'}
                      runnerName={reg.fullName || user?.fullName || 'Peserta Lari'}
                      categoryName={reg.category?.name || '10K'}
                      eventName={reg.event?.name || 'Mountain Trail Challenge 2025'}
                      eventDate={
                        reg.event?.eventDate
                          ? new Date(reg.event.eventDate).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric'
                            })
                          : '17 Agustus 2025'
                      }
                      emergencyName={reg.emergencyName}
                      emergencyPhone={reg.emergencyPhone}
                      bloodType={reg.bloodType || 'O'}
                      printStatus={reg.bibStatus || 'PRINTED'}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center max-w-lg mx-auto">
                <Tag className="h-14 w-14 text-gray-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-800 mb-1">Belum Ada BIB Aktif</h3>
                <p className="text-xs text-gray-500 mb-6 leading-relaxed">
                  Nomor BIB resmi akan dialokasikan secara otomatis setelah pembayaran pendaftaran Anda terkonfirmasi lunas oleh sistem.
                </p>
                <button
                  onClick={() => handleTabChange('registrations', '/dashboard')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl text-xs font-semibold hover:bg-primary-700 transition-colors"
                >
                  Cek Status Pendaftaran
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: RACE PACK COLLECTION ──────────────────────────────────── */}
        {activeTab === 'racepack' && (
          <div className="space-y-6">
            {confirmedRegistrations.length > 0 ? (
              <div className="space-y-6">
                <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-5 text-sm text-blue-900 flex items-start gap-3">
                  <Package className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold">Pengambilan Paket Lomba (Race Pack)</h4>
                    <p className="text-xs text-blue-700 mt-0.5">
                      Pilih slot waktu pengambilan paket lomba agar terhindar dari antrean di venue. Tunjukkan QR Code pengambilan kepada petugas saat check-in.
                    </p>
                  </div>
                </div>

                <div className="space-y-6">
                  {confirmedRegistrations.map((reg) => (
                    <RacepackCard
                      key={reg.id}
                      registration={reg}
                      booking={reg.racepackBooking || null}
                      availableSlots={availableSlots}
                      bibNumber={reg.bibNumber || '1001'}
                      onBookingUpdated={() => {
                        refetchRegistrations()
                        refetchSlots()
                      }}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center max-w-lg mx-auto">
                <Package className="h-14 w-14 text-gray-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-gray-800 mb-1">Belum Ada Paket Lomba</h3>
                <p className="text-xs text-gray-500 mb-6 leading-relaxed">
                  Layanan Race Pack Collection hanya tersedia untuk peserta yang telah menyelesaikan pembayaran event lari.
                </p>
                <button
                  onClick={() => handleTabChange('registrations', '/dashboard')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl text-xs font-semibold hover:bg-primary-700 transition-colors"
                >
                  Lihat Registrasi Saya
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 4: MY RESULTS ────────────────────────────────────────────── */}
        {activeTab === 'results' && (
          <MyResultsSection
            results={myResults}
            isLoading={resultsLoading}
            onRefresh={refetchResults}
          />
        )}
      </div>
    </DashboardLayout>
  )
}
