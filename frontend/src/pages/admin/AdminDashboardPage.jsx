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
  confirmed: 'bg-forest/15 text-forest border border-forest/20',
  pending: 'bg-amber-100 text-amber-800 border border-amber-200',
  cancelled: 'bg-red-100 text-red-700 border border-red-200'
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
      color: 'bg-forest/10 text-forest',
      trend: '+12% this month'
    },
    {
      icon: DollarSign,
      label: 'Total Revenue',
      value: formatIDR(stats.totalRevenue || 0),
      color: 'bg-lime/40 text-forest',
      trend: '+8% this month'
    },
    {
      icon: Calendar,
      label: 'Active Events',
      value: stats.activeEvents?.toString() || '0',
      color: 'bg-moss/20 text-forest',
      trend: '2 upcoming'
    },
    {
      icon: Users,
      label: 'Total Participants',
      value: stats.totalParticipants?.toLocaleString('id-ID') || '0',
      color: 'bg-ink/10 text-ink',
      trend: '+245 today'
    }
  ]

  return (
    <div>
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest/10 border border-forest/20 text-forest text-xs font-heading font-bold uppercase tracking-wider mb-2">
          <span>↟</span>
          <span>North Bandung Trail Operations</span>
        </div>
        <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-ink">Admin Dashboard</h1>
        <p className="text-muted text-sm mt-1">Overview of all trail race events, registrations & highland runners</p>
      </div>

      {/* Stat Cards */}
      {statsLoading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-forest" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map(({ icon: Icon, label, value, color, trend }) => (
            <div
              key={label}
              className="bg-paper rounded-2xl border border-ink/10 shadow-sm hover:shadow-md transition-all p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-2.5 rounded-xl ${color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex items-center text-xs font-semibold text-forest">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  {trend}
                </div>
              </div>
              <p className="font-heading text-2xl font-extrabold text-ink mb-1">{value}</p>
              <p className="text-xs font-medium uppercase tracking-wider text-muted font-heading">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Recent Registrations */}
      <div className="bg-paper rounded-2xl border border-ink/10 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-ink/10 flex items-center justify-between bg-cream/30">
          <div>
            <h2 className="font-heading text-base font-bold text-ink">Recent Registrations</h2>
            <p className="text-xs text-muted">Latest trail participant sign-ups</p>
          </div>
          <span className="text-[11px] font-heading font-semibold text-forest bg-forest/10 border border-forest/15 px-2.5 py-1 rounded-full">
            Last 5 entries
          </span>
        </div>

        {regsLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-forest" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream/50 border-b border-ink/10">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-heading font-bold uppercase tracking-wider text-muted">ID</th>
                  <th className="px-4 py-3 text-left text-xs font-heading font-bold uppercase tracking-wider text-muted">Participant</th>
                  <th className="px-4 py-3 text-left text-xs font-heading font-bold uppercase tracking-wider text-muted">Event</th>
                  <th className="px-4 py-3 text-left text-xs font-heading font-bold uppercase tracking-wider text-muted">Category</th>
                  <th className="px-4 py-3 text-left text-xs font-heading font-bold uppercase tracking-wider text-muted">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-heading font-bold uppercase tracking-wider text-muted">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-heading font-bold uppercase tracking-wider text-muted">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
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
                    <tr key={regId} className="hover:bg-cream/40 transition-colors">
                      <td className="px-4 py-3.5 font-mono text-xs text-muted font-medium">{regId}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-heading font-bold text-ink">{participantName}</p>
                        {email && <p className="text-xs text-muted">{email}</p>}
                      </td>
                      <td className="px-4 py-3.5 text-ink font-medium max-w-[150px] truncate">
                        {eventName}
                      </td>
                      <td className="px-4 py-3.5 text-muted">{categoryName}</td>
                      <td className="px-4 py-3.5 font-heading font-bold text-forest">
                        {formatIDR(amount)}
                      </td>
                      <td className="px-4 py-3.5 text-muted text-xs whitespace-nowrap">
                        {formattedDate}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-heading font-bold capitalize ${
                            statusColors[statusKey] || 'bg-cream text-muted border border-ink/10'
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
