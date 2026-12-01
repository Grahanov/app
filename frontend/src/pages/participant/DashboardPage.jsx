import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ClipboardList, Tag, Package, Trophy, Loader2, Calendar, MapPin, X } from 'lucide-react'
import { getMyRegistrations, initiatePayment, cancelRegistration } from '../../services/registrationService.js'
import useAuthStore from '../../store/authStore.js'
import DashboardLayout from '../../layouts/DashboardLayout.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import { formatIDR } from '../../utils/currency.js'
import toast from 'react-hot-toast'

const TABS = [
  { key: 'registrations', label: 'Registrasi Saya', icon: ClipboardList },
  { key: 'bib', label: 'BIB Saya', icon: Tag },
  { key: 'racepack', label: 'Race Pack', icon: Package },
  { key: 'results', label: 'Hasil Lomba', icon: Trophy }
]

const mockRegistrations = [
  {
    id: 1,
    registrationCode: 'MTC2025-000001',
    event: { name: 'Borobudur Marathon 2024', eventDate: '2024-11-17', location: 'Magelang, Jawa Tengah' },
    category: { name: 'Half Marathon 21K' },
    createdAt: '2024-06-15',
    status: 'CONFIRMED',
    payment: { status: 'PAID', amount: 350000 }
  },
  {
    id: 2,
    registrationCode: 'MTC2025-000002',
    event: { name: 'Jakarta Night Run 2024', eventDate: '2024-12-07', location: 'Jakarta Pusat' },
    category: { name: '10K Run' },
    createdAt: '2024-07-01',
    status: 'WAITING_PAYMENT',
    payment: { status: 'PENDING', amount: 250000 }
  }
]

