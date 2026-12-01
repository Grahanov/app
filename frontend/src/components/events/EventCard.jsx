import { Link } from 'react-router-dom'
import { Calendar, MapPin, Tag, ArrowRight } from 'lucide-react'

function StatusBadge({ status }) {
  const styles = {
    open: 'bg-green-100 text-green-800',
    closed: 'bg-red-100 text-red-800',
    upcoming: 'bg-yellow-100 text-yellow-800',
    completed: 'bg-gray-100 text-gray-700'
  }
  const labels = {
    open: 'Registration Open',
    closed: 'Registration Closed',
    upcoming: 'Coming Soon',
    completed: 'Completed'
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status] || styles.upcoming}`}>
      {labels[status] || status}
    </span>
  )
}

export default function EventCard({ event }) {
  const {
    name = 'Race Event',
    slug = '#',
    date = '2024-01-01',
    location = 'Indonesia',
    categoryCount = 4,
    status = 'open',
    image = null
  } = event || {}

  const formattedDate = new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
      {/* Event image */}
      <div className="relative h-48 bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
        {image ? (
          <img src={image} alt={name} className="w-full h-full object-cover" />
        ) : (
          <div className="text-center text-white px-4">
            <div className="text-4xl mb-2">🏃</div>
            <p className="font-semibold text-lg">{name}</p>
          </div>
        )}
        <div className="absolute top-3 right-3">
          <StatusBadge status={status} />
        </div>
      </div>

      {/* Event info */}
      <div className="p-5">
        <h3 className="text-lg font-bold text-gray-900 mb-3 line-clamp-2">{name}</h3>

        <div className="space-y-2 mb-4">
          <div className="flex items-center text-gray-500 text-sm">
            <Calendar className="h-4 w-4 mr-2 flex-shrink-0 text-primary-500" />
            <span>{formattedDate}</span>
          </div>
          <div className="flex items-center text-gray-500 text-sm">
            <MapPin className="h-4 w-4 mr-2 flex-shrink-0 text-primary-500" />
            <span>{location}</span>
          </div>
          <div className="flex items-center text-gray-500 text-sm">
            <Tag className="h-4 w-4 mr-2 flex-shrink-0 text-primary-500" />
            <span>{categoryCount} {categoryCount === 1 ? 'Category' : 'Categories'}</span>
          </div>
        </div>

        <Link
          to={`/events/${slug}`}
          className="flex items-center justify-center w-full bg-primary-600 text-white py-2.5 px-4 rounded-lg hover:bg-primary-700 transition-colors font-medium text-sm"
        >
          View Detail
          <ArrowRight className="h-4 w-4 ml-2" />
        </Link>
      </div>
    </div>
  )
}
