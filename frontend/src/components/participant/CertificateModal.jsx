import React, { useRef } from 'react'
import { X, Printer, Download, Award, Trophy, Sparkles, CheckCircle2 } from 'lucide-react'

export default function CertificateModal({ isOpen, onClose, result, eventName = 'North Bandung Trail Race' }) {
  const certRef = useRef(null)

  if (!isOpen || !result) return null

  const handlePrint = () => {
    window.print()
  }

  const handleDownload = () => {
    alert(`Mengunduh E-Sertifikat resmi untuk ${result.fullName} (BIB: ${result.bibNumber}).`)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full p-6 sm:p-8 relative border border-gray-100 max-h-[95vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors z-10"
          title="Tutup"
        >
          <X className="h-6 w-6" />
        </button>

        {/* Certificate Container */}
        <div
          ref={certRef}
          className="relative bg-gradient-to-br from-amber-50/50 via-white to-emerald-50/40 border-8 border-double border-amber-500/30 rounded-2xl p-6 sm:p-10 text-center shadow-inner overflow-hidden print:border-none print:shadow-none"
        >
          {/* Decorative Corner Ornaments */}
          <div className="absolute top-2 left-2 w-8 h-8 border-t-2 border-l-2 border-amber-600/60" />
          <div className="absolute top-2 right-2 w-8 h-8 border-t-2 border-r-2 border-amber-600/60" />
          <div className="absolute bottom-2 left-2 w-8 h-8 border-b-2 border-l-2 border-amber-600/60" />
          <div className="absolute bottom-2 right-2 w-8 h-8 border-b-2 border-r-2 border-amber-600/60" />

          {/* Badge Icon */}
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-200 text-amber-900 shadow-lg shadow-amber-500/20 mb-4 border-2 border-amber-300">
            <Trophy className="h-8 w-8" />
          </div>

          <h4 className="text-xs font-bold uppercase tracking-widest text-amber-800 mb-1">
            Official Finisher Certificate
          </h4>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight mb-1">
            SERTIFIKAT PENGHARGAAN
          </h2>
          <p className="text-xs text-gray-500 uppercase tracking-widest mb-6">
            {eventName}
          </p>

          <p className="text-xs text-gray-500 italic mb-1">Diberikan dengan bangga kepada:</p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-emerald-900 underline decoration-amber-400 decoration-2 underline-offset-8 mb-4">
            {result.fullName}
          </h3>

          <p className="text-xs sm:text-sm text-gray-600 max-w-lg mx-auto mb-6 leading-relaxed">
            Telah berhasil menyelesaikan perlombaan kategori{' '}
            <strong className="text-gray-900 font-bold">{result.categoryName || 'Open'}</strong> dengan jarak{' '}
            <strong className="text-gray-900 font-bold">{result.distance || '-'} KM</strong> sebagai Finisher Resmi.
          </p>

          {/* Stats Box */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/90 backdrop-blur rounded-xl p-4 border border-emerald-100 shadow-sm max-w-lg mx-auto mb-6">
            <div>
              <div className="text-[10px] text-gray-400 uppercase font-semibold">BIB Number</div>
              <div className="text-sm sm:text-base font-black font-mono text-emerald-800">
                {result.bibNumber}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-gray-400 uppercase font-semibold">Chip Time</div>
              <div className="text-sm sm:text-base font-black font-mono text-emerald-800">
                {result.chipTime || '-'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-gray-400 uppercase font-semibold">Average Pace</div>
              <div className="text-sm sm:text-base font-black font-mono text-emerald-800">
                {result.pace || '-'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-gray-400 uppercase font-semibold">Overall Rank</div>
              <div className="text-sm sm:text-base font-black font-mono text-amber-600">
                #{result.rank || '-'}
              </div>
            </div>
          </div>

          {/* Signatures & Seal */}
          <div className="flex items-center justify-between text-left pt-6 border-t border-amber-200/60 text-xs text-gray-500 max-w-lg mx-auto">
            <div>
              <div className="font-semibold text-gray-800">Race Director</div>
              <div className="text-[11px] text-gray-400">North Bandung Trail Organizing Committee</div>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                <CheckCircle2 className="h-3 w-3 text-emerald-600" /> OFFICIAL TIMING
              </div>
            </div>
            <div className="text-right">
              <div className="font-semibold text-gray-800">Terverifikasi</div>
              <div className="text-[11px] text-gray-400 font-mono">ID: {result.id}-{result.bibNumber}</div>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-end gap-3">
          <button
            onClick={handlePrint}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 transition-colors"
          >
            <Printer className="h-4 w-4" /> Cetak Sertifikat
          </button>
          <button
            onClick={handleDownload}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-md shadow-emerald-600/20 transition-all"
          >
            <Download className="h-4 w-4" /> Unduh PDF
          </button>
        </div>
      </div>
    </div>
  )
}
