import React, { useRef } from 'react'
import { Printer, Download, Tag, QrCode, Shield, CheckCircle, AlertCircle, HeartPulse, Phone } from 'lucide-react'

// Color map based on distance/category
const CATEGORY_COLORS = {
  '5K': { bg: 'bg-emerald-600', text: 'text-white', border: 'border-emerald-600' },
  '10K': { bg: 'bg-blue-600', text: 'text-white', border: 'border-blue-600' },
  '21K': { bg: 'bg-indigo-600', text: 'text-white', border: 'border-indigo-600' },
  '42K': { bg: 'bg-amber-600', text: 'text-white', border: 'border-amber-600' },
  default: { bg: 'bg-gray-800', text: 'text-white', border: 'border-gray-800' }
}

export default function DigitalBibCard({
  bibNumber = '0000',
  runnerName = 'Peserta Lari',
  categoryName = '10K',
  eventName = 'North Bandung Trail',
  eventDate = '2025-08-17',
  emergencyName,
  emergencyPhone,
  bloodType = 'O+',
  printStatus = 'READY',
  wave = 'WAVE 1'
}) {
  const bibRef = useRef(null)

  const catKey = Object.keys(CATEGORY_COLORS).find((k) =>
    categoryName.toUpperCase().includes(k)
  )
  const colorTheme = CATEGORY_COLORS[catKey] || CATEGORY_COLORS.default

  const handlePrint = () => {
    window.print()
  }

  const handleDownload = () => {
    alert(`Mengunduh Nomor BIB Digital #${bibNumber} untuk ${runnerName}`)
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 hover:shadow-md transition-shadow">
      {/* Header Info */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h4 className="font-bold text-gray-900 text-base">{eventName}</h4>
          <p className="text-xs text-gray-500">Tanggal Race: {eventDate}</p>
        </div>
        <div className="flex items-center gap-2">
          {printStatus === 'PRINTED' || printStatus === 'READY' ? (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle className="h-3 w-3 mr-1" /> BIB Siap
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              <Tag className="h-3 w-3 mr-1" /> Terdaftar
            </span>
          )}
        </div>
      </div>

      {/* ── Realistic Printable BIB Container ──────────────────────────── */}
      <div
        ref={bibRef}
        className="relative mx-auto max-w-md bg-white border-4 border-gray-900 rounded-2xl p-6 shadow-md overflow-hidden text-center select-none"
      >
        {/* Safety Pin Holes (4 corners) */}
        <div className="absolute top-3 left-3 w-3.5 h-3.5 rounded-full bg-gray-200 border-2 border-gray-500 shadow-inner" />
        <div className="absolute top-3 right-3 w-3.5 h-3.5 rounded-full bg-gray-200 border-2 border-gray-500 shadow-inner" />
        <div className="absolute bottom-3 left-3 w-3.5 h-3.5 rounded-full bg-gray-200 border-2 border-gray-500 shadow-inner" />
        <div className="absolute bottom-3 right-3 w-3.5 h-3.5 rounded-full bg-gray-200 border-2 border-gray-500 shadow-inner" />

        {/* Top Header Banner */}
        <div className="flex items-center justify-between border-b-2 border-gray-900 pb-2 mb-3 px-2">
          <div className="text-left">
            <span className="text-[10px] font-black tracking-widest uppercase text-gray-500 block">
              OFFICIAL RACE BIB
            </span>
            <span className="text-xs font-bold text-gray-900 truncate block max-w-[200px]">
              {eventName}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-mono font-bold bg-gray-900 text-white px-2 py-0.5 rounded">
              {wave}
            </span>
          </div>
        </div>

        {/* Giant BIB Number */}
        <div className="my-2">
          <span className="font-mono text-6xl sm:text-7xl font-black tracking-tight text-gray-900 block leading-none">
            {bibNumber}
          </span>
        </div>

        {/* Runner Name */}
        <div className="mb-3 px-2">
          <h3 className="font-extrabold text-lg sm:text-xl text-gray-800 uppercase tracking-wide truncate">
            {runnerName}
          </h3>
        </div>

        {/* Category Color Strip */}
        <div className={`${colorTheme.bg} ${colorTheme.text} py-1.5 px-4 rounded-md font-black uppercase text-sm tracking-wider mb-4 shadow-sm`}>
          {categoryName}
        </div>

        {/* Medical & Emergency info stripe */}
        <div className="border-t border-dashed border-gray-300 pt-2 flex items-center justify-between text-[11px] text-gray-600 px-2">
          <div className="flex items-center gap-1">
            <HeartPulse className="h-3 w-3 text-red-500" />
            <span className="font-semibold">Goldar:</span> {bloodType}
          </div>
          {emergencyName && (
            <div className="flex items-center gap-1 truncate max-w-[200px]">
              <Phone className="h-3 w-3 text-gray-400" />
              <span className="truncate">{emergencyName} ({emergencyPhone || '-'})</span>
            </div>
          )}
        </div>

        {/* Barcode & Timing chip note */}
        <div className="mt-3 pt-2 border-t border-gray-200 flex items-center justify-between text-[9px] text-gray-400 uppercase font-mono px-2">
          <span>RFID B-TAG TIMING SYSTEM</span>
          <span>NBT-BIB-{bibNumber}</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-5 flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
        <button
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-50 transition-colors"
        >
          <Printer className="h-3.5 w-3.5" /> Cetak BIB
        </button>
        <button
          onClick={handleDownload}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold shadow-sm transition-colors"
        >
          <Download className="h-3.5 w-3.5" /> Unduh Gambar
        </button>
      </div>
    </div>
  )
}
