import { useState, useEffect, useCallback } from 'react'
import {
  Search,
  Trophy,
  Medal,
  Clock,
  Zap,
  Award,
  Image as ImageIcon,
  Download,
  Printer,
  X,
  Share2,
  AlertCircle,
  Users,
  ChevronRight,
  Sparkles,
  Calendar,
  MapPin
} from 'lucide-react'
import resultService from '../../services/resultService.js'

const CATEGORIES = ['ALL', '10K', '25K', '45K', '85K']
const STATUSES = ['ALL', 'FINISHED', 'DNF', 'DNS']

export default function ResultsPage() {
  const [eventId] = useState(1) // Mountain Trail Challenge 2025
  const [category, setCategory] = useState('ALL')
  const [status, setStatus] = useState('ALL')
  const [search, setSearch] = useState('')
  const [results, setResults] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Certificate Modal State
  const [selectedResult, setSelectedResult] = useState(null)
  const [certModalOpen, setCertModalOpen] = useState(false)
  const [certLoading, setCertLoading] = useState(false)
  const [certificateData, setCertificateData] = useState(null)

  // Photo Gallery Modal State
  const [photoModalOpen, setPhotoModalOpen] = useState(false)
  const [selectedBib, setSelectedBib] = useState(null)
  const [photos, setPhotos] = useState([])
  const [photosLoading, setPhotosLoading] = useState(false)

  // Fetch Stats
  const fetchStats = useCallback(async () => {
    try {
      const res = await resultService.getStats(eventId)
      if (res?.data?.stats) {
        setStats(res.data.stats)
      }
    } catch (err) {
      console.error('Failed to load stats:', err)
    }
  }, [eventId])

  // Fetch Leaderboard
  const fetchLeaderboard = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {
        category: category !== 'ALL' ? category : undefined,
        status: status !== 'ALL' ? status : undefined,
        search: search.trim() || undefined,
        limit: 100
      }
      const res = await resultService.getLeaderboard(eventId, params)
      if (res?.data?.results) {
        setResults(res.data.results)
      } else {
        setResults([])
      }
    } catch (err) {
      console.error('Failed to fetch leaderboard:', err)
      setError('Gagal memuat hasil lomba. Pastikan server aktif.')
    } finally {
      setLoading(false)
    }
  }, [eventId, category, status, search])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeaderboard()
    }, 300)
    return () => clearTimeout(timer)
  }, [fetchLeaderboard])

  // Open Certificate Modal
  const handleOpenCertificate = async (result) => {
    setSelectedResult(result)
    setCertModalOpen(true)
    setCertLoading(true)
    setCertificateData(null)
    try {
      const res = await resultService.getCertificate(result.id)
      if (res?.data?.certificate) {
        setCertificateData(res.data.certificate)
      }
    } catch (err) {
      console.error('Failed to get certificate:', err)
    } finally {
      setCertLoading(false)
    }
  }

  // Open Photo Gallery for BIB
  const handleOpenPhotos = async (bibNumber) => {
    setSelectedBib(bibNumber)
    setPhotoModalOpen(true)
    setPhotosLoading(true)
    try {
      const res = await resultService.getGallery(eventId, { bib: bibNumber })
      setPhotos(res?.data?.photos || [])
    } catch (err) {
      console.error('Failed to fetch runner photos:', err)
      setPhotos([])
    } finally {
      setPhotosLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-emerald-800 to-teal-900 rounded-3xl p-8 sm:p-10 text-white shadow-xl mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-white/5 blur-2xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold tracking-wide uppercase mb-3 border border-emerald-400/20">
                <Trophy className="h-3.5 w-3.5" /> Official Race Results & Leaderboard
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2">
                Mountain Trail Challenge 2025
              </h1>
              <p className="text-emerald-100/80 text-sm sm:text-base max-w-2xl flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-emerald-400" /> 17 Agustus 2025
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-emerald-400" /> Gunung Prau, Wonosobo, Jawa Tengah
                </span>
              </p>
            </div>

            {/* Quick Stats Pill */}
            {stats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 text-center">
                <div className="px-2">
                  <div className="text-2xl font-black text-white">{stats.totalFinishers}</div>
                  <div className="text-xs text-emerald-200 uppercase tracking-wider font-medium">Finishers</div>
                </div>
                <div className="px-2 border-l border-white/10">
                  <div className="text-2xl font-black text-amber-300">{stats.fastestTime || '-'}</div>
                  <div className="text-xs text-emerald-200 uppercase tracking-wider font-medium">Fastest Time</div>
                </div>
                <div className="px-2 border-l border-white/10">
                  <div className="text-2xl font-black text-teal-200">{stats.avgFinishTime || '-'}</div>
                  <div className="text-xs text-emerald-200 uppercase tracking-wider font-medium">Avg Time</div>
                </div>
                <div className="px-2 border-l border-white/10">
                  <div className="text-2xl font-black text-rose-300">
                    {stats.totalDNF + stats.totalDNS}
                  </div>
                  <div className="text-xs text-emerald-200 uppercase tracking-wider font-medium">DNF / DNS</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 mb-8">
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
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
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
                aria-label="Filter status hasil lomba"
                className="w-full sm:w-auto px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                  placeholder="Cari Nama atau Nomor BIB..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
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

        {/* Results Table Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="py-20 text-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600 mx-auto mb-4" />
              <p className="text-gray-500 text-sm font-medium">Memuat hasil leaderboard resmi...</p>
            </div>
          ) : error ? (
            <div className="py-16 text-center text-red-500">
              <AlertCircle className="h-10 w-10 mx-auto mb-2 opacity-80" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          ) : results.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <Trophy className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p className="text-base font-semibold text-gray-600 mb-1">Tidak ada hasil ditemukan</p>
              <p className="text-xs text-gray-400">Coba ubah filter kategori atau kata kunci pencarian</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <th className="py-4 px-4 sm:px-6">Posisi</th>
                    <th className="py-4 px-4 sm:px-6">BIB</th>
                    <th className="py-4 px-4 sm:px-6">Nama Pelari</th>
                    <th className="py-4 px-4 sm:px-6">Kategori</th>
                    <th className="py-4 px-4 sm:px-6">Chip Time</th>
                    <th className="py-4 px-4 sm:px-6">Gun Time</th>
                    <th className="py-4 px-4 sm:px-6">Pace</th>
                    <th className="py-4 px-4 sm:px-6 text-center">Cat / Gen Rank</th>
                    <th className="py-4 px-4 sm:px-6 text-center">Status</th>
                    <th className="py-4 px-4 sm:px-6 text-right">E-Cert & Foto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm font-normal text-gray-700">
                  {results.map((runner) => {
                    const isTop1 = runner.rank === 1
                    const isTop2 = runner.rank === 2
                    const isTop3 = runner.rank === 3

                    return (
                      <tr
                        key={runner.id}
                        className={`hover:bg-emerald-50/40 transition-colors ${
                          isTop1 ? 'bg-amber-50/30' : ''
                        }`}
                      >
                        {/* Overall Rank */}
                        <td className="py-4 px-4 sm:px-6 font-bold whitespace-nowrap">
                          {runner.status === 'FINISHED' ? (
                            <div className="flex items-center gap-2">
                              {isTop1 && (
                                <span className="flex items-center justify-center h-8 w-8 rounded-full bg-amber-400 text-white shadow-md shadow-amber-400/30">
                                  <Trophy className="h-4 w-4" />
                                </span>
                              )}
                              {isTop2 && (
                                <span className="flex items-center justify-center h-8 w-8 rounded-full bg-slate-300 text-slate-700 shadow-sm">
                                  <Medal className="h-4 w-4" />
                                </span>
                              )}
                              {isTop3 && (
                                <span className="flex items-center justify-center h-8 w-8 rounded-full bg-amber-700 text-white shadow-sm">
                                  <Medal className="h-4 w-4" />
                                </span>
                              )}
                              {!isTop1 && !isTop2 && !isTop3 && (
                                <span className="flex items-center justify-center h-7 w-7 rounded-lg bg-gray-100 text-gray-700 text-xs font-bold">
                                  {runner.rank}
                                </span>
                              )}
                              <span className="font-extrabold text-gray-900 text-sm">
                                #{runner.rank}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400 font-mono text-xs font-semibold">-</span>
                          )}
                        </td>

                        {/* BIB Number */}
                        <td className="py-4 px-4 sm:px-6 whitespace-nowrap">
                          <button
                            onClick={() => handleOpenPhotos(runner.bibNumber)}
                            className="inline-flex items-center gap-1 font-mono font-bold text-xs px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition-colors group cursor-pointer"
                            title="Klik untuk melihat foto pelari"
                          >
                            <span>{runner.bibNumber}</span>
                            <ImageIcon className="h-3 w-3 text-emerald-600 opacity-60 group-hover:opacity-100" />
                          </button>
                        </td>

                        {/* Runner Full Name */}
                        <td className="py-4 px-4 sm:px-6 font-semibold text-gray-900 whitespace-nowrap">
                          {runner.fullName}
                        </td>

                        {/* Category */}
                        <td className="py-4 px-4 sm:px-6 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                            {runner.categoryName} ({runner.distance} km)
                          </span>
                        </td>

                        {/* Chip Time */}
                        <td className="py-4 px-4 sm:px-6 font-mono font-bold text-emerald-700 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-emerald-500" />
                            <span>{runner.chipTime}</span>
                          </div>
                        </td>

                        {/* Gun Time */}
                        <td className="py-4 px-4 sm:px-6 font-mono text-gray-500 text-xs whitespace-nowrap">
                          {runner.gunTime}
                        </td>

                        {/* Pace */}
                        <td className="py-4 px-4 sm:px-6 font-mono text-xs text-gray-700 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <Zap className="h-3 w-3 text-amber-500" />
                            <span>{runner.pace}</span>
                          </div>
                        </td>

                        {/* Category & Gender Rank */}
                        <td className="py-4 px-4 sm:px-6 text-center whitespace-nowrap text-xs font-medium text-gray-600">
                          {runner.status === 'FINISHED' ? (
                            <div className="inline-flex items-center gap-2 bg-gray-50 px-2 py-1 rounded-lg border border-gray-100">
                              <span>Cat: <strong className="text-gray-900">#{runner.categoryRank || '-'}</strong></span>
                              <span className="text-gray-300">|</span>
                              <span>Gen: <strong className="text-gray-900">#{runner.genderRank || '-'}</strong></span>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-4 px-4 sm:px-6 text-center whitespace-nowrap">
                          {runner.status === 'FINISHED' && (
                            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                              FINISHED
                            </span>
                          )}
                          {runner.status === 'DNF' && (
                            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                              DNF
                            </span>
                          )}
                          {runner.status === 'DNS' && (
                            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-600">
                              DNS
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-4 sm:px-6 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            {runner.status === 'FINISHED' && (
                              <button
                                onClick={() => handleOpenCertificate(runner)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
                                title="Lihat E-Sertifikat Resmi"
                              >
                                <Award className="h-3.5 w-3.5" />
                                <span>Sertifikat</span>
                              </button>
                            )}
                            <button
                              onClick={() => handleOpenPhotos(runner.bibNumber)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
                              title="Lihat Foto Lomba"
                            >
                              <ImageIcon className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Foto</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── E-Certificate Modal ──────────────────────────────────────────────── */}
      {certModalOpen && selectedResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 relative border border-gray-100 overflow-hidden">
            {/* Close Button */}
            <button
              onClick={() => setCertModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Certificate Canvas / Card */}
            <div className="border-8 border-double border-emerald-800/40 rounded-2xl p-6 sm:p-8 bg-gradient-to-br from-amber-50/40 via-white to-emerald-50/30 text-center relative shadow-inner">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Trophy className="h-8 w-8 text-amber-500" />
                <span className="text-xs uppercase tracking-widest text-emerald-800 font-extrabold">
                  Official Finisher Certificate
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight mb-1">
                SERTIFIKAT PENGHARGAAN
              </h2>
              <p className="text-xs text-gray-500 uppercase tracking-widest mb-6">
                Mountain Trail Challenge 2025 • Gunung Prau
              </p>

              <p className="text-xs text-gray-500 italic mb-1">Diberikan dengan bangga kepada:</p>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-emerald-900 underline decoration-amber-400 decoration-2 underline-offset-8 mb-6">
                {selectedResult.fullName}
              </h3>

              <p className="text-xs sm:text-sm text-gray-600 max-w-lg mx-auto mb-6 leading-relaxed">
                Telah berhasil menyelesaikan perlombaan trail running kategori{' '}
                <strong className="text-gray-900 font-bold">{selectedResult.categoryName}</strong> dengan jarak{' '}
                <strong className="text-gray-900 font-bold">{selectedResult.distance} KM</strong>.
              </p>

              {/* Stats Box inside Certificate */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/80 rounded-xl p-4 border border-emerald-100 shadow-sm max-w-lg mx-auto mb-6">
                <div>
                  <div className="text-xs text-gray-400 uppercase font-semibold">BIB</div>
                  <div className="text-sm sm:text-base font-black font-mono text-emerald-800">
                    {selectedResult.bibNumber}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-400 uppercase font-semibold">Chip Time</div>
                  <div className="text-sm sm:text-base font-black font-mono text-emerald-800">
                    {selectedResult.chipTime}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-400 uppercase font-semibold">Pace</div>
                  <div className="text-sm sm:text-base font-black font-mono text-emerald-800">
                    {selectedResult.pace}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-400 uppercase font-semibold">Overall Rank</div>
                  <div className="text-sm sm:text-base font-black font-mono text-amber-600">
                    #{selectedResult.rank}
                  </div>
                </div>
              </div>

              {/* Signatures & Seal */}
              <div className="flex items-center justify-between text-left pt-4 border-t border-gray-200 text-xs text-gray-500">
                <div>
                  <div className="font-semibold text-gray-800">Race Director</div>
                  <div>Mountain Trail Challenge</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-gray-800">17 Agustus 2025</div>
                  <div>Wonosobo, Jawa Tengah</div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-end gap-3">
              <button
                onClick={() => window.print()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
              >
                <Printer className="h-4 w-4" /> Cetak Sertifikat
              </button>
              <button
                onClick={() => {
                  alert(`Mengunduh E-Sertifikat resmi untuk ${selectedResult.fullName} (BIB ${selectedResult.bibNumber})`)
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-600/20 transition-all"
              >
                <Download className="h-4 w-4" /> Unduh PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Photo Gallery Modal by BIB ────────────────────────────────────────── */}
      {photoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full p-6 sm:p-8 relative border border-gray-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setPhotoModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-emerald-100 text-emerald-800 rounded-2xl">
                <ImageIcon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  Galeri Foto Pelari {selectedBib ? `(BIB #${selectedBib})` : ''}
                </h3>
                <p className="text-xs text-gray-500">
                  Foto resmi dari tim dokumentasi Mountain Trail Challenge 2025
                </p>
              </div>
            </div>

            {photosLoading ? (
              <div className="py-16 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-3" />
                <p className="text-xs text-gray-500">Mencari foto berlabel BIB {selectedBib}...</p>
              </div>
            ) : photos.length === 0 ? (
              <div className="py-16 text-center text-gray-400">
                <ImageIcon className="h-12 w-12 mx-auto mb-2 opacity-30" />
                <p className="text-sm font-medium text-gray-600">Belum ada foto dengan tag BIB #{selectedBib}</p>
                <p className="text-xs text-gray-400">Fotografer sedang memproses dan menandai foto event</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {photos.map((p) => (
                  <div
                    key={p.id}
                    className="group relative rounded-2xl overflow-hidden border border-gray-200 bg-gray-100 shadow-sm"
                  >
                    <img
                      src={p.url}
                      alt={p.caption || 'Race photo'}
                      className="w-full h-56 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="p-3.5 bg-white">
                      <p className="text-xs font-semibold text-gray-800 line-clamp-1 mb-1">
                        {p.caption || 'Foto Race Day'}
                      </p>
                      <div className="flex items-center justify-between text-[11px] text-gray-400">
                        <span>Oleh: {p.photographer || 'Official Media'}</span>
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-600 hover:text-emerald-700 font-semibold"
                        >
                          Lihat Asli
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
