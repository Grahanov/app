import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export default function RegistrationDetailPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <h1 className="text-2xl font-extrabold text-gray-900 mb-3">Detail Registrasi</h1>
      <p className="text-gray-500 mb-6">Halaman detail registrasi sedang dalam pengembangan.</p>
      <Link
        to="/dashboard"
        className="inline-flex items-center text-primary-600 hover:text-primary-700 font-medium"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Kembali ke Dashboard
      </Link>
    </div>
  )
}
