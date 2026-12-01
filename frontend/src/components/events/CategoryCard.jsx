import { Link, useParams } from 'react-router-dom'
import { Users, Ticket, ArrowRight } from 'lucide-react'
import useAuthStore from '../../store/authStore.js'

function formatIDR(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount)
}

export default function CategoryCard({ category }) {
  const { slug } = useParams()
  const token = useAuthStore((state) => state.token)
  const user = useAuthStore((state) => state.user)
  const isAuthenticated = !!token && !!user

  const {
    name = '10K',
    price = 150000,
    quota = 500,
    registered = 0,
    description = ''
  } = category || {}

  const remaining = quota - registered
  const isFull = remaining <= 0
  const fillPercent = Math.min((registered / quota) * 100, 100)

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 hover:border-primary-300 hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-2xl font-bold text-gray-900">{name}</h3>
          {description && (
            <p className="text-gray-500 text-sm mt-1">{description}</p>
          )}
        </div>
        <span className="text-xl font-bold text-primary-600">{formatIDR(price)}</span>
      </div>

      {/* Quota progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
          <div className="flex items-center">
            <Users className="h-4 w-4 mr-1" />
            <span>{registered.toLocaleString('id-ID')} registered</span>
          </div>
          <span className={isFull ? 'text-red-600 font-medium' : 'text-green-600 font-medium'}>
            {isFull ? 'Full' : `${remaining.toLocaleString('id-ID')} slots left`}
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${isFull ? 'bg-red-500' : fillPercent > 80 ? 'bg-yellow-500' : 'bg-green-500'}`}
            style={{ width: `${fillPercent}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-1">Total quota: {quota.toLocaleString('id-ID')}</p>
      </div>

      {/* Register button */}
      {isFull ? (
        <button
          disabled
          className="flex items-center justify-center w-full bg-gray-200 text-gray-500 py-2.5 px-4 rounded-lg cursor-not-allowed font-medium text-sm"
        >
          <Ticket className="h-4 w-4 mr-2" />
          Quota Full
        </button>
      ) : (
        <Link
          to={isAuthenticated ? `/events/${slug}/register?category=${name}` : `/login?redirect=/events/${slug}/register`}
          className="flex items-center justify-center w-full bg-secondary-500 text-white py-2.5 px-4 rounded-lg hover:bg-secondary-600 transition-colors font-medium text-sm"
        >
          <Ticket className="h-4 w-4 mr-2" />
          Register Now
          <ArrowRight className="h-4 w-4 ml-2" />
        </Link>
      )}
    </div>
  )
}
