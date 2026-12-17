const REGISTRATION_CONFIG = {
  PENDING:          { color: 'bg-yellow-100 text-yellow-800',  label: 'Menunggu' },
  WAITING_PAYMENT:  { color: 'bg-blue-100 text-blue-800',     label: 'Menunggu Pembayaran' },
  PAID:             { color: 'bg-teal-100 text-teal-800',     label: 'Lunas' },
  CONFIRMED:        { color: 'bg-green-100 text-green-800',   label: 'Terkonfirmasi' },
  CANCELLED:        { color: 'bg-red-100 text-red-800',       label: 'Dibatalkan' },
  WAITLIST:         { color: 'bg-orange-100 text-orange-800', label: 'Waitlist' },
  REJECTED:         { color: 'bg-red-100 text-red-800',       label: 'Ditolak' }
}

const PAYMENT_CONFIG = {
  PENDING:   { color: 'bg-yellow-100 text-yellow-800',  label: 'Menunggu' },
  WAITING:   { color: 'bg-blue-100 text-blue-800',      label: 'Diproses' },
  PAID:      { color: 'bg-green-100 text-green-800',    label: 'Lunas' },
  FAILED:    { color: 'bg-red-100 text-red-800',        label: 'Gagal' },
  EXPIRED:   { color: 'bg-gray-100 text-gray-700',      label: 'Kedaluwarsa' },
  CANCELLED: { color: 'bg-red-100 text-red-800',        label: 'Dibatalkan' },
  REFUNDED:  { color: 'bg-purple-100 text-purple-800',  label: 'Dikembalikan' }
}

const EVENT_CONFIG = {
  DRAFT:               { color: 'bg-gray-100 text-gray-800',       label: 'Draft' },
  REGISTRATION_OPEN:   { color: 'bg-green-100 text-green-800',     label: 'Pendaftaran Buka' },
  REGISTRATION_CLOSED: { color: 'bg-yellow-100 text-yellow-800',   label: 'Pendaftaran Tutup' },
  ONGOING:             { color: 'bg-blue-100 text-blue-800',       label: 'Sedang Berlangsung' },
  COMPLETED:           { color: 'bg-purple-100 text-purple-800',   label: 'Selesai' },
  CANCELLED:           { color: 'bg-red-100 text-red-800',         label: 'Dibatalkan' }
}

export default function StatusBadge({ status, type = 'registration' }) {
  const config = type === 'payment' ? PAYMENT_CONFIG : type === 'event' ? EVENT_CONFIG : REGISTRATION_CONFIG
  const entry = config[status] || { color: 'bg-gray-100 text-gray-700', label: status }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${entry.color}`}>
      {entry.label}
    </span>
  )
}
