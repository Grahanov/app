import { useState } from 'react'
import {
  Package,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  QrCode,
  AlertCircle,
  Loader2,
  ChevronRight,
  Info,
  Shirt
} from 'lucide-react'
import toast from 'react-hot-toast'
import { bookCollectionSlot, cancelSlotBooking } from '../../services/racepackService.js'

export default function RacepackCard({
  registration,
  booking,
  availableSlots = [],
  bibNumber,
  onBookingUpdated
}) {
  const [selectedSlotId, setSelectedSlotId] = useState('')
  const [loading, setLoading] = useState(false)

  const isCollected = booking?.isCollected || booking?.status === 'COLLECTED'
  const isBooked = !!booking && !isCollected

  const handleBook = async () => {
    if (!selectedSlotId) {
      toast.error('Silakan pilih jadwal terlebih dahulu')
      return
    }

    setLoading(true)
    try {
      await bookCollectionSlot({
        slotId: parseInt(selectedSlotId),
        registrationId: registration.id,
        participantName: registration.fullName,
        participantEmail: registration.email,
        bibNumber: bibNumber || registration.bibNumber || 'TBD'
      })
      toast.success('Jadwal pengambilan race pack berhasil dipilih!')
      if (onBookingUpdated) onBookingUpdated()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Gagal memilih slot pengambilan')
    } finally {
      setLoading(false)
    }
  }

  const handleCancelBooking = async () => {
    if (!booking?.id) return
    if (!window.confirm('Yakin ingin membatalkan jadwal pengambilan ini?')) return

    setLoading(true)
    try {
      await cancelSlotBooking(booking.id)
      toast.success('Jadwal pengambilan dibatalkan')
      if (onBookingUpdated) onBookingUpdated()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Gagal membatalkan jadwal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 hover:shadow-md transition-shadow">
      {/* Event Header */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-100 flex-wrap gap-2">
        <div>
          <span className="font-mono text-xs font-bold text-primary-700 bg-primary-50 px-2.5 py-0.5 rounded">
            {registration.registrationCode}
          </span>
          <h3 className="font-bold text-gray-900 text-lg mt-1">{registration.event?.name}</h3>
          <p className="text-xs text-gray-500">Kategori: {registration.category?.name || 'Open'}</p>
        </div>

        {/* Status Badge */}
        <div>
          {isCollected ? (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-600" /> Sudah Diambil
            </span>
          ) : isBooked ? (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
              <Clock className="h-3.5 w-3.5 mr-1 text-amber-600" /> Jadwal Terpilih
            </span>
          ) : (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
              <AlertCircle className="h-3.5 w-3.5 mr-1 text-gray-500" /> Belum Diambil
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-5">
        {/* Left Side: Schedule & Booking */}
        <div className="space-y-4">
          <h4 className="text-sm font-bold text-gray-900 flex items-center">
            <Calendar className="h-4 w-4 text-primary-600 mr-2" />
            Jadwal Pengambilan (RPC)
          </h4>

          {isCollected ? (
            <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200 text-sm text-emerald-900 space-y-1">
              <div className="flex items-center font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 mr-2" /> Paket Lomba Berhasil Diterima
              </div>
              <p className="text-xs text-emerald-700">
                Terima kasih! Sampai jumpa di garis start. Pastikan nomor BIB dan timing chip terpasang dengan benar di baju lari Anda.
              </p>
            </div>
          ) : isBooked ? (
            <div className="bg-amber-50 rounded-xl p-4 border border-amber-200 text-sm text-amber-900 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-900">Slot Terkonfirmasi</span>
                <button
                  onClick={handleCancelBooking}
                  disabled={loading}
                  className="text-xs text-red-600 hover:text-red-800 underline font-medium"
                >
                  Ubah / Batalkan
                </button>
              </div>
              <div className="flex items-center text-xs text-amber-800">
                <Calendar className="h-3.5 w-3.5 mr-2 text-amber-600 flex-shrink-0" />
                <span>Tanggal: {booking.slot?.date ? new Date(booking.slot.date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '-'}</span>
              </div>
              <div className="flex items-center text-xs text-amber-800">
                <Clock className="h-3.5 w-3.5 mr-2 text-amber-600 flex-shrink-0" />
                <span>Jam: {booking.slot?.startTime || '-'} - {booking.slot?.endTime || '-'} WIB</span>
              </div>
              <div className="flex items-center text-xs text-amber-800">
                <MapPin className="h-3.5 w-3.5 mr-2 text-amber-600 flex-shrink-0" />
                <span>Lokasi: {booking.slot?.location || registration.event?.location || 'Venue Resmi Lomba'}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-gray-500">
                Silakan pilih jadwal pengambilan race pack yang sesuai dengan ketersediaan Anda:
              </p>
              {availableSlots.length > 0 ? (
                <div className="space-y-2">
                  <select
                    value={selectedSlotId}
                    onChange={(e) => setSelectedSlotId(e.target.value)}
                    className="w-full text-xs rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 py-2.5 px-3"
                  >
                    <option value="">-- Pilih Slot Waktu --</option>
                    {availableSlots.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {new Date(slot.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} • {slot.startTime} - {slot.endTime} WIB ({slot.location || 'Venue'}) - Sisa Kuota: {slot.capacity - (slot.bookedCount || 0)}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleBook}
                    disabled={!selectedSlotId || loading}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Pilih Jadwal Pengambilan'}
                  </button>
                </div>
              ) : (
                <div className="bg-gray-50 rounded-xl p-3 border border-gray-200 text-xs text-gray-500">
                  Jadwal slot pengambilan race pack belum dibuka oleh panitia untuk event ini. Harap cek secara berkala H-7 perlombaan.
                </div>
              )}
            </div>
          )}

          {/* Package Contents Checklist */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <h5 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-2 flex items-center">
              <Package className="h-3.5 w-3.5 text-primary-600 mr-1.5" />
              Isi Paket Lomba (Race Pack)
            </h5>
            <ul className="text-xs text-gray-600 space-y-1.5">
              <li className="flex items-center text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 mr-2 text-emerald-500 flex-shrink-0" />
                Nomor BIB Resmi + RFID Timing Tag (B-Tag)
              </li>
              <li className="flex items-center text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 mr-2 text-emerald-500 flex-shrink-0" />
                Jersey Resmi Lomba (Ukuran: <strong className="ml-1 font-semibold">{registration.shirtSize || 'M'}</strong>)
              </li>
              <li className="flex items-center text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 mr-2 text-emerald-500 flex-shrink-0" />
                Drawstring Bag / Tas Perlombaan North Bandung Trail
              </li>
              <li className="flex items-center text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 mr-2 text-emerald-500 flex-shrink-0" />
                Refreshment & Suplemen Sponsor
              </li>
              <li className="flex items-center text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 mr-2 text-emerald-500 flex-shrink-0" />
                Buku Panduan Rute & Emergency Contact List
              </li>
            </ul>
          </div>
        </div>

        {/* Right Side: QR Code for Collection */}
        <div className="flex flex-col items-center justify-center p-5 bg-gray-50 rounded-xl border border-gray-100 text-center">
          <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-2">
            QR Code Pengambilan
          </h4>
          <p className="text-[11px] text-gray-500 mb-3 max-w-xs">
            Tunjukkan kode QR ini beserta KTP / ID Card asli kepada staf counter di venue perlombaan.
          </p>

          {/* QR Box */}
          <div className="p-3 bg-white rounded-xl shadow-sm border border-gray-200 inline-block mb-3">
            <div className="w-36 h-36 bg-gray-900 rounded-lg flex flex-col items-center justify-center text-white p-2">
              <QrCode className="h-20 w-20 text-white mb-1" />
              <span className="font-mono text-[10px] tracking-wider font-bold">
                {registration.registrationCode}
              </span>
            </div>
          </div>

          <div className="text-xs text-gray-600 font-mono">
            BIB: <strong className="text-gray-900">{bibNumber || registration.bibNumber || 'TBD'}</strong> • Atas Nama:{' '}
            <strong className="text-gray-900">{registration.fullName}</strong>
          </div>

          <div className="mt-3 flex items-start gap-1.5 text-[11px] text-gray-400 bg-white/60 p-2.5 rounded-lg border border-gray-200/60 max-w-xs text-left">
            <Info className="h-3.5 w-3.5 text-primary-500 flex-shrink-0 mt-0.5" />
            <span>Pengambilan dapat diwakilkan dengan membawa surat kuasa bertanda tangan & fotokopi KTP pendaftar.</span>
          </div>
        </div>
      </div>
    </div>
  )
}
