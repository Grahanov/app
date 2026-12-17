import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Calendar,
  MapPin,
  CreditCard,
  User,
  ShieldAlert,
  Loader2,
  CheckCircle,
  FileText,
  Package,
  Clock
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getMyRegistrationById,
  cancelRegistration,
  initiatePayment
} from '../../services/registrationService.js'
import {
  getBookingByRegistration,
  getCollectionSlots,
  bookCollectionSlot
} from '../../services/racepackService.js'
import { getBIBByRegistration } from '../../services/bibService.js'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import { formatIDR } from '../../utils/currency.js'
import { loadMidtransSnap } from '../../utils/midtrans.js'
import { formatDate } from '../../utils/date.js'

export default function RegistrationDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [paying, setPaying] = useState(false)

  const { data, isLoading, error } = useQuery({
    queryKey: ['myRegistration', id],
    queryFn: () => getMyRegistrationById(id),
    enabled: !!id
  })

  const cancelMutation = useMutation({
    mutationFn: () => cancelRegistration(id),
    onSuccess: () => {
      toast.success('Pendaftaran berhasil dibatalkan')
      queryClient.invalidateQueries({ queryKey: ['myRegistration', id] })
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal membatalkan pendaftaran')
    }
  })

  const registration = data?.data?.registration || data?.data || data

  // Race Pack Booking Query
  const { data: racepackData, refetch: refetchRacepack } = useQuery({
    queryKey: ['myRacepackBooking', registration?.id],
    queryFn: () => getBookingByRegistration(registration?.id),
    enabled: !!registration?.id && registration?.status === 'CONFIRMED'
  })
  const rpBooking = racepackData?.data?.booking || null

  // Available Collection Slots
  const { data: slotsData } = useQuery({
    queryKey: ['availableRacepackSlots', registration?.eventId],
    queryFn: () => getCollectionSlots(registration?.eventId || 1),
    enabled: !!registration?.id && !rpBooking && registration?.status === 'CONFIRMED'
  })
  const availableSlots = slotsData?.data?.slots || []

  // Assigned BIB Query
  const { data: bibData } = useQuery({
    queryKey: ['myBibAssignment', registration?.id],
    queryFn: () => getBIBByRegistration(registration?.id),
    enabled: !!registration?.id
  })
  const bibNo = bibData?.data?.assignment?.bibNumber?.bibNo || registration?.bibNumber || null

  const bookSlotMutation = useMutation({
    mutationFn: (slotId) => bookCollectionSlot({ slotId, registrationId: registration.id }),
    onSuccess: () => {
      toast.success('Jadwal pengambilan race pack berhasil dipilih!')
      refetchRacepack()
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal memilih slot')
    }
  })

  const handlePay = async () => {
    if (!registration?.id) return
    setPaying(true)
    try {
      const payRes = await initiatePayment(registration.id)
      const payData = payRes?.data || payRes
      const snapToken = payData?.token

      if (!snapToken) {
        toast.error('Gagal mendapatkan sesi pembayaran Midtrans')
        return
      }

      await loadMidtransSnap()

      if (window.snap) {
        window.snap.pay(snapToken, {
          onSuccess: () => {
            toast.success('Pembayaran berhasil!')
            queryClient.invalidateQueries({ queryKey: ['myRegistration', id] })
            navigate(`/registration/success/${registration.registrationCode || registration.id}`)
          },
          onPending: () => {
            toast('Menunggu penyelesaian pembayaran', { icon: '⏳' })
            queryClient.invalidateQueries({ queryKey: ['myRegistration', id] })
          },
          onError: () => {
            toast.error('Pembayaran gagal')
          },
          onClose: () => {
            queryClient.invalidateQueries({ queryKey: ['myRegistration', id] })
          }
        })
      } else {
        toast.error('Payment gateway tidak dapat dimuat')
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Gagal memproses pembayaran')
    } finally {
      setPaying(false)
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 flex flex-col items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary-600 animate-spin mb-4" />
        <p className="text-gray-500 text-sm">Memuat detail pendaftaran...</p>
      </div>
    )
  }

  if (error || !registration || !registration.id) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <ShieldAlert className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h1 className="text-2xl font-extrabold text-gray-900 mb-2">Pendaftaran Tidak Ditemukan</h1>
        <p className="text-gray-500 mb-6">Data pendaftaran tidak ditemukan atau Anda tidak memiliki akses.</p>
        <Link
          to="/dashboard"
          className="inline-flex items-center text-primary-600 hover:text-primary-700 font-semibold text-sm"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Kembali ke Dashboard
        </Link>
      </div>
    )
  }

  const isUnpaid = registration.status === 'WAITING_PAYMENT' || registration.payment?.status === 'PENDING' || registration.payment?.status === 'WAITING'
  const canCancel = registration.status !== 'CANCELLED' && registration.payment?.status !== 'PAID'

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Back button */}
      <Link
        to="/dashboard"
        className="inline-flex items-center text-gray-500 hover:text-gray-700 text-sm mb-6 transition-colors"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Kembali ke Dashboard
      </Link>

      {/* Header Banner */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="font-mono text-sm bg-gray-100 text-gray-800 px-3 py-1 rounded-md font-bold">
                {registration.registrationCode}
              </span>
              <StatusBadge status={registration.status} type="registration" />
              {registration.payment && (
                <StatusBadge status={registration.payment.status} type="payment" />
              )}
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900">
              {registration.event?.name || 'Detail Pendaftaran Event'}
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Kategori: <span className="font-semibold text-gray-800">{registration.category?.name}</span> ({registration.category?.distance} km)
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isUnpaid && (
              <button
                type="button"
                onClick={handlePay}
                disabled={paying}
                className="bg-primary-600 text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-primary-700 transition-colors text-sm flex items-center justify-center disabled:opacity-60 shadow-sm"
              >
                {paying ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4 mr-2" />
                    Bayar Sekarang
                  </>
                )}
              </button>
            )}

            {canCancel && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Yakin ingin membatalkan pendaftaran ini?')) {
                    cancelMutation.mutate()
                  }
                }}
                disabled={cancelMutation.isPending}
                className="text-red-600 border border-red-200 hover:bg-red-50 px-4 py-2.5 rounded-lg font-medium text-sm transition-colors"
              >
                Batalkan
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column (2 cols): Event & Participant Info */}
        <div className="md:col-span-2 space-y-6">
          {/* Event Information */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center">
              <Calendar className="h-4 w-4 text-primary-600 mr-2" />
              Informasi Event
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500 text-xs">Nama Event</p>
                <p className="font-medium text-gray-800">{registration.event?.name}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Tanggal Pelaksanaan</p>
                <p className="font-medium text-gray-800">
                  {registration.event?.eventDate ? formatDate(registration.event.eventDate) : '-'}
                </p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Lokasi</p>
                <p className="font-medium text-gray-800 flex items-center mt-0.5">
                  <MapPin className="h-3.5 w-3.5 text-gray-400 mr-1" />
                  {registration.event?.location || '-'}
                </p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Nomor BIB</p>
                <p className="font-bold text-primary-600">
                  {bibNo ? `#${bibNo}` : 'Belum Ditugaskan'}
                </p>
              </div>
            </div>
          </div>

          {/* Participant Information */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center">
              <User className="h-4 w-4 text-primary-600 mr-2" />
              Data Diri Peserta
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500 text-xs">Nama Lengkap</p>
                <p className="font-medium text-gray-800">{registration.fullName}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Email</p>
                <p className="font-medium text-gray-800">{registration.email}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">No. Telepon / WhatsApp</p>
                <p className="font-medium text-gray-800">{registration.phone}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Jenis Kelamin</p>
                <p className="font-medium text-gray-800">
                  {registration.gender === 'MALE' ? 'Laki-laki' : 'Perempuan'}
                </p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Ukuran Jersey / Baju</p>
                <p className="font-medium text-gray-800">{registration.shirtSize || '-'}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Golongan Darah</p>
                <p className="font-medium text-gray-800">{registration.bloodType || '-'}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Kontak Darurat</p>
                <p className="font-medium text-gray-800">
                  {registration.emergencyName || '-'} ({registration.emergencyPhone || '-'}) - {registration.emergencyRelation || '-'}
                </p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Kewarganegaraan</p>
                <p className="font-medium text-gray-800">{registration.nationality || 'WNI'}</p>
              </div>
            </div>
          </div>

          {/* Race Pack Collection Status (for CONFIRMED registrations) */}
          {registration.status === 'CONFIRMED' && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-gray-900 flex items-center">
                  <Package className="h-4 w-4 text-primary-600 mr-2" />
                  Pengambilan Race Pack (RPC)
                </h2>
                {rpBooking?.status === 'COLLECTED' ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    Sudah Diambil
                  </span>
                ) : rpBooking ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                    Jadwal Terkonfirmasi
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                    Belum Pilih Jadwal
                  </span>
                )}
              </div>

              {rpBooking ? (
                <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 space-y-3 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-gray-500">Tanggal Pengambilan</p>
                      <p className="font-semibold text-gray-800">
                        {new Date(rpBooking.slot?.date).toLocaleDateString('id-ID', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric'
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Waktu / Sesi</p>
                      <p className="font-semibold text-gray-800 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-primary-600" />
                        {rpBooking.slot?.startTime} - {rpBooking.slot?.endTime} WIB
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-gray-500 text-xs">Lokasi Penyerahan</p>
                    <p className="font-medium text-gray-800 text-xs flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      {rpBooking.slot?.location}
                    </p>
                  </div>
                  {rpBooking.status === 'COLLECTED' && (
                    <div className="p-2.5 bg-emerald-50 rounded border border-emerald-200 text-xs text-emerald-900">
                      Diserahkan pada:{' '}
                      <span className="font-semibold">
                        {new Date(rpBooking.collectedAt || rpBooking.updatedAt).toLocaleString('id-ID')}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-gray-600">
                    Silakan pilih sesi jadwal pengambilan paket lomba Anda untuk menghindari antrean:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {availableSlots.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        disabled={bookSlotMutation.isPending}
                        onClick={() => bookSlotMutation.mutate(s.id)}
                        className="p-3 text-left rounded-lg border border-gray-200 hover:border-primary-500 hover:bg-primary-50/50 transition-colors"
                      >
                        <p className="font-semibold text-gray-900">
                          {new Date(s.date).toLocaleDateString('id-ID', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short'
                          })}
                        </p>
                        <p className="text-gray-600 mt-0.5">
                          {s.startTime} - {s.endTime} WIB
                        </p>
                        <p className="text-gray-400 text-[11px] truncate mt-0.5">{s.location.split(',')[0]}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column (1 col): Payment Summary */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center">
              <CreditCard className="h-4 w-4 text-primary-600 mr-2" />
              Rincian Pembayaran
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Harga Kategori</span>
                <span>{formatIDR(registration.amount + (registration.discount || 0))}</span>
              </div>

              {registration.discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Potongan Promo</span>
                  <span>-{formatIDR(registration.discount)}</span>
                </div>
              )}

              <div className="border-t border-gray-100 pt-3 flex justify-between font-bold text-base text-gray-900">
                <span>Total Biaya</span>
                <span className="text-primary-600">{formatIDR(registration.amount)}</span>
              </div>

              <div className="border-t border-gray-100 pt-3 space-y-2">
                <div className="flex justify-between items-center text-xs text-gray-500">
                  <span>Status Pembayaran</span>
                  <StatusBadge status={registration.payment?.status || 'PENDING'} type="payment" />
                </div>
                {registration.payment?.paidAt && (
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Waktu Pembayaran</span>
                    <span className="font-medium text-gray-800">
                      {formatDate(registration.payment.paidAt)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-primary-50 rounded-xl p-5 border border-primary-100">
            <h3 className="text-sm font-bold text-primary-900 mb-2 flex items-center">
              <FileText className="h-4 w-4 mr-1 text-primary-600" />
              Panduan Peserta
            </h3>
            <ul className="text-xs text-primary-800 space-y-1.5 list-disc list-inside">
              <li>Tunjukkan kode registrasi saat pengambilan Race Pack.</li>
              <li>Bawa kartu identitas resmi (KTP/Paspor) yang masih berlaku.</li>
              <li>Pastikan kondisi fisik prima sebelum hari perlombaan.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
