import React, { useState } from 'react'
import {
  Trophy,
  Medal,
  Clock,
  Zap,
  Award,
  Image as ImageIcon,
  ExternalLink,
  Printer,
  ChevronRight,
  Search,
  Sparkles,
  Calendar,
  MapPin,
  CheckCircle2,
  X,
  Loader2
} from 'lucide-react'
import { Link } from 'react-router-dom'
import CertificateModal from './CertificateModal.jsx'
import resultService from '../../services/resultService.js'

export default function MyResultsSection({ results = [], isLoading, onRefresh }) {
  const [selectedResult, setSelectedResult] = useState(null)
  const [certModalOpen, setCertModalOpen] = useState(false)
  const [photoModalOpen, setPhotoModalOpen] = useState(false)
  const [selectedBib, setSelectedBib] = useState(null)
  const [photos, setPhotos] = useState([])
  const [photosLoading, setPhotosLoading] = useState(false)

  // Manual BIB lookup state
  const [searchBib, setSearchBib] = useState('')
  const [searchingBib, setSearchingBib] = useState(false)
  const [searchedResult, setSearchedResult] = useState(null)
  const [searchError, setSearchError] = useState(null)

  const handleOpenCertificate = (result) => {
    setSelectedResult(result)
    setCertModalOpen(true)
  }

  const handleOpenPhotos = async (result) => {
    setSelectedBib(result.bibNumber)
    setPhotoModalOpen(true)
    setPhotosLoading(true)
    try {
      const res = await resultService.getGallery(result.eventId || 1, { bib: result.bibNumber })
      setPhotos(res?.data?.photos || [])
    } catch (err) {
      console.error('Failed to load photos:', err)
      setPhotos([])
    } finally {
      setPhotosLoading(false)
    }
  }

  const handleManualSearch = async (e) => {
    e.preventDefault()
    if (!searchBib.trim()) return
    setSearchingBib(true)
    setSearchError(null)
    try {
      const res = await resultService.getResultByBIB(1, searchBib.trim())
      if (res?.data?.result) {
        setSearchedResult(res.data.result)
      } else {
        setSearchError(`Hasil untuk nomor BIB ${searchBib} belum ditemukan.`)
        setSearchedResult(null)
      }
    } catch (err) {
      setSearchError('Nomor BIB tidak ditemukan pada event ini.')
      setSearchedResult(null)
    } finally {
      setSearchingBib(false)
    }
  }

  const allDisplayResults = [...results]
  if (searchedResult && !allDisplayResults.some((r) => r.id === searchedResult.id)) {
    allDisplayResults.unshift(searchedResult)
  }

  if (isLoading) {
    return (
      <div className="p-12 text-center bg-white rounded-2xl border border-gray-100 shadow-sm">
        <Loader2 className="h-8 w-8 text-primary-600 animate-spin mx-auto mb-3" />
        <p className="text-gray-500 text-sm">Memuat riwayat hasil lomba Anda...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-6 sm:p-8 text-white shadow-lg shadow-emerald-700/10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/30 text-emerald-100 text-xs font-semibold mb-2 backdrop-blur-sm">
              <Trophy className="h-3.5 w-3.5 text-amber-300" /> Official Finisher Record
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Hasil Lomba & Sertifikat Digital
            </h2>
            <p className="text-emerald-100 text-sm mt-1 max-w-xl">
              Catatan waktu resmi, peringkat leaderboard, unduh E-Sertifikat Finisher, dan galeri foto race Anda.
            </p>
          </div>

          <div className="flex-shrink-0">
            <Link
              to="/results"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-emerald-800 rounded-xl font-bold text-xs sm:text-sm shadow-md hover:bg-emerald-50 transition-colors"
            >
              Lihat Full Leaderboard
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Results List */}
      {allDisplayResults.length > 0 ? (
        <div className="space-y-6">
          {allDisplayResults.map((result) => (
            <div
              key={result.id}
              className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 hover:shadow-md transition-shadow relative overflow-hidden"
            >
              {/* Top Accent Strip */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />

              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                {/* Runner & Event Info */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-black bg-gray-900 text-white px-2.5 py-1 rounded-md">
                      BIB #{result.bibNumber}
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-md border border-emerald-200">
                      {result.categoryName || '10K'} ({result.distance || 10} KM)
                    </span>
                    <span className="text-xs font-bold bg-amber-50 text-amber-800 px-2.5 py-1 rounded-md border border-amber-200 flex items-center gap-1">
                      <Medal className="h-3 w-3 text-amber-600" /> FINISHER
                    </span>
                  </div>

                  <h3 className="text-xl font-extrabold text-gray-900">{result.fullName}</h3>
                  <p className="text-xs text-gray-500 flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-gray-400" /> Mountain Trail Challenge 2025
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-gray-400" /> Wonosobo, Jawa Tengah
                    </span>
                  </p>
                </div>

                {/* Performance Metrics Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
                  <div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                      Chip Time (Official)
                    </span>
                    <span className="font-mono font-black text-lg text-emerald-800 block">
                      {result.chipTime}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                      Gun Time
                    </span>
                    <span className="font-mono font-bold text-sm text-gray-700 block mt-0.5">
                      {result.gunTime}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                      Avg Pace
                    </span>
                    <span className="font-mono font-bold text-sm text-gray-700 block mt-0.5">
                      {result.pace}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                      Overall Rank
                    </span>
                    <span className="font-mono font-black text-lg text-amber-600 block">
                      #{result.rank || '-'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-row lg:flex-col gap-2.5 justify-end">
                  <button
                    onClick={() => handleOpenCertificate(result)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm shadow-emerald-600/20 transition-all flex-1 lg:flex-initial"
                  >
                    <Award className="h-4 w-4" /> E-Sertifikat
                  </button>
                  <button
                    onClick={() => handleOpenPhotos(result)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-50 transition-colors flex-1 lg:flex-initial"
                  >
                    <ImageIcon className="h-4 w-4 text-gray-500" /> Foto Lomba
                  </button>
                </div>
              </div>

              {/* Ranks Breakdown Footer */}
              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between flex-wrap gap-2 text-xs text-gray-500">
                <div className="flex items-center gap-4">
                  <span>
                    Peringkat Kategori: <strong className="text-gray-900 font-mono">#{result.categoryRank || '-'}</strong>
                  </span>
                  <span>
                    Peringkat Gender: <strong className="text-gray-900 font-mono">#{result.genderRank || '-'}</strong>
                  </span>
                </div>
                <div className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Terverifikasi Timing System
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <Trophy className="h-8 w-8 text-emerald-500" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">Belum Ada Catatan Hasil Lomba</h3>
          <p className="text-xs text-gray-500 mb-6 leading-relaxed">
            Hasil lomba akan otomatis muncul di sini begitu timing chip RFID Anda melintasi garis finish pada hari perlombaan dan diverifikasi oleh tim timing.
          </p>

          {/* Quick BIB Search Form */}
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 text-left">
            <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5 text-primary-600" />
              Cari Hasil Berdasarkan Nomor BIB
            </h4>
            <form onSubmit={handleManualSearch} className="flex gap-2">
              <input
                type="text"
                placeholder="Contoh: 1001"
                value={searchBib}
                onChange={(e) => setSearchBib(e.target.value)}
                className="flex-1 text-xs rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 px-3 py-2"
              />
              <button
                type="submit"
                disabled={searchingBib || !searchBib.trim()}
                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 flex items-center gap-1.5"
              >
                {searchingBib ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Cari'}
              </button>
            </form>
            {searchError && (
              <p className="text-[11px] text-red-500 mt-2">{searchError}</p>
            )}
          </div>
        </div>
      )}

      {/* ── Certificate Modal ─────────────────────────────────────────────────── */}
      <CertificateModal
        isOpen={certModalOpen}
        onClose={() => setCertModalOpen(false)}
        result={selectedResult}
        eventName="Mountain Trail Challenge 2025"
      />

      {/* ── Photo Gallery Modal by BIB ────────────────────────────────────────── */}
      {photoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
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
                  Foto resmi dari fotografer perlombaan yang menandai nomor BIB Anda.
                </p>
              </div>
            </div>

            {photosLoading ? (
              <div className="p-12 text-center">
                <Loader2 className="h-8 w-8 text-emerald-600 animate-spin mx-auto mb-2" />
                <p className="text-xs text-gray-500">Memuat foto...</p>
              </div>
            ) : photos.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {photos.map((photo) => (
                  <div key={photo.id} className="group relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                    <img
                      src={photo.url}
                      alt={photo.caption || 'Race photo'}
                      className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="p-2.5 text-xs">
                      <p className="font-semibold text-gray-800 truncate">{photo.caption || 'Finish Line Shot'}</p>
                      <p className="text-[10px] text-gray-400">Fotografer: {photo.photographer || 'Official'}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-gray-50 rounded-2xl border border-gray-100">
                <ImageIcon className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-600">Belum ada foto terunggah untuk BIB #{selectedBib}</p>
                <p className="text-xs text-gray-400 mt-1">Fotografer sedang mengunggah dan menandai foto event.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
