import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, Download, Eye, CheckCircle, X, ChevronLeft, ChevronRight, Loader2, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  adminGetRegistrations,
  adminUpdateStatus,
  adminExportCSV,
  getEvents
} from '../../services/registrationService.js'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import { formatIDR } from '../../utils/currency.js'
import toast from 'react-hot-toast'

const PAGE_SIZE = 10

export default function RegistrationsPage() {
  const queryClient = useQueryClient()
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const debounceTimer = useRef(null)
  const [filterEvent, setFilterEvent] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPayment, setFilterPayment] = useState('')
  const [page, setPage] = useState(1)
  const [exporting, setExporting] = useState(false)

  const handleSearchChange = (e) => {
    const val = e.target.value
    setSearchInput(val)
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(val)
      setPage(1)
    }, 400)
  }

  const params = {
    search: debouncedSearch || undefined,
    eventId: filterEvent || undefined,
    status: filterStatus || undefined,
    paymentStatus: filterPayment || undefined,
    page,
    limit: PAGE_SIZE
  }

  const { data, isLoading } = useQuery({
    queryKey: ['adminRegistrations', params],
    queryFn: () => adminGetRegistrations(params),
    retry: false
  })

  const { data: eventsData } = useQuery({
    queryKey: ['events', {}],
    queryFn: () => getEvents({}),
    retry: false
  })

  const registrations = data?.data?.registrations || data?.data || []
  const pagination = data?.data?.pagination || {}
  const total = pagination.total || registrations.length
  const totalPages = pagination.totalPages || Math.ceil(total / PAGE_SIZE) || 1

  const events = eventsData?.data?.events || eventsData?.data || []

  const totalReg = total
  const paidCount = registrations.filter((r) => r.payment?.status === 'PAID').length
  const pendingCount = registrations.filter((r) => ['PENDING', 'WAITING'].includes(r.payment?.status)).length
  const cancelledCount = registrations.filter((r) => r.status === 'CANCELLED').length

  const updateMutation = useMutation({
    mutationFn: ({ id, status }) => adminUpdateStatus(id, status),
    onSuccess: () => {
      toast.success('Status berhasil diperbarui')
      queryClient.invalidateQueries({ queryKey: ['adminRegistrations'] })
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Gagal memperbarui status')
  })

  const handleExport = async () => {
    setExporting(true)
    try {
      const blob = await adminExportCSV({
        eventId: filterEvent || undefined,
        status: filterStatus || undefined
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `registrations-${Date.now()}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Gagal mengekspor data')
    } finally {
      setExporting(false)
    }
  }

  const statCards = [
    { label: 'Total Registrasi', value: totalReg, color: 'bg-blue-50 text-blue-600' },
    { label: 'Lunas', value: paidCount, color: 'bg-green-50 text-green-600' },
    { label: 'Menunggu Pembayaran', value: pendingCount, color: 'bg-yellow-50 text-yellow-600' },
    { label: 'Dibatalkan', value: cancelledCount, color: 'bg-red-50 text-red-600' }
  ]

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Manajemen Registrasi</h1>
          <p className="text-gray-500 text-sm mt-1">Kelola semua pendaftaran peserta lomba</p>
        </div>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium text-sm disabled:opacity-50"
        >
          {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Export CSV
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map(({ label, value, color }) => (
          <div key={label} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
            <p className={`text-2xl font-extrabold ${color.split(' ')[1]}`}>{value}</p>
            <p className="text-sm text-gray-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-100 rounded-xl p-4 mb-6 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Cari nama, email, kode..."
              value={searchInput}
              onChange={handleSearchChange}
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
            />
          </div>

          <select
            value={filterEvent}
            onChange={(e) => { setFilterEvent(e.target.value); setPage(1) }}
            className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Semua Event</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => { setFilterStatus(e.target.value); setPage(1) }}
            className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Semua Status</option>
            <option value="PENDING">Menunggu</option>
            <option value="WAITING_PAYMENT">Menunggu Pembayaran</option>
            <option value="CONFIRMED">Terkonfirmasi</option>
            <option value="CANCELLED">Dibatalkan</option>
            <option value="WAITLIST">Waitlist</option>
          </select>

          <select
            value={filterPayment}
            onChange={(e) => { setFilterPayment(e.target.value); setPage(1) }}
            className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Semua Pembayaran</option>
            <option value="PENDING">Menunggu</option>
            <option value="WAITING">Diproses</option>
            <option value="PAID">Lunas</option>
            <option value="FAILED">Gagal</option>
            <option value="EXPIRED">Kedaluwarsa</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-primary-600" />
            <span className="ml-2 text-gray-500">Memuat data...</span>
          </div>
        ) : registrations.length === 0 ? (
          <div className="text-center py-16">
            <Users className="h-12 w-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500">Tidak ada data registrasi ditemukan</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Kode REG</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Peserta</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Event</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Kategori</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Jumlah</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Tgl Daftar</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Bayar</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {registrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-gray-700">{reg.registrationCode}</span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{reg.fullName}</p>
                      <p className="text-xs text-gray-400">{reg.email}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-700 text-xs">{reg.event?.name}</td>
                    <td className="px-4 py-3 text-gray-700 text-xs">{reg.category?.name}</td>
                    <td className="px-4 py-3 text-gray-800 font-medium text-xs">
                      {reg.amount ? formatIDR(reg.amount) : (reg.payment?.amount ? formatIDR(reg.payment.amount) : '-')}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {reg.createdAt ? new Date(reg.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={reg.status} type="registration" />
                    </td>
                    <td className="px-4 py-3">
                      {reg.payment && <StatusBadge status={reg.payment.status} type="payment" />}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/admin/registrations/${reg.id}`}
                          className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded"
                          title="Lihat detail"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        {reg.status !== 'CONFIRMED' && reg.status !== 'CANCELLED' && (
                          <button
                            onClick={() => updateMutation.mutate({ id: reg.id, status: 'CONFIRMED' })}
                            className="p-1.5 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded"
                            title="Konfirmasi"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        {reg.status !== 'CANCELLED' && (
                          <button
                            onClick={() => updateMutation.mutate({ id: reg.id, status: 'CANCELLED' })}
                            className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                            title="Batalkan"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              Halaman {page} dari {totalPages} ({total} data)
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-2 rounded border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
