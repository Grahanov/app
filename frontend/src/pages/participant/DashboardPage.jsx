import { useQuery } from '@tanstack/react-query'
import { ClipboardList, Tag, Package, Trophy, Loader2, Calendar, MapPin } from 'lucide-react'
import { getMyRegistrations } from '../../services/registrationService.js'
import useAuthStore from '../../store/authStore.js'
import DashboardLayout from '../../layouts/DashboardLayout.jsx'

const mockRegistrations = [
  {
    id: 1,
    eventName: 'Borobudur Marathon 2024',
    category: 'Half Marathon 21K',
    registrationDate: '2024-06-15',
    eventDate: '2024-11-17',
    location: 'Magelang, Jawa Tengah',
    bibNumber: 'A1042',
    status: 'confirmed',
    paymentStatus: 'paid',
    racePackStatus: 'pending'
  },
  {
    id: 2,
    eventName: 'Jakarta Night Run 2024',
    category: '10K Run',
    registrationDate: '2024-07-01',
    eventDate: '2024-12-07',
    location: 'Jakarta Pusat, DKI Jakarta',
    bibNumber: null,
    status: 'pending',
    paymentStatus: 'pending',
    racePackStatus: 'not_ready'
  }
]

const statusColors = {
  confirmed: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  cancelled: 'bg-red-100 text-red-800',
  completed: 'bg-blue-100 text-blue-800'
}

const paymentColors = {
  paid: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  failed: 'bg-red-100 text-red-800'
}

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user)

  const { data, isLoading } = useQuery({
    queryKey: ['myRegistrations'],
    queryFn: getMyRegistrations,
    retry: false
  })

  const registrations = data?.data || data || mockRegistrations

  const activeCount = registrations.filter((r) => r.status === 'confirmed').length
  const bibCount = registrations.filter((r) => r.bibNumber).length
  const racePackCount = registrations.filter((r) => r.racePackStatus === 'collected').length

  const summaryCards = [
    {
      icon: ClipboardList,
      label: 'Active Registrations',
      value: activeCount,
      color: 'bg-primary-50 text-primary-600'
    },
    {
      icon: Tag,
      label: 'BIB Assigned',
      value: bibCount,
      color: 'bg-green-50 text-green-600'
    },
    {
      icon: Package,
      label: 'Race Pack Collected',
      value: racePackCount,
      color: 'bg-purple-50 text-purple-600'
    }
  ]

  return (
    <DashboardLayout>
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-gray-900">
          Welcome back, {user?.fullName || user?.email || 'Runner'}! 👋
        </h1>
        <p className="text-gray-500 mt-1">Here's an overview of your race registrations.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        {summaryCards.map(({ icon: Icon, label, value, color }) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex items-center space-x-4"
          >
            <div className={`p-3 rounded-lg ${color}`}>
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-3xl font-extrabold text-gray-900">{value}</p>
              <p className="text-sm text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Registrations Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">My Registrations</h2>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-primary-600" />
            <span className="ml-2 text-gray-500">Loading...</span>
          </div>
        ) : registrations.length === 0 ? (
          <div className="text-center py-12">
            <ClipboardList className="h-12 w-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No registrations yet</p>
            <p className="text-gray-400 text-sm mt-1">Browse events and register for your first race!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Event</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Category</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Race Date</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">BIB</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {registrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-gray-900">{reg.eventName}</p>
                      <div className="flex items-center text-xs text-gray-400 mt-1">
                        <MapPin className="h-3 w-3 mr-1" />
                        {reg.location}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-gray-700">{reg.category}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center text-gray-500 text-xs">
                        <Calendar className="h-3 w-3 mr-1" />
                        {new Date(reg.eventDate).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      {reg.bibNumber ? (
                        <span className="font-mono font-bold text-primary-600">{reg.bibNumber}</span>
                      ) : (
                        <span className="text-gray-400 text-xs">Not assigned</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          statusColors[reg.status] || 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {reg.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          paymentColors[reg.paymentStatus] || 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {reg.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