function PlaceholderCard({ icon: Icon, title, message }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
      <Icon className="h-16 w-16 text-gray-200 mx-auto mb-4" />
      <h3 className="text-lg font-bold text-gray-500 mb-2">{title}</h3>
      <p className="text-gray-400 text-sm">{message}</p>
      <span className="mt-4 inline-block px-4 py-1.5 bg-gray-100 text-gray-500 rounded-full text-xs font-medium">
        Segera Hadir
      </span>
    </div>
  )
}

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user)
  const [activeTab, setActiveTab] = useState('registrations')
  const [cancellingId, setCancellingId] = useState(null)
  const [payingId, setPayingId] = useState(null)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['myRegistrations'],
    queryFn: getMyRegistrations,
    retry: false
  })

  const registrations = data?.data || data || mockRegistrations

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
      window.snap.pay(snapToken, {
        onSuccess: () => {
          toast.success('Pembayaran berhasil!')
          refetch()
        },
        onPending: () => {
          toast('Pembayaran sedang diproses')
        },
        onError: () => {
          toast.error('Pembayaran gagal')
        },
        onClose: () => {}
      })
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Terjadi kesalahan')
    } finally {
      setPayingId(null)
    }
  }

  const handleCancel = async (reg) => {
    if (!window.confirm(`Batalkan pendaftaran ${reg.registrationCode}?`)) return
    setCancellingId(reg.id)
    try {
      await cancelRegistration(reg.id)
      toast.success('Pendaftaran berhasil dibatalkan')
      refetch()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Gagal membatalkan pendaftaran')
    } finally {
      setCancellingId(null)
    }
  }

  const activeCount = registrations.filter((r) => r.status === 'CONFIRMED').length
  const summaryCards = [
    { icon: ClipboardList, label: 'Registrasi Aktif', value: activeCount, color: 'bg-primary-50 text-primary-600' },
    { icon: Tag, label: 'BIB Assigned', value: 0, color: 'bg-green-50 text-green-600' },
    { icon: Package, label: 'Race Pack Diambil', value: 0, color: 'bg-purple-50 text-purple-600' }
  ]

  return (
    <DashboardLayout>
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-gray-900">
          Halo, {user?.fullName || user?.email || 'Runner'}! 👋
        </h1>
        <p className="text-gray-500 mt-1">Kelola pendaftaran dan pantau perkembangan lomba kamu.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        {summaryCards.map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex items-center space-x-4">
            <div className={`p-3 rounded-lg ${color}`}>
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-3xl font-extrabold text-gray-900">{value}</p>
              <p className="text-sm text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tab navigation */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="border-b border-gray-100">
          <div className="flex overflow-x-auto">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-2 px-5 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === key
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab: Registrasi Saya */}
        {activeTab === 'registrations' && (
          <>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-primary-600" />
                <span className="ml-2 text-gray-500">Memuat...</span>
              </div>
            ) : registrations.length === 0 ? (
              <div className="text-center py-12">
                <ClipboardList className="h-12 w-12 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">Belum ada pendaftaran</p>
                <p className="text-gray-400 text-sm mt-1">Jelajahi event dan daftar lomba pertamamu!</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Event</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Kategori</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Tanggal</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Status</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Pembayaran</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {registrations.map((reg) => {
                      const canPay = reg.status === 'WAITING_PAYMENT' || reg.payment?.status === 'PENDING'
                      const canCancel = reg.status !== 'CANCELLED' && reg.status !== 'CONFIRMED' && reg.payment?.status !== 'PAID'
                      const eventDate = reg.event?.eventDate || reg.event?.date

                      return (
                        <tr key={reg.id} className="hover:bg-gray-50">
                          <td className="px-4 py-4">
                            <p className="font-semibold text-gray-900">{reg.event?.name || reg.eventName}</p>
                            <p className="font-mono text-xs text-gray-400 mt-0.5">{reg.registrationCode}</p>
                            {(reg.event?.location || reg.location) && (
                              <div className="flex items-center text-xs text-gray-400 mt-0.5">
                                <MapPin className="h-3 w-3 mr-1" />
                                {reg.event?.location || reg.location}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4 text-gray-700">{reg.category?.name || reg.category}</td>
                          <td className="px-4 py-4">
                            {eventDate && (
                              <div className="flex items-center text-gray-500 text-xs">
                                <Calendar className="h-3 w-3 mr-1" />
                                {new Date(eventDate).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric'
                                })}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <StatusBadge status={reg.status} type="registration" />
                          </td>
                          <td className="px-4 py-4">
                            {reg.payment && (
                              <div className="space-y-1">
                                <StatusBadge status={reg.payment.status} type="payment" />
                                {reg.payment.amount && (
                                  <p className="text-xs text-gray-500">{formatIDR(reg.payment.amount)}</p>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex flex-col gap-1.5">
                              {canPay && (
                                <button
                                  onClick={() => handlePay(reg)}
                                  disabled={payingId === reg.id}
                                  className="flex items-center justify-center px-3 py-1.5 bg-primary-600 text-white rounded text-xs font-medium hover:bg-primary-700 disabled:opacity-50"
                                >
                                  {payingId === reg.id ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Bayar'}
                                </button>
                              )}
                              {canCancel && (
                                <button
                                  onClick={() => handleCancel(reg)}
                                  disabled={cancellingId === reg.id}
                                  className="flex items-center justify-center px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded text-xs font-medium hover:bg-red-100 disabled:opacity-50"
                                >
                                  {cancellingId === reg.id ? <Loader2 className="h-3 w-3 animate-spin" /> : (
                                    <><X className="h-3 w-3 mr-1" />Batalkan</>
                                  )}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {activeTab === 'bib' && (
          <div className="p-6">
            <PlaceholderCard icon={Tag} title="BIB Saya" message="BIB number akan ditampilkan setelah pembayaran dikonfirmasi dan BIB dicetak oleh panitia." />
          </div>
        )}

        {activeTab === 'racepack' && (
          <div className="p-6">
            <PlaceholderCard icon={Package} title="Race Pack" message="Status pengambilan race pack akan ditampilkan beberapa hari sebelum hari H." />
          </div>
        )}

        {activeTab === 'results' && (
          <div className="p-6">
            <PlaceholderCard icon={Trophy} title="Hasil Lomba" message="Hasil lomba akan dipublikasikan pada hari race atau maksimal 24 jam setelah event selesai." />
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
