import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { CheckCircle, Copy, Share2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { getMyRegistrations } from '../../services/registrationService.js'
import { formatIDR } from '../../utils/currency.js'
import { formatDateShort } from '../../utils/date.js'

export default function RegistrationSuccessPage() {
  const { code } = useParams()
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)

  const { data } = useQuery({
    queryKey: ['myRegistrations'],
    queryFn: getMyRegistrations,
    retry: false
  })

  const registrations = data?.data?.registrations || data?.data || data || []
  const registration = Array.isArray(registrations)
    ? registrations.find((r) => r.registrationCode === code || String(r.id) === String(code))
    : null

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
    }
  }

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Registrasi Race Berhasil!',
        text: `Kode registrasi saya: ${code}`,
        url: window.location.href
      })
    } else {
      handleCopy()
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-16">
      <div className="text-center mb-8">
        <div className="animate-bounce inline-block mb-4">
          <CheckCircle className="h-20 w-20 text-green-500 mx-auto" />
        </div>
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Pendaftaran Berhasil!</h1>
        <p className="text-gray-500">Simpan kode registrasi kamu di bawah ini.</p>
      </div>

      {/* Registration code */}
      <div className="bg-primary-50 border-2 border-primary-200 rounded-xl p-6 text-center mb-6">
        <p className="text-sm text-primary-600 font-semibold mb-2">Kode Registrasi</p>
        <p className="text-3xl font-mono font-extrabold text-primary-800 tracking-wider">{code}</p>
        <div className="flex gap-3 justify-center mt-4">
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-primary-200 rounded-lg text-sm text-primary-700 hover:bg-primary-100 transition-colors"
          >
            <Copy className="h-4 w-4" />
            {copied ? 'Tersalin!' : 'Salin'}
          </button>
          <button
            onClick={handleShare}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-primary-200 rounded-lg text-sm text-primary-700 hover:bg-primary-100 transition-colors"
          >
            <Share2 className="h-4 w-4" />
            Bagikan
          </button>
        </div>
      </div>

      {/* Summary */}
      {registration && (
        <div className="bg-white border border-gray-100 rounded-xl p-5 mb-6 shadow-sm">
          <h2 className="font-bold text-gray-800 mb-3">Ringkasan Pendaftaran</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-500">Event</dt>
              <dd className="font-medium text-gray-900 text-right max-w-xs">{registration.event?.name || '-'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Kategori</dt>
              <dd className="font-medium text-gray-900">{registration.category?.name || '-'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-500">Nama</dt>
              <dd className="font-medium text-gray-900">{registration.fullName || '-'}</dd>
            </div>
            {registration.amount && (
              <div className="flex justify-between">
                <dt className="text-gray-500">Total Pembayaran</dt>
                <dd className="font-semibold text-primary-600">{formatIDR(registration.amount)}</dd>
              </div>
            )}
            {registration.createdAt && (
              <div className="flex justify-between">
                <dt className="text-gray-500">Tanggal Daftar</dt>
                <dd className="font-medium text-gray-900">{formatDateShort(registration.createdAt)}</dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Next steps */}
      <div className="bg-gray-50 rounded-xl p-5 mb-6">
        <h2 className="font-bold text-gray-800 mb-3">Langkah Selanjutnya</h2>
        <ol className="space-y-3 text-sm text-gray-600">
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold">1</span>
            <span>Simpan kode registrasi kamu dengan aman</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold">2</span>
            <span>Lakukan pembayaran jika belum selesai</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold">3</span>
            <span>Ambil Race Pack beberapa hari sebelum hari H di lokasi yang ditentukan</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold">4</span>
            <span>Selamat berlomba! 🏃‍♂️</span>
          </li>
        </ol>
      </div>

      <Link
        to="/dashboard"
        className="block w-full text-center bg-primary-600 text-white py-3 px-4 rounded-lg hover:bg-primary-700 font-semibold transition-colors"
      >
        Lihat Detail Registrasi
      </Link>
    </div>
  )
}
