import { useState, useEffect, useCallback } from 'react'
import {
  Trophy,
  Medal,
  Clock,
  Zap,
  Search,
  Plus,
  Upload,
  RefreshCw,
  Edit2,
  Trash2,
  CheckCircle,
  AlertCircle,
  FileText,
  Camera,
  X,
  Filter,
  Users,
  Download
} from 'lucide-react'
import resultService from '../../services/resultService.js'

const CATEGORIES = ['ALL', '10K', '25K', '45K', '85K']
const STATUSES = ['ALL', 'FINISHED', 'DNF', 'DNS']

export default function ResultManagementPage() {
  const [eventId] = useState(1) // Mountain Trail Challenge 2025
  const [category, setCategory] = useState('ALL')
  const [status, setStatus] = useState('ALL')
  const [search, setSearch] = useState('')
  const [results, setResults] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [notification, setNotification] = useState(null)

  // Modals state
  const [recordModalOpen, setRecordModalOpen] = useState(false)
  const [editingResult, setEditingResult] = useState(null)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [photoModalOpen, setPhotoModalOpen] = useState(false)

  // Manual Form State
  const [formData, setFormData] = useState({
    bibNumber: '',
    fullName: '',
    categoryName: '10K',
    distance: 10.0,
    gunTime: '00:00:00',
    chipTime: '00:00:00',
    pace: '5:00/km',
    status: 'FINISHED',
    rank: '',
    categoryRank: ''
  })

  // Import State
  const [importText, setImportText] = useState('')

  // Photo Upload State
  const [photoForm, setPhotoForm] = useState({
    url: '',
    caption: '',
    photographer: 'Official Timing Media',
    bibTags: ''
  })

  const showNotification = (type, message) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 4000)
  }

  // Load Stats
  const loadStats = useCallback(async () => {
    try {
      const res = await resultService.getStats(eventId)
      if (res?.data?.stats) {
        setStats(res.data.stats)
      }
    } catch (err) {
      console.error('Failed to load stats:', err)
    }
  }, [eventId])

  // Load Leaderboard
  const loadLeaderboard = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        category: category !== 'ALL' ? category : undefined,
        status: status !== 'ALL' ? status : undefined,
        search: search.trim() || undefined,
        limit: 100
      }
      const res = await resultService.getLeaderboard(eventId, params)
      setResults(res?.data?.results || [])
    } catch (err) {
      console.error('Failed to load leaderboard:', err)
      showNotification('error', 'Gagal memuat hasil lomba.')
    } finally {
      setLoading(false)
    }
  }, [eventId, category, status, search])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadLeaderboard()
    }, 300)
    return () => clearTimeout(timer)
  }, [loadLeaderboard])

  // Open Create / Edit Modal
  const handleOpenRecordModal = (item = null) => {
    if (item) {
      setEditingResult(item)
      setFormData({
        bibNumber: item.bibNumber,
        fullName: item.fullName,
        categoryName: item.categoryName,
        distance: item.distance,
        gunTime: item.gunTime,
        chipTime: item.chipTime,
        pace: item.pace,
        status: item.status,
        rank: item.rank || '',
        categoryRank: item.categoryRank || ''
      })
    } else {
      setEditingResult(null)
      setFormData({
        bibNumber: '',
        fullName: '',
        categoryName: '10K',
        distance: 10.0,
        gunTime: '00:55:00',
        chipTime: '00:54:15',
        pace: '5:25/km',
        status: 'FINISHED',
        rank: '',
        categoryRank: ''
      })
    }
    setRecordModalOpen(true)
  }

  // Save or Update Single Result
  const handleSaveResult = async (e) => {
    e.preventDefault()
    setActionLoading(true)
    try {
      const payload = {
        ...formData,
        eventId,
        distance: parseFloat(formData.distance),
        rank: formData.rank ? parseInt(formData.rank) : null,
        categoryRank: formData.categoryRank ? parseInt(formData.categoryRank) : null
      }

      if (editingResult) {
        await resultService.updateResult(editingResult.id, payload)
        showNotification('success', `Hasil ${formData.fullName} (BIB ${formData.bibNumber}) berhasil diperbarui!`)
      } else {
        await resultService.recordResult(payload)
        showNotification('success', `Hasil baru untuk ${formData.fullName} (BIB ${formData.bibNumber}) berhasil dicatat!`)
      }

      setRecordModalOpen(false)
      loadLeaderboard()
      loadStats()
    } catch (err) {
      console.error('Save result error:', err)
      showNotification('error', err.response?.data?.message || 'Gagal menyimpan hasil lomba.')
    } finally {
      setActionLoading(false)
    }
  }

  // Delete Result
  const handleDeleteResult = async (item) => {
    if (!window.confirm(`Hapus catatan hasil untuk ${item.fullName} (BIB ${item.bibNumber})?`)) {
      return
    }
    setActionLoading(true)
    try {
      await resultService.deleteResult(item.id)
      showNotification('success', `Hasil BIB ${item.bibNumber} berhasil dihapus.`)
      loadLeaderboard()
      loadStats()
    } catch (err) {
      console.error('Delete result error:', err)
      showNotification('error', 'Gagal menghapus hasil.')
    } finally {
      setActionLoading(false)
    }
  }

  // Recalculate Ranks & Stats
  const handleRecalculate = async () => {
    setActionLoading(true)
    try {
      const res = await resultService.recalculateRanks(eventId)
      showNotification('success', 'Peringkat & statistik waktu berhasil dihitung ulang secara otomatis!')
      loadLeaderboard()
      loadStats()
    } catch (err) {
      console.error('Recalculate error:', err)
      showNotification('error', 'Gagal menghitung ulang peringkat.')
    } finally {
      setActionLoading(false)
    }
  }

  // Bulk Import
  const handleImportResults = async (e) => {
    e.preventDefault()
    setActionLoading(true)
    try {
      let parsed
      try {
        parsed = JSON.parse(importText)
      } catch (err) {
        throw new Error('Format JSON tidak valid. Pastikan format array JSON sesuai contoh.')
      }

      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('Data import harus berupa array non-kosong.')
      }

      const res = await resultService.importResults(parsed)
      showNotification('success', `Berhasil mengimpor ${res?.data?.count || parsed.length} catatan waktu resmi!`)
      setImportModalOpen(false)
      setImportText('')
      loadLeaderboard()
      loadStats()
    } catch (err) {
      console.error('Import error:', err)
      showNotification('error', err.message || 'Gagal mengimpor hasil.')
    } finally {
      setActionLoading(false)
    }
  }

  // Upload Photo
  const handleUploadPhoto = async (e) => {
    e.preventDefault()
    setActionLoading(true)
    try {
      await resultService.uploadPhotos([
        {
          eventId,
          url: photoForm.url,
          caption: photoForm.caption,
          photographer: photoForm.photographer,
          bibTags: photoForm.bibTags,
          isPublic: true
        }
      ])
      showNotification('success', `Foto berhasil diunggah dan ditandai ke BIB: ${photoForm.bibTags || 'Umum'}!`)
      setPhotoModalOpen(false)
      setPhotoForm({ url: '', caption: '', photographer: 'Official Timing Media', bibTags: '' })
    } catch (err) {
      console.error('Photo upload error:', err)
      showNotification('error', 'Gagal mengunggah foto.')
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-xl border animate-in slide-in-from-top-2 text-sm font-semibold ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle className="h-5 w-5 text-emerald-600" />
          ) : (
            <AlertCircle className="h-5 w-5 text-rose-600" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Header & Quick Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 uppercase tracking-widest mb-1">
            <Trophy className="h-4 w-4" /> Timing & Race Results Management
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Manajemen Hasil & Leaderboard
          </h1>
          <p className="text-sm text-gray-500">
            Event #1: Mountain Trail Challenge 2025 • Catat waktu chip, peringkat resmi, dan sertifikat pelari.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleRecalculate}
            disabled={actionLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs sm:text-sm font-semibold shadow-sm transition-all"
            title="Hitung ulang peringkat berdasarkan chip time"
          >
            <RefreshCw className={`h-4 w-4 text-emerald-600 ${actionLoading ? 'animate-spin' : ''}`} />
            <span>Hitung Ulang Rank</span>
          </button>

          <button
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs sm:text-sm font-semibold shadow-sm transition-all"
          >
            <Upload className="h-4 w-4" />
            <span>Import Timing (JSON)</span>
          </button>

          <button
            onClick={() => setPhotoModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs sm:text-sm font-semibold shadow-sm transition-all"
          >
            <Camera className="h-4 w-4" />
            <span>Upload Foto & Tag BIB</span>
          </button>

          <button
            onClick={() => handleOpenRecordModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-md shadow-emerald-600/20 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>Catat Waktu Manual</span>
          </button>
        </div>
      </div>

      {/* Stats Cards Overview */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between text-gray-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Finishers</span>
              <Trophy className="h-5 w-5 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-gray-900">{stats.totalFinishers}</div>
            <div className="text-xs text-gray-400 mt-1">
              {stats.maleFinishers} Putra • {stats.femaleFinishers} Putri
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between text-gray-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Waktu Tercepat</span>
              <Clock className="h-5 w-5 text-emerald-500" />
            </div>
            <div className="text-2xl font-black font-mono text-emerald-700">
              {stats.fastestTime || '-'}
            </div>
            <div className="text-xs text-gray-400 mt-1">Pemenang podium 1</div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between text-gray-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Rata-Rata Waktu</span>
              <Zap className="h-5 w-5 text-teal-500" />
            </div>
            <div className="text-2xl font-black font-mono text-teal-700">
              {stats.avgFinishTime || '-'}
            </div>
            <div className="text-xs text-gray-400 mt-1">Semua kategori finisher</div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between text-gray-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">DNF / DNS</span>
              <AlertCircle className="h-5 w-5 text-rose-500" />
            </div>
            <div className="text-2xl font-black text-rose-600">
              {stats.totalDNF + stats.totalDNS}
            </div>
            <div className="text-xs text-gray-400 mt-1">
              {stats.totalDNF} DNF • {stats.totalDNS} DNS
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto w-full lg:w-auto pb-1">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mr-1 hidden sm:inline">
              Kategori:
            </span>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                  category === cat
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {cat === 'ALL' ? 'Semua Kategori' : cat}
              </button>
            ))}
          </div>

          {/* Status & Search */}
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter status hasil lomba admin"
              className="w-full sm:w-auto px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st === 'ALL' ? 'Semua Status' : st}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Cari Nama atau BIB..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="py-20 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-3" />
            <p className="text-gray-500 text-xs font-medium">Memuat data hasil waktu...</p>
          </div>
        ) : results.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <Trophy className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-semibold text-gray-600">Tidak ada data hasil ditemukan</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4 sm:px-6">Posisi</th>
                  <th className="py-3.5 px-4 sm:px-6">BIB</th>
                  <th className="py-3.5 px-4 sm:px-6">Nama Pelari</th>
                  <th className="py-3.5 px-4 sm:px-6">Kategori</th>
                  <th className="py-3.5 px-4 sm:px-6">Chip Time</th>
                  <th className="py-3.5 px-4 sm:px-6">Gun Time</th>
                  <th className="py-3.5 px-4 sm:px-6">Pace</th>
                  <th className="py-3.5 px-4 sm:px-6 text-center">Cat / Gen Rank</th>
                  <th className="py-3.5 px-4 sm:px-6 text-center">Status</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {results.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3.5 px-4 sm:px-6 font-bold whitespace-nowrap">
                      {r.status === 'FINISHED' ? (
                        <span className="font-extrabold text-gray-900">#{r.rank}</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-xs text-emerald-800 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                        {r.bibNumber}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 font-semibold text-gray-900 whitespace-nowrap">
                      {r.fullName}
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-700">
                        {r.categoryName} ({r.distance} km)
                      </span>
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-emerald-700 whitespace-nowrap">
                      {r.chipTime}
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 font-mono text-xs text-gray-500 whitespace-nowrap">
                      {r.gunTime}
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 font-mono text-xs text-gray-700 whitespace-nowrap">
                      {r.pace}
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 text-center text-xs whitespace-nowrap">
                      {r.status === 'FINISHED' ? (
                        <span>
                          Cat: <strong>#{r.categoryRank || '-'}</strong> | Gen: <strong>#{r.genderRank || '-'}</strong>
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 text-center whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          r.status === 'FINISHED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : r.status === 'DNF'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenRecordModal(r)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                          title="Edit Hasil"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteResult(r)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                          title="Hapus Hasil"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Record / Edit Result Modal ─────────────────────────────────────── */}
      {recordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-8 relative border border-gray-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setRecordModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-xl font-bold text-gray-900 mb-1">
              {editingResult ? 'Edit Catatan Waktu Pelari' : 'Catat Waktu Pelari Baru'}
            </h3>
            <p className="text-xs text-gray-500 mb-6">
              Masukkan nomor BIB dan rincian waktu hasil perlombaan
            </p>

            <form onSubmit={handleSaveResult} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Nomor BIB *</label>
                  <input
                    type="text"
                    required
                    value={formData.bibNumber}
                    onChange={(e) => setFormData({ ...formData, bibNumber: e.target.value })}
                    className="w-full px-3.5 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-emerald-500"
                    placeholder="misal: 1001"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Kategori *</label>
                  <select
                    value={formData.categoryName}
                    onChange={(e) => {
                      const cat = e.target.value
                      const distMap = { '10K': 10.0, '25K': 25.0, '45K': 45.0, '85K': 85.0 }
                      setFormData({ ...formData, categoryName: cat, distance: distMap[cat] || 10.0 })
                    }}
                    className="w-full px-3.5 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="10K">10K (10 km)</option>
                    <option value="25K">25K (25 km)</option>
                    <option value="45K">45K (45 km)</option>
                    <option value="85K">85K (85 km)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Nama Lengkap Pelari *</label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-3.5 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500"
                  placeholder="misal: Budi Santoso"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Chip Time (Net) *</label>
                  <input
                    type="text"
                    required
                    value={formData.chipTime}
                    onChange={(e) => setFormData({ ...formData, chipTime: e.target.value })}
                    className="w-full px-3.5 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-emerald-500"
                    placeholder="00:51:30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Gun Time (Gross) *</label>
                  <input
                    type="text"
                    required
                    value={formData.gunTime}
                    onChange={(e) => setFormData({ ...formData, gunTime: e.target.value })}
                    className="w-full px-3.5 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-emerald-500"
                    placeholder="00:52:15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Pace *</label>
                  <input
                    type="text"
                    required
                    value={formData.pace}
                    onChange={(e) => setFormData({ ...formData, pace: e.target.value })}
                    className="w-full px-3.5 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-emerald-500"
                    placeholder="5:09/km"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Status Lomba *</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3.5 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="FINISHED">FINISHED</option>
                    <option value="DNF">DNF (Did Not Finish)</option>
                    <option value="DNS">DNS (Did Not Start)</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t">
                <button
                  type="button"
                  onClick={() => setRecordModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20"
                >
                  {editingResult ? 'Simpan Perubahan' : 'Catat Hasil'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Bulk Import Modal ──────────────────────────────────────────────── */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 relative border border-gray-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setImportModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Import Bulk Hasil Waktu</h3>
                <p className="text-xs text-gray-500">
                  Tempel array JSON hasil timing dari chip RFID atau sistem timing eksternal
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const sample = [
                    {
                      eventId: 1,
                      bibNumber: '1007',
                      userId: 15,
                      fullName: 'Rizky Ramadhan',
                      categoryName: '10K',
                      gunTime: '00:56:10',
                      chipTime: '00:55:20',
                      pace: '5:32/km',
                      distance: 10.0,
                      status: 'FINISHED'
                    }
                  ]
                  setImportText(JSON.stringify(sample, null, 2))
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200"
              >
                Isi Contoh JSON
              </button>
            </div>

            <form onSubmit={handleImportResults} className="space-y-4">
              <textarea
                rows={10}
                required
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='[
  {
    "eventId": 1,
    "bibNumber": "1001",
    "userId": 2,
    "fullName": "Budi Santoso",
    "categoryName": "10K",
    "gunTime": "00:52:15",
    "chipTime": "00:51:30",
    "pace": "5:09/km",
    "distance": 10.0,
    "status": "FINISHED"
  }
]'
                className="w-full p-3 font-mono text-xs border rounded-xl focus:ring-2 focus:ring-emerald-500"
              />

              <div className="pt-2 flex items-center justify-end gap-3 border-t">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20"
                >
                  Proses Import
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Photo Upload & BIB Tagging Modal ───────────────────────────────── */}
      {photoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 sm:p-8 relative border border-gray-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setPhotoModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-xl font-bold text-gray-900 mb-1">Unggah Foto & Tandai BIB</h3>
            <p className="text-xs text-gray-500 mb-6">
              Tambahkan foto dokumentasi event dan tandai nomor BIB pelari
            </p>

            <form onSubmit={handleUploadPhoto} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">URL Foto *</label>
                <input
                  type="url"
                  required
                  value={photoForm.url}
                  onChange={(e) => setPhotoForm({ ...photoForm, url: e.target.value })}
                  className="w-full px-3.5 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500"
                  placeholder="https://images.unsplash.com/..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Keterangan / Caption</label>
                <input
                  type="text"
                  value={photoForm.caption}
                  onChange={(e) => setPhotoForm({ ...photoForm, caption: e.target.value })}
                  className="w-full px-3.5 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500"
                  placeholder="misal: Pelari melewati pos air KM 15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Nomor BIB Pelari (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={photoForm.bibTags}
                  onChange={(e) => setPhotoForm({ ...photoForm, bibTags: e.target.value })}
                  className="w-full px-3.5 py-2 border rounded-xl text-sm font-mono focus:ring-2 focus:ring-emerald-500"
                  placeholder="misal: 1001, 1002, 2001"
                />
                <p className="text-[11px] text-gray-400 mt-1">
                  Pelari dengan nomor BIB ini akan otomatis dapat melihat foto ini di halaman hasil.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Fotografer</label>
                <input
                  type="text"
                  value={photoForm.photographer}
                  onChange={(e) => setPhotoForm({ ...photoForm, photographer: e.target.value })}
                  className="w-full px-3.5 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500"
                  placeholder="misal: Trail Media Indonesia"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t">
                <button
                  type="button"
                  onClick={() => setPhotoModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20"
                >
                  Simpan Foto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
