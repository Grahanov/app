import { useQuery } from '@tanstack/react-query'
import {
  Users,
  DollarSign,
  Calendar,
  ClipboardList,
  TrendingUp,
  Loader2,
  CheckCircle,
  Clock
} from 'lucide-react'
import api from '../../services/api.js'

function formatIDR(amount) {
  const num = Number(amount)
  if (isNaN(num)) return 'Rp 0'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(num)
}

const mockStats = {
  totalRegistrations: 3482,
  totalRevenue: 875000000,
  activeEvents: 5,
  totalParticipants: 3250
}

const mockRecentRegistrations = [
  {
    id: 'REG-001',
    participantName: 'Ahmad Fauzi',
    email: 'ahmad@example.com',
    event: 'Borobudur Marathon 2024',
    category: 'Half Marathon 21K',
    registeredAt: '2024-07-15T09:30:00',
    amount: 350000,
    status: 'confirmed'
  },
  {
    id: 'REG-002',
    participantName: 'Siti Rahma',
    email: 'siti@example.com',
    event: 'Jakarta Night Run 2024',
    category: '10K Run',
    registeredAt: '2024-07-15T10:15:00',
    amount: 250000,
    status: 'pending'
  },
  {
    id: 'REG-003',
    participantName: 'Budi Santoso',
    email: 'budi@example.com',
    event: 'Borobudur Marathon 2024',
    category: 'Marathon 42K',
    registeredAt: '2024-07-14T14:00:00',
    amount: 450000,
    status: 'confirmed'
  },
  {
    id: 'REG-004',
    participantName: 'Dewi Anggraini',
    email: 'dewi@example.com',
    event: 'Bali International Marathon',
    category: '10K Run',
    registeredAt: '2024-07-14T16:45:00',
    amount: 250000,
    status: 'confirmed'
  },
  {
    id: 'REG-005',
    participantName: 'Rudi Hermawan',
    email: 'rudi@example.com',
    event: 'Jakarta Night Run 2024',
    category: '5K Fun Run',
    registeredAt: '2024-07-13T08:20:00',
    amount: 150000,
    status: 'cancelled'
  }
]

const statusColors = {
  confirmed: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  cancelled: 'bg-red-100 text-red-800'
}

const statusIcons = {
  confirmed: CheckCircle,
  pending: Clock,
  cancelled: null
}

export default function AdminDashboardPage() {
  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['adminStats'],
    queryFn: () => api.get('/admin/stats').then((r) => r.data),
    retry: false
  })

  const { data: registrationsData, isLoading: regsLoading } = useQuery({
    queryKey: ['recentRegistrations'],
    queryFn: () => api.get('/admin/registrations?limit=5').then((r) => r.data),
    retry: false
  })

  const rawRegistrations = registrationsData?.data?.registrations || registrationsData?.data || registrationsData
  const recentRegistrations = Array.isArray(rawRegistrations) ? rawRegistrations : mockRecentRegistrations
  
  const rawStats = (statsData?.data && typeof statsData.data === 'object' && !Array.isArray(statsData.data))
    ? statsData.data
    : (statsData && typeof statsData === 'object' && !Array.isArray(statsData))
      ? statsData
      : mockStats
  const stats = {
    totalRegistrations: rawStats.totalRegistrations ?? mockStats.totalRegistrations,
    totalRevenue: rawStats.totalRevenue ?? mockStats.totalRevenue,
    activeEvents: rawStats.activeEvents ?? mockStats.activeEvents,
    totalParticipants: rawStats.totalParticipants ?? mockStats.totalParticipants
  }

  const statCards = [
    {
      icon: ClipboardList,
      label: 'Total Registrations',
      value: stats.totalRegistrations?.toLocaleString('id-ID') || '0',
      color: 'bg-blue-50 text-blue-600',
      trend: '+12% this month'
    },
    {
      icon: DollarSign,
      label: 'Total Revenue',
      value: formatIDR(stats.totalRevenue || 0),
      color: 'bg-green-50 text-green-600',
      trend: '+8% this month'
    },
    {
      icon: Calendar,
      label: 'Active Events',
      value: stats.activeEvents?.toString() || '0',
      color: 'bg-orange-50 text-orange-600',
      trend: '2 upcoming'
    },
    {
      icon: Users,
      label: 'Total Participants',
      value: stats.totalParticipants?.toLocaleString('id-ID') || '0',
      color: 'bg-purple-50 text-purple-600',
      trend: '+245 today'
    }
  ]

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">Overview of all race events and registrations</p>
      </div>

      {/* Stat Cards */}
      {statsLoading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-primary-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map(({ icon: Icon, label, value, color, trend }) => (
            <div
              key={label}
              className="bg-white rounded-xl border border-gray-100 shadow-sm p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-2.5 rounded-lg ${color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex items-center text-xs text-green-600">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  {trend}
                </div>
              </div>
              <p className="text-2xl font-extrabold text-gray-900 mb-1">{value}</p>
              <p className="text-sm text-gray-500">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Recent Registrations */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Recent Registrations</h2>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
            Last 5 entries
          </span>
        </div>

        {regsLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-primary-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">ID</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Participant</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Event</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Category</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Amount</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Date</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentRegistrations.map((reg) => {
                  const regId = reg.registrationCode || reg.id || '-'
                  const participantName = reg.fullName || reg.participantName || reg.user?.fullName || '-'
                  const email = reg.email || reg.user?.email || ''
                  const eventName = typeof reg.event === 'object' && reg.event !== null
                    ? (reg.event.name || '-')
                    : (typeof reg.event === 'string' ? reg.event : '-')
                  const categoryName = typeof reg.category === 'object' && reg.category !== null
                    ? (reg.category.name || '-')
                    : (typeof reg.category === 'string' ? reg.category : '-')
                  const amount = reg.payment?.amount || reg.finalAmount || reg.amount || 0
                  const dateVal = reg.registeredAt || reg.createdAt || null
                  let formattedDate = '-'
                  if (dateVal) {
                    try {
                      const d = new Date(dateVal)
                      if (!isNaN(d.getTime())) {
                        formattedDate = d.toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      }
                    } catch {
                      formattedDate = '-'
                    }
                  }
                  const statusKey = String(reg.status || 'pending').toLowerCase()
                  const StatusIcon = statusIcons[statusKey] || Clock

                  return (
                    <tr key={regId} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{regId}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{participantName}</p>
                        {email && <p className="text-xs text-gray-400">{email}</p>}
                      </td>
                      <td className="px-4 py-3 text-gray-700 max-w-[150px] truncate">
                        {eventName}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{categoryName}</td>
                      <td className="px-4 py-3 font-semibold text-gray-900">
                        {formatIDR(amount)}
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                        {formattedDate}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            statusColors[statusKey] || 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {StatusIcon && <StatusIcon className="h-3 w-3 mr-1" />}
                          {statusKey}
                        </span>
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
  )
}
