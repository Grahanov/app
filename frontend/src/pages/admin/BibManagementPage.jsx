import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Tag,
  Printer,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  Search,
  Filter,
  RefreshCw,
  Clock,
  Layers,
  FileCheck,
  ChevronRight,
  ExternalLink,
  Loader2
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getBIBStats,
  getBIBNumbers,
  generateBIBs,
  assignBIB,
  getPrintJobs,
  createPrintJob,
  completePrintJob,
  getBIBTemplates
} from '../../services/bibService.js'
import { adminGetRegistrations } from '../../services/registrationService.js'

export default function BibManagementPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('numbers') // 'numbers' | 'jobs' | 'assign' | 'templates'
  const [selectedEventId, setSelectedEventId] = useState(1) // Default to Mountain Trail Challenge 2025

  // Filters for BIB numbers
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [searchBib, setSearchBib] = useState('')

  // State for Generate Modal
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [genCategory, setGenCategory] = useState('10K')
  const [genStartNumber, setGenStartNumber] = useState(1001)
  const [genCount, setGenCount] = useState(50)
  const [genPrefix, setGenPrefix] = useState('')

  // State for Create Print Job Modal
  const [showJobModal, setShowJobModal] = useState(false)
  const [jobName, setJobName] = useState('')
  const [selectedRegIds, setSelectedRegIds] = useState([])

  // State for Manual Assign Modal
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [assignRegId, setAssignRegId] = useState('')
  const [assignBibNo, setAssignBibNo] = useState('')

  // Preview BIB modal
  const [previewBib, setPreviewBib] = useState(null)

  // 1. Fetch Stats
  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['bibStats', selectedEventId],
    queryFn: () => getBIBStats(selectedEventId),
    refetchInterval: 15000
  })
  const stats = statsData?.data?.stats || {
    total: 0,
    available: 0,
    assigned: 0,
    printed: 0,
    damaged: 0,
    totalJobs: 0
  }

  // 2. Fetch Numbers
  const { data: numbersData, isLoading: numbersLoading, refetch: refetchNumbers } = useQuery({
    queryKey: ['bibNumbers', selectedEventId, page, statusFilter, searchBib],
    queryFn: () =>
      getBIBNumbers(selectedEventId, {
        page,
        limit: 20,
        status: statusFilter,
        search: searchBib
      }),
    enabled: activeTab === 'numbers'
  })
  const bibItems = numbersData?.data?.items || []
  const pagination = numbersData?.data?.pagination || { page: 1, totalPages: 1, total: 0 }

  // 3. Fetch Print Jobs
  const { data: jobsData, isLoading: jobsLoading, refetch: refetchJobs } = useQuery({
    queryKey: ['bibJobs', selectedEventId],
    queryFn: () => getPrintJobs(selectedEventId),
    enabled: activeTab === 'jobs'
  })
  const printJobs = jobsData?.data?.jobs || []

  // 4. Fetch Templates
  const { data: templatesData } = useQuery({
    queryKey: ['bibTemplates'],
    queryFn: () => getBIBTemplates()
  })
  const templates = templatesData?.data?.templates || []

  // 5. Fetch Registrations for Assignment & Print Job selection
  const { data: registrationsData } = useQuery({
    queryKey: ['adminRegistrationsForBib'],
    queryFn: () => adminGetRegistrations({ limit: 100 }),
    enabled: showJobModal || showAssignModal
  })
  const registrations = registrationsData?.data?.registrations || []

  // Mutations
  const generateMutation = useMutation({
    mutationFn: (data) => generateBIBs(selectedEventId, data),
    onSuccess: (res) => {
      toast.success(res?.message || 'BIB numbers generated successfully!')
      setShowGenerateModal(false)
      queryClient.invalidateQueries(['bibStats'])
      queryClient.invalidateQueries(['bibNumbers'])
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to generate BIB numbers')
    }
  })

  const assignMutation = useMutation({
    mutationFn: (data) => assignBIB(data),
    onSuccess: (res) => {
      toast.success(res?.message || 'BIB assigned successfully!')
      setShowAssignModal(false)
      setAssignRegId('')
      setAssignBibNo('')
      queryClient.invalidateQueries(['bibStats'])
      queryClient.invalidateQueries(['bibNumbers'])
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to assign BIB')
    }
  })

  const createJobMutation = useMutation({
    mutationFn: (data) => createPrintJob(data),
    onSuccess: (res) => {
      toast.success('Print batch job created successfully!')
      setShowJobModal(false)
      setSelectedRegIds([])
      setJobName('')
      queryClient.invalidateQueries(['bibJobs'])
      queryClient.invalidateQueries(['bibStats'])
      setActiveTab('jobs')
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to create print job')
    }
  })

  const completeJobMutation = useMutation({
    mutationFn: (id) => completePrintJob(id),
    onSuccess: () => {
      toast.success('Print job marked as COMPLETED and all BIBs updated!')
      queryClient.invalidateQueries(['bibJobs'])
      queryClient.invalidateQueries(['bibStats'])
      queryClient.invalidateQueries(['bibNumbers'])
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to complete job')
    }
  })

  // Handlers
  const handleGenerateSubmit = (e) => {
    e.preventDefault()
    generateMutation.mutate({
      startNumber: genStartNumber,
      count: genCount,
      prefix: genPrefix
    })
  }

  const handleAssignSubmit = (e) => {
    e.preventDefault()
    if (!assignRegId) {
      toast.error('Please select a registration')
      return
    }
    assignMutation.mutate({
      eventId: selectedEventId,
      registrationId: parseInt(assignRegId),
      bibNo: assignBibNo ? assignBibNo.trim() : undefined
    })
  }

  const handleCreateJobSubmit = (e) => {
    e.preventDefault()
    if (selectedRegIds.length === 0) {
      toast.error('Please select at least one participant with assigned BIB')
      return
    }
    createJobMutation.mutate({
      eventId: selectedEventId,
      name: jobName || `Batch Print #${Date.now().toString().slice(-4)}`,
      registrationIds: selectedRegIds
    })
  }

  const toggleSelectReg = (id) => {
    setSelectedRegIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'AVAILABLE':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">Available</span>
      case 'ASSIGNED':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">Assigned</span>
      case 'PRINTED':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">Printed</span>
      case 'DAMAGED':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-rose-100 text-rose-800">Damaged</span>
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">{status}</span>
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <Tag className="h-7 w-7 text-primary-600" />
            BIB Printing & Management
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Kelola nomor lari (waterproof tyvek), batch printing, barcode/QR code, dan alokasi peserta.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowGenerateModal(true)}
            className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            Generate BIB Stock
          </button>
          <button
            onClick={() => setShowAssignModal(true)}
            className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition-colors"
          >
            <Tag className="h-4 w-4" />
            Assign to Runner
          </button>
          <button
            onClick={() => setShowJobModal(true)}
            className="inline-flex items-center gap-2 bg-gray-900 hover:bg-black text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition-colors"
          >
            <Printer className="h-4 w-4" />
            New Print Job
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-xs font-medium text-gray-500">Total Stock</p>
          <p className="text-2xl font-extrabold text-gray-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-xs font-medium text-blue-600">Available</p>
          <p className="text-2xl font-extrabold text-blue-700 mt-1">{stats.available}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-xs font-medium text-amber-600">Assigned</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">{stats.assigned}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-xs font-medium text-emerald-600">Printed</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.printed}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-xs font-medium text-rose-600">Damaged / Void</p>
          <p className="text-2xl font-extrabold text-rose-700 mt-1">{stats.damaged}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-xs font-medium text-purple-600">Print Jobs</p>
          <p className="text-2xl font-extrabold text-purple-700 mt-1">{stats.totalJobs}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-6">
          <button
            onClick={() => setActiveTab('numbers')}
            className={`pb-3 text-sm font-semibold transition-colors flex items-center gap-2 border-b-2 ${
              activeTab === 'numbers'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Tag className="h-4 w-4" />
            BIB Numbers Inventory ({stats.total})
          </button>
          <button
            onClick={() => setActiveTab('jobs')}
            className={`pb-3 text-sm font-semibold transition-colors flex items-center gap-2 border-b-2 ${
              activeTab === 'jobs'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Printer className="h-4 w-4" />
            Batch Print Jobs ({printJobs.length})
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`pb-3 text-sm font-semibold transition-colors flex items-center gap-2 border-b-2 ${
              activeTab === 'templates'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Layers className="h-4 w-4" />
            Tyvek Layout Templates ({templates.length})
          </button>
        </nav>
      </div>

      {/* TAB 1: BIB Numbers List */}
      {activeTab === 'numbers' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Filters Bar */}
          <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchBib}
                onChange={(e) => {
                  setSearchBib(e.target.value)
                  setPage(1)
                }}
                placeholder="Search BIB number (e.g. 1001)..."
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value)
                    setPage(1)
                  }}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="ALL">All Status</option>
                  <option value="AVAILABLE">Available</option>
                  <option value="ASSIGNED">Assigned</option>
                  <option value="PRINTED">Printed</option>
                  <option value="DAMAGED">Damaged</option>
                </select>
              </div>

              <button
                onClick={() => refetchNumbers()}
                className="p-2 border border-gray-200 rounded-lg hover:bg-gray-100 text-gray-600"
                title="Refresh"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Table */}
          {numbersLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
          ) : bibItems.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              <Tag className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="font-semibold text-gray-700">No BIB numbers found</p>
              <p className="text-xs text-gray-400 mt-1">Try adjusting your search or generate new stock.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-3.5">BIB Number</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Assignment</th>
                    <th className="px-6 py-3.5">Print Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {bibItems.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-6 py-4">
                        <span className="font-mono text-base font-bold text-gray-900 bg-gray-100 px-3 py-1 rounded border border-gray-200">
                          {item.bibNo}
                        </span>
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(item.status)}</td>
                      <td className="px-6 py-4">
                        {item.assignment ? (
                          <div>
                            <span className="font-semibold text-gray-900">
                              Reg #{item.assignment.registrationId}
                            </span>
                            <p className="text-xs text-gray-400">
                              Assigned on{' '}
                              {new Date(item.assignment.assignedAt).toLocaleDateString('id-ID')}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 italic">Not assigned</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {item.assignment ? (
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded ${
                              item.assignment.printStatus === 'PRINTED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : item.assignment.printStatus === 'PRINTING'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {item.assignment.printStatus}
                          </span>
                        ) : (
                          <span className="text-gray-300">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => setPreviewBib(item)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700 bg-primary-50 px-3 py-1.5 rounded-lg border border-primary-100 transition-colors"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Preview Tyvek
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span>
              Showing {(page - 1) * 20 + 1} - {Math.min(page * 20, pagination.total)} of {pagination.total} BIBs
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                className="px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Batch Print Jobs */}
      {activeTab === 'jobs' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Printing Batches & Queue</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Batch print dikirim ke printer thermal / tyvek sheet. Setelah dicetak, tandai sebagai Selesai.
              </p>
            </div>
            <button
              onClick={() => refetchJobs()}
              className="p-2 border border-gray-200 rounded-lg hover:bg-gray-100 text-gray-600"
              title="Refresh"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          {jobsLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
          ) : printJobs.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              <Printer className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="font-semibold text-gray-700">No print jobs in queue</p>
              <p className="text-xs text-gray-400 mt-1">Create a new batch print job to start printing.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {printJobs.map((job) => (
                <div key={job.id} className="p-6 hover:bg-gray-50/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-gray-900 text-base">{job.name}</span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          job.status === 'COMPLETED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {job.status}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">
                      Total BIB: <strong className="text-gray-800">{job.totalBibs}</strong> · Created:{' '}
                      {new Date(job.createdAt).toLocaleString('id-ID')}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {job.items?.slice(0, 10).map((it) => (
                        <span key={it.id} className="font-mono text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded border border-gray-200">
                          {it.bibAssignment?.bibNumber?.bibNo || `BIB#${it.bibAssignmentId}`}
                        </span>
                      ))}
                      {job.items?.length > 10 && (
                        <span className="text-xs text-gray-400 self-center">
                          +{job.items.length - 10} more
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {job.status !== 'COMPLETED' && (
                      <button
                        onClick={() => completeJobMutation.mutate(job.id)}
                        disabled={completeJobMutation.isLoading}
                        className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-semibold transition-colors"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Mark as Completed
                      </button>
                    )}
                    <button
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 border border-gray-300 hover:bg-gray-100 text-gray-700 px-3 py-2 rounded-lg text-xs font-semibold transition-colors"
                    >
                      <Printer className="h-4 w-4" />
                      Print Tyvek Sheets
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Templates */}
      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {templates.map((tpl) => (
            <div key={tpl.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-900 text-base">{tpl.name}</span>
                {tpl.isDefault && (
                  <span className="bg-primary-50 text-primary-700 border border-primary-200 text-xs px-2.5 py-0.5 rounded-full font-semibold">
                    Default
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500">
                Dimensi: <strong>{tpl.width}mm x {tpl.height}mm</strong> (Waterproof Tear-resistant Tyvek Paper)
              </p>

              {/* Visual Preview Box */}
              <div
                className="w-full h-44 rounded-lg border-2 border-dashed border-gray-300 flex flex-col justify-between p-4 shadow-inner"
                style={{ backgroundColor: tpl.design?.background || '#fff' }}
              >
                <div className="flex justify-between items-start">
                  <span
                    className="text-xs font-extrabold uppercase tracking-wider"
                    style={{ color: tpl.design?.headerColor || '#1e3a8a' }}
                  >
                    {tpl.design?.headerText || 'EVENT NAME'}
                  </span>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 bg-gray-200/80 rounded">
                    10K
                  </span>
                </div>

                <div className="text-center">
                  <span
                    className="text-5xl font-black font-mono tracking-tight"
                    style={{ color: tpl.design?.bibColor || '#000' }}
                  >
                    1024
                  </span>
                  <p className="text-xs font-bold text-gray-500 mt-1 uppercase">BUDI SANTOSO</p>
                </div>

                <div className="flex justify-between items-end text-[10px] text-gray-500 font-mono">
                  <span>EMERGENCY: 0812-3456-7890</span>
                  <span className="bg-gray-100 px-1 py-0.5 rounded">QR TIMING</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL 1: Generate Stock */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Generate BIB Stock</h3>
              <p className="text-xs text-gray-500 mt-1">
                Buat penomoran nomor dada otomatis untuk event Mountain Trail Challenge 2025.
              </p>
            </div>

            <form onSubmit={handleGenerateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Prefix (Opsional)</label>
                <input
                  type="text"
                  value={genPrefix}
                  onChange={(e) => setGenPrefix(e.target.value.toUpperCase())}
                  placeholder="Contoh: A, MTC, etc."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Nomor Mulai</label>
                  <input
                    type="number"
                    value={genStartNumber}
                    onChange={(e) => setGenStartNumber(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Jumlah Nomor</label>
                  <input
                    type="number"
                    value={genCount}
                    onChange={(e) => setGenCount(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
                    min="1"
                    max="1000"
                    required
                  />
                </div>
              </div>

              <div className="bg-blue-50 p-3 rounded-lg text-xs text-blue-700">
                Akan membuat nomor: <strong>{genPrefix}{String(genStartNumber).padStart(4, '0')}</strong> s/d{' '}
                <strong>{genPrefix}{String(genStartNumber + genCount - 1).padStart(4, '0')}</strong> ({genCount} nomor).
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={generateMutation.isLoading}
                  className="px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-semibold shadow-sm flex items-center gap-2"
                >
                  {generateMutation.isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Generate Sekarang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Assign BIB */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Alokasikan BIB ke Peserta</h3>
              <p className="text-xs text-gray-500 mt-1">
                Pilih peserta yang telah terkonfirmasi pembayarannya dan pasangkan dengan nomor BIB.
              </p>
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Pilih Peserta Terdaftar</label>
                <select
                  value={assignRegId}
                  onChange={(e) => setAssignRegId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
                  required
                >
                  <option value="">-- Pilih Peserta --</option>
                  {registrations.map((r) => (
                    <option key={r.id} value={r.id}>
                      #{r.id} - {r.fullName} ({r.registrationCode})
                    </option>
                  ))}
                </select>
                {registrations.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1">Belum ada peserta yang mendaftar di sistem.</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Nomor BIB Spesifik (Kosongkan untuk otomatis urut)
                </label>
                <input
                  type="text"
                  value={assignBibNo}
                  onChange={(e) => setAssignBibNo(e.target.value)}
                  placeholder="Misal: 1001"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={assignMutation.isLoading || registrations.length === 0}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold shadow-sm flex items-center gap-2 disabled:opacity-50"
                >
                  {assignMutation.isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Assign BIB
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Create Batch Print Job */}
      {showJobModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Buat Batch Print Job</h3>
              <p className="text-xs text-gray-500 mt-1">
                Kumpulkan daftar peserta untuk dicetak sekaligus pada kertas tyvek waterproof.
              </p>
            </div>

            <form onSubmit={handleCreateJobSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Nama Batch Job</label>
                <input
                  type="text"
                  value={jobName}
                  onChange={(e) => setJobName(e.target.value)}
                  placeholder="Contoh: Batch Cetak 1 - Kategori 10K"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
                  required
                >
                </input>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Pilih Peserta ({selectedRegIds.length} dipilih)
                </label>
                <div className="max-h-56 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100 p-2">
                  {registrations.length === 0 ? (
                    <p className="text-xs text-gray-400 p-3 text-center">Tidak ada pendaftaran peserta.</p>
                  ) : (
                    registrations.map((r) => (
                      <label key={r.id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer text-sm">
                        <input
                          type="checkbox"
                          checked={selectedRegIds.includes(r.id)}
                          onChange={() => toggleSelectReg(r.id)}
                          className="rounded text-primary-600 focus:ring-primary-500 h-4 w-4"
                        />
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900">{r.fullName}</p>
                          <p className="text-xs text-gray-500">
                            {r.registrationCode} · {r.category?.name || '10K'}
                          </p>
                        </div>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowJobModal(false)}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={createJobMutation.isLoading}
                  className="px-5 py-2 bg-gray-900 hover:bg-black text-white rounded-lg text-sm font-semibold shadow-sm flex items-center gap-2"
                >
                  {createJobMutation.isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Mulai Batch Cetak
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Preview Tyvek BIB */}
      {previewBib && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">Preview Desain BIB Tyvek</h3>
              <button
                onClick={() => setPreviewBib(null)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Simulated Real BIB Design */}
            <div className="w-full bg-white border-4 border-black rounded-lg p-6 shadow-md flex flex-col justify-between space-y-6">
              <div className="flex justify-between items-center border-b-2 border-black pb-2">
                <div>
                  <h4 className="font-black text-base tracking-wider text-blue-900">
                    MOUNTAIN TRAIL CHALLENGE 2025
                  </h4>
                  <p className="text-[10px] text-gray-500 font-bold uppercase">WONOSOBO, JAWA TENGAH</p>
                </div>
                <div className="bg-black text-white px-3 py-1 text-sm font-black rounded">
                  25K
                </div>
              </div>

              <div className="text-center py-4">
                <span className="font-mono text-7xl font-black tracking-wider text-black">
                  {previewBib.bibNo}
                </span>
                <p className="text-lg font-extrabold text-gray-800 uppercase mt-2">
                  {previewBib.assignment ? `REG #${previewBib.assignment.registrationId}` : 'AVAILABLE STOCK'}
                </p>
              </div>

              <div className="border-t-2 border-black pt-3 flex justify-between items-center text-xs font-mono">
                <div>
                  <p className="font-bold">EMERGENCY CONTACT:</p>
                  <p className="text-gray-600">+62 812-3456-7890 (HQ)</p>
                </div>
                <div className="text-right">
                  <div className="w-12 h-12 bg-gray-200 border border-gray-400 rounded flex items-center justify-center text-[8px] text-gray-500">
                    QR CODE
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setPreviewBib(null)}
                className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
              >
                Tutup
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-semibold shadow-sm flex items-center gap-2"
              >
                <Printer className="h-4 w-4" />
                Cetak BIB Ini
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
