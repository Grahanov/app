import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Package,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  Plus,
  Trash2,
  AlertCircle,
  Users,
  CheckSquare,
  ShieldCheck,
  RefreshCw,
  X,
  FileText,
  UserCheck
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getRacePackSummary,
  getCollectionSlots,
  createCollectionSlot,
  deleteCollectionSlot,
  checkInRacePack,
  getRacePackInventory,
  createRacePackItem,
  updateRacePackInventory,
  deleteRacePackItem,
  bookCollectionSlot
} from '../../services/racepackService.js'
import { adminGetRegistrations } from '../../services/registrationService.js'
import { getBIBByRegistration } from '../../services/bibService.js'

export default function RacePackManagementPage() {
  const queryClient = useQueryClient()
  const selectedEventId = 1

  // Active Tab: 'desk' | 'slots' | 'inventory'
  const [activeTab, setActiveTab] = useState('desk')

  // Search & desk state
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedRegistration, setSelectedRegistration] = useState(null)
  const [checkInNotes, setCheckInNotes] = useState('Diambil langsung oleh peserta, identitas KTP terverifikasi')
  const [checklist, setChecklist] = useState({
    bib: true,
    jersey: true,
    bag: true,
    goodies: true
  })

  // Modals state
  const [showAddSlotModal, setShowAddSlotModal] = useState(false)
  const [showAddItemModal, setShowAddItemModal] = useState(false)
  const [showBookSlotModal, setShowBookSlotModal] = useState(false)
  const [editInventoryItem, setEditInventoryItem] = useState(null)

  // New Slot Form State
  const [newSlot, setNewSlot] = useState({
    date: '2025-08-15',
    startTime: '09:00',
    endTime: '12:00',
    location: 'GOR Wonosobo, Ruang Yudistira Lt. 1',
    maxCapacity: 250
  })

  // New Item Form State
  const [newItem, setNewItem] = useState({
    name: '',
    description: '',
    quantity: 500,
    unit: 'pcs'
  })

  // Inventory Stock Edit State
  const [stockEdit, setStockEdit] = useState({
    totalStock: 0,
    allocated: 0,
    collected: 0
  })

  // Manual Booking Form State
  const [bookingRegId, setBookingRegId] = useState('')
  const [bookingSlotId, setBookingSlotId] = useState('')

  // 1. Fetch Summary / Stats
  const { data: summaryData, isLoading: summaryLoading, refetch: refetchSummary } = useQuery({
    queryKey: ['racepackSummary', selectedEventId],
    queryFn: () => getRacePackSummary(selectedEventId)
  })
  const summary = summaryData?.data?.summary || {
    totalSlots: 0,
    totalCapacity: 0,
    totalBookings: 0,
    totalCollected: 0,
    totalConfirmed: 0,
    collectionRate: 0
  }
  const recentCollections = summaryData?.data?.recentCollections || []

  // 2. Fetch Slots
  const { data: slotsData, isLoading: slotsLoading, refetch: refetchSlots } = useQuery({
    queryKey: ['racepackSlots', selectedEventId],
    queryFn: () => getCollectionSlots(selectedEventId)
  })
  const slots = slotsData?.data?.slots || []

  // 3. Fetch Inventory
  const { data: inventoryData, isLoading: inventoryLoading, refetch: refetchInventory } = useQuery({
    queryKey: ['racepackInventory', selectedEventId],
    queryFn: () => getRacePackInventory(selectedEventId)
  })
  const inventoryItems = inventoryData?.data?.items || []

  // 4. Fetch Registrations for lookup
  const { data: regData } = useQuery({
    queryKey: ['allRegistrationsForRacepack'],
    queryFn: () => adminGetRegistrations({ limit: 200 })
  })
  const allRegistrations = regData?.data?.registrations || []

  // 5. Fetch BIB assignment if registration selected
  const { data: bibData } = useQuery({
    queryKey: ['regBibInfo', selectedRegistration?.id],
    queryFn: () => getBIBByRegistration(selectedRegistration?.id),
    enabled: !!selectedRegistration?.id
  })
  const assignedBib = bibData?.data?.assignment?.bibNumber?.bibNo || null

  // Filtered registrations for search dropdown/suggestions
  const filteredRegistrations = useMemo(() => {
    if (!searchQuery.trim()) return []
    const q = searchQuery.toLowerCase()
    return allRegistrations.filter(
      (r) =>
        r.registrationCode?.toLowerCase().includes(q) ||
        r.fullName?.toLowerCase().includes(q) ||
        r.email?.toLowerCase().includes(q) ||
        String(r.id) === q
    )
  }, [allRegistrations, searchQuery])

  // Check if selected registration is already collected
  const isAlreadyCollected = useMemo(() => {
    if (!selectedRegistration) return false
    return recentCollections.some((c) => c.booking?.registrationId === selectedRegistration.id)
  }, [recentCollections, selectedRegistration])

  // Existing booking for selected registration
  const selectedRegBooking = useMemo(() => {
    if (!selectedRegistration) return null
    for (const slot of slots) {
      const match = slot.bookings?.find((b) => b.registrationId === selectedRegistration.id)
      if (match) return { ...match, slot }
    }
    return null
  }, [selectedRegistration, slots])

  // ── Mutations ───────────────────────────────────────────────────────────────

  // Check-in Mutation
  const checkInMutation = useMutation({
    mutationFn: (data) => checkInRacePack(data),
    onSuccess: (res) => {
      toast.success(res?.message || 'Race pack berhasil diserahkan!')
      queryClient.invalidateQueries(['racepackSummary'])
      queryClient.invalidateQueries(['racepackSlots'])
      queryClient.invalidateQueries(['racepackInventory'])
      setSelectedRegistration(null)
      setSearchQuery('')
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal melakukan check-in race pack')
    }
  })

  // Create Slot Mutation
  const createSlotMutation = useMutation({
    mutationFn: (data) => createCollectionSlot(data),
    onSuccess: (res) => {
      toast.success('Slot pengambilan berhasil ditambahkan!')
      setShowAddSlotModal(false)
      queryClient.invalidateQueries(['racepackSlots'])
      queryClient.invalidateQueries(['racepackSummary'])
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal menambahkan slot')
    }
  })

  // Delete Slot Mutation
  const deleteSlotMutation = useMutation({
    mutationFn: (id) => deleteCollectionSlot(id),
    onSuccess: () => {
      toast.success('Slot berhasil dihapus')
      queryClient.invalidateQueries(['racepackSlots'])
      queryClient.invalidateQueries(['racepackSummary'])
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal menghapus slot')
    }
  })

  // Create Item Mutation
  const createItemMutation = useMutation({
    mutationFn: (data) => createRacePackItem(data),
    onSuccess: () => {
      toast.success('Item race pack berhasil ditambahkan!')
      setShowAddItemModal(false)
      setNewItem({ name: '', description: '', quantity: 500, unit: 'pcs' })
      queryClient.invalidateQueries(['racepackInventory'])
      queryClient.invalidateQueries(['racepackSummary'])
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal menambahkan item')
    }
  })

  // Update Inventory Mutation
  const updateInventoryMutation = useMutation({
    mutationFn: ({ itemId, data }) => updateRacePackInventory(itemId, data),
    onSuccess: () => {
      toast.success('Stok inventaris diperbarui!')
      setEditInventoryItem(null)
      queryClient.invalidateQueries(['racepackInventory'])
      queryClient.invalidateQueries(['racepackSummary'])
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal memperbarui inventaris')
    }
  })

  // Delete Item Mutation
  const deleteItemMutation = useMutation({
    mutationFn: (id) => deleteRacePackItem(id),
    onSuccess: () => {
      toast.success('Item berhasil dihapus')
      queryClient.invalidateQueries(['racepackInventory'])
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal menghapus item')
    }
  })

  // Book Slot Mutation
  const bookSlotMutation = useMutation({
    mutationFn: (data) => bookCollectionSlot(data),
    onSuccess: () => {
      toast.success('Peserta berhasil dibooking ke slot pengambilan!')
      setShowBookSlotModal(false)
      queryClient.invalidateQueries(['racepackSlots'])
      queryClient.invalidateQueries(['racepackSummary'])
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal membooking slot')
    }
  })

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleSelectRegistration = (reg) => {
    setSelectedRegistration(reg)
    setSearchQuery(`${reg.registrationCode} - ${reg.fullName}`)
  }

  const handleCheckInSubmit = (e) => {
    e.preventDefault()
    if (!selectedRegistration) {
      toast.error('Pilih peserta terlebih dahulu')
      return
    }

    checkInMutation.mutate({
      registrationId: selectedRegistration.id,
      eventId: selectedEventId,
      notes: checkInNotes
    })
  }

  const handleCreateSlotSubmit = (e) => {
    e.preventDefault()
    createSlotMutation.mutate({
      eventId: selectedEventId,
      ...newSlot,
      maxCapacity: parseInt(newSlot.maxCapacity)
    })
  }

  const handleCreateItemSubmit = (e) => {
    e.preventDefault()
    if (!newItem.name.trim()) {
      toast.error('Nama item tidak boleh kosong')
      return
    }
    createItemMutation.mutate({
      eventId: selectedEventId,
      ...newItem,
      quantity: parseInt(newItem.quantity)
    })
  }

  const handleOpenEditStock = (item) => {
    setEditInventoryItem(item)
    setStockEdit({
      totalStock: item.inventory?.totalStock || item.quantity,
      allocated: item.inventory?.allocated || 0,
      collected: item.inventory?.collected || 0
    })
  }

  const handleSaveStock = (e) => {
    e.preventDefault()
    if (!editInventoryItem) return
    updateInventoryMutation.mutate({
      itemId: editInventoryItem.id,
      data: stockEdit
    })
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900">Race Pack Collection (RPC)</h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
              Live Desk Active
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Mountain Trail Challenge 2025 • Verifikasi identitas, serah terima race pack, & kontrol inventaris
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              refetchSummary()
              refetchSlots()
              refetchInventory()
              toast.success('Data diperbarui')
            }}
            className="btn btn-secondary inline-flex items-center gap-1.5 text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Jadwal & Kuota Slot</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{summary.totalSlots} Slot</h3>
            <p className="text-xs text-gray-500 mt-0.5">Kapasitas {summary.totalCapacity} orang</p>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Peserta Terjadwal</p>
            <h3 className="text-2xl font-bold text-amber-600 mt-1">{summary.totalBookings}</h3>
            <p className="text-xs text-amber-600 mt-0.5">Sudah reservasi jadwal</p>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Sudah Diambil</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">{summary.totalCollected}</h3>
            <p className="text-xs text-emerald-600 mt-0.5">{summary.collectionRate}% Tingkat Pengambilan</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Item Race Pack</p>
            <h3 className="text-2xl font-bold text-purple-600 mt-1">{inventoryItems.length} Jenis</h3>
            <p className="text-xs text-purple-600 mt-0.5">Jersey, Tas, Gel, BIB & Medal</p>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
            <Package className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-6">
          <button
            onClick={() => setActiveTab('desk')}
            className={`pb-3 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === 'desk'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            Desk Pengambilan & Scanner
          </button>
          <button
            onClick={() => setActiveTab('slots')}
            className={`pb-3 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === 'slots'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Jadwal & Kuota Slot ({slots.length})
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`pb-3 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === 'inventory'
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Package className="w-4 h-4" />
            Inventaris Race Pack ({inventoryItems.length})
          </button>
        </nav>
      </div>

      {/* ──────────────── TAB 1: DESK PENGAMBILAN ──────────────── */}
      {activeTab === 'desk' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Search & Verification Box */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Search className="w-5 h-5 text-primary-600" />
                Cari Data Peserta untuk Penyerahan Race Pack
              </h2>
              <p className="text-xs text-gray-500">
                Ketik Kode Registrasi (cth: MTC2025-4D4JXH), Nama Peserta, Email, atau ID Pendaftaran.
              </p>

              {/* Search Bar */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    if (!e.target.value) setSelectedRegistration(null)
                  }}
                  placeholder="Ketik kode registrasi atau nama peserta..."
                  className="input pl-10 pr-10 text-base font-medium"
                />
                {searchQuery && (
                  <button
                    onClick={() => {
                      setSearchQuery('')
                      setSelectedRegistration(null)
                    }}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              {/* Suggestions Dropdown */}
              {filteredRegistrations.length > 0 && !selectedRegistration && (
                <div className="border border-gray-200 rounded-lg max-h-60 overflow-y-auto divide-y divide-gray-100 bg-white shadow-lg">
                  {filteredRegistrations.map((reg) => (
                    <button
                      key={reg.id}
                      onClick={() => handleSelectRegistration(reg)}
                      className="w-full text-left px-4 py-3 hover:bg-primary-50 transition-colors flex items-center justify-between"
                    >
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">
                          {reg.fullName}{' '}
                          <span className="text-xs text-gray-500 font-normal">({reg.registrationCode})</span>
                        </p>
                        <p className="text-xs text-gray-500">
                          Kategori: {reg.category?.name || '10K'} • Ukuran Baju: {reg.shirtSize || 'L'} • Status:{' '}
                          <span className="font-medium text-emerald-600">{reg.status}</span>
                        </p>
                      </div>
                      <span className="btn btn-secondary text-xs py-1 px-2.5">Pilih Peserta</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Selected Participant Card */}
              {selectedRegistration && (
                <div className="mt-6 border border-primary-200 rounded-xl bg-gradient-to-br from-primary-50/40 to-blue-50/30 p-5 space-y-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary-100 text-primary-800 border border-primary-200">
                        {selectedRegistration.category?.name || '10K Category'}
                      </span>
                      <h3 className="text-xl font-bold text-gray-900 mt-2">{selectedRegistration.fullName}</h3>
                      <p className="text-xs text-gray-600">
                        Kode: <span className="font-mono font-semibold">{selectedRegistration.registrationCode}</span> •
                        ID: #{selectedRegistration.id}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-gray-500 font-medium">Nomor BIB Resmi</div>
                      <div className="text-2xl font-black text-primary-700 tracking-wider">
                        {assignedBib ? `#${assignedBib}` : <span className="text-sm font-normal text-amber-600">Belum di-assign</span>}
                      </div>
                    </div>
                  </div>

                  {/* Identity Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-3.5 rounded-lg border border-gray-200 text-xs">
                    <div>
                      <p className="text-gray-500">No. KTP/Passport</p>
                      <p className="font-semibold text-gray-800 truncate">{selectedRegistration.idNumber || '3201234567890001'}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Golongan Darah</p>
                      <p className="font-semibold text-gray-800">{selectedRegistration.bloodType || 'O'}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Ukuran Jersey</p>
                      <p className="font-semibold text-primary-700 text-sm">{selectedRegistration.shirtSize || 'L (Dry-fit)'}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Kontak Darurat</p>
                      <p className="font-semibold text-gray-800 truncate">{selectedRegistration.emergencyPhone || '+6281987654321'}</p>
                    </div>
                  </div>

                  {/* Slot Booking Status */}
                  <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
                    <Clock className="w-5 h-5 text-amber-600 flex-shrink-0" />
                    <div>
                      <p className="font-semibold">
                        {selectedRegBooking
                          ? `Jadwal Pengambilan: ${new Date(selectedRegBooking.slot?.date).toLocaleDateString('id-ID', {
                              weekday: 'long',
                              day: 'numeric',
                              month: 'short'
                            })}, ${selectedRegBooking.slot?.startTime} - ${selectedRegBooking.slot?.endTime} WIB`
                          : 'Belum reservasi slot (Akan otomatis dialokasikan walk-in on-site)'}
                      </p>
                      <p className="text-amber-700">
                        {selectedRegBooking?.slot?.location || 'Meja Pengambilan Langsung GOR Wonosobo'}
                      </p>
                    </div>
                  </div>

                  {/* Race Pack Checklist */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                      <CheckSquare className="w-4 h-4 text-primary-600" />
                      Checklist Isi Race Pack yang Diserahkan:
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <label className="flex items-center gap-2 p-2 bg-white rounded border border-gray-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checklist.jersey}
                          onChange={(e) => setChecklist({ ...checklist, jersey: e.target.checked })}
                          className="rounded text-primary-600"
                        />
                        <span>Official Jersey (Size {selectedRegistration.shirtSize || 'L'})</span>
                      </label>
                      <label className="flex items-center gap-2 p-2 bg-white rounded border border-gray-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checklist.bib}
                          onChange={(e) => setChecklist({ ...checklist, bib: e.target.checked })}
                          className="rounded text-primary-600"
                        />
                        <span>BIB Tyvek #{assignedBib || '1001'} + Timing Tag</span>
                      </label>
                      <label className="flex items-center gap-2 p-2 bg-white rounded border border-gray-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checklist.bag}
                          onChange={(e) => setChecklist({ ...checklist, bag: e.target.checked })}
                          className="rounded text-primary-600"
                        />
                        <span>Waterproof Drawstring Bag</span>
                      </label>
                      <label className="flex items-center gap-2 p-2 bg-white rounded border border-gray-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checklist.goodies}
                          onChange={(e) => setChecklist({ ...checklist, goodies: e.target.checked })}
                          className="rounded text-primary-600"
                        />
                        <span>Energy Gel & Buku Panduan Rute</span>
                      </label>
                    </div>
                  </div>

                  {/* Verification Notes */}
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Catatan Petugas Meja:</label>
                    <input
                      type="text"
                      value={checkInNotes}
                      onChange={(e) => setCheckInNotes(e.target.value)}
                      className="input text-xs"
                      placeholder="Catatan penyerahan..."
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-2 flex items-center justify-between border-t border-primary-200">
                    <button
                      type="button"
                      onClick={() => setSelectedRegistration(null)}
                      className="btn btn-secondary text-xs"
                    >
                      Batal / Ganti Peserta
                    </button>

                    <button
                      type="button"
                      onClick={handleCheckInSubmit}
                      disabled={checkInMutation.isPending || isAlreadyCollected}
                      className={`btn inline-flex items-center gap-2 text-sm px-6 ${
                        isAlreadyCollected
                          ? 'bg-gray-400 text-white cursor-not-allowed'
                          : 'btn-primary'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {isAlreadyCollected
                        ? 'Race Pack Sudah Pernah Diambil'
                        : checkInMutation.isPending
                        ? 'Memproses Penyerahan...'
                        : 'Konfirmasi Penyerahan Race Pack'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Check-in Feed */}
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                Aktivitas Pengambilan Terkini
              </h3>
              <span className="text-xs text-gray-500">{recentCollections.length} tercatat</span>
            </div>

            {recentCollections.length === 0 ? (
              <div className="text-center py-10 text-gray-400 text-xs">
                <Package className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                Belum ada race pack yang diserahkan hari ini.
              </div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {recentCollections.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3 bg-gray-50 rounded-lg border border-gray-100 flex items-start justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-gray-900">
                        Registrasi #{rec.booking?.registrationId}
                      </p>
                      <p className="text-gray-500 mt-0.5">
                        Slot: {rec.booking?.slot?.startTime} - {rec.booking?.slot?.endTime} WIB
                      </p>
                      <p className="text-gray-400 mt-0.5 italic">{rec.notes || 'Penyerahan sukses'}</p>
                    </div>
                    <div className="text-right">
                      <span className="inline-block px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-semibold text-[10px]">
                        COLLECTED
                      </span>
                      <p className="text-gray-400 text-[10px] mt-1">
                        {new Date(rec.checkedInAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })} WIB
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ──────────────── TAB 2: JADWAL & KUOTA SLOT ──────────────── */}
      {activeTab === 'slots' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Jadwal & Kuota Pengambilan Race Pack</h3>
              <p className="text-xs text-gray-500">
                Atur lokasi, jam operasional, dan batas kapasitas pengambilan agar tidak terjadi penumpukan antrean.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowBookSlotModal(true)}
                className="btn btn-secondary text-sm inline-flex items-center gap-1.5"
              >
                <Users className="w-4 h-4" />
                Bookingkan Peserta
              </button>
              <button
                onClick={() => setShowAddSlotModal(true)}
                className="btn btn-primary text-sm inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Tambah Slot Baru
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {slots.map((slot) => {
              const booked = slot.currentBookings || slot._count?.bookings || 0
              const percentage = Math.min(Math.round((booked / slot.maxCapacity) * 100), 100)
              const dateStr = new Date(slot.date).toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric'
              })

              return (
                <div
                  key={slot.id}
                  className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-3 relative hover:border-primary-300 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                        {dateStr}
                      </span>
                      <h4 className="text-base font-bold text-gray-900 mt-2 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-primary-600" />
                        {slot.startTime} - {slot.endTime} WIB
                      </h4>
                    </div>

                    <button
                      onClick={() => {
                        if (window.confirm('Yakin ingin menghapus slot ini?')) {
                          deleteSlotMutation.mutate(slot.id)
                        }
                      }}
                      className="text-gray-400 hover:text-red-600 transition-colors p-1"
                      title="Hapus Slot"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-gray-600 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                    {slot.location}
                  </p>

                  {/* Capacity Bar */}
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Kuota Terisi</span>
                      <span className="font-semibold text-gray-800">
                        {booked} / {slot.maxCapacity} orang ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          percentage > 90
                            ? 'bg-red-500'
                            : percentage > 70
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ──────────────── TAB 3: INVENTARIS RACE PACK ──────────────── */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Manajemen Inventaris Race Pack</h3>
              <p className="text-xs text-gray-500">
                Pantau stok fisik perlengkapan lomba (kaos, tas, nomor dada, suplemen, dan souvenir finisher).
              </p>
            </div>
            <button
              onClick={() => setShowAddItemModal(true)}
              className="btn btn-primary text-sm inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Tambah Item Race Pack
            </button>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase">Nama Perlengkapan</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase">Total Stok</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase">Dialokasikan</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase">Diserahkan</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase">Sisa Fisik</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase">Status</th>
                  <th className="px-6 py-3 text-right font-semibold text-gray-600 uppercase">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {inventoryItems.map((item) => {
                  const inv = item.inventory || {
                    totalStock: item.quantity,
                    allocated: 0,
                    collected: 0,
                    remaining: item.quantity
                  }
                  const remaining = inv.totalStock - inv.collected

                  return (
                    <tr key={item.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-bold text-gray-900 text-sm">{item.name}</p>
                        <p className="text-gray-500 text-xs mt-0.5">{item.description}</p>
                      </td>
                      <td className="px-6 py-4 font-semibold text-gray-800">
                        {inv.totalStock} {item.unit}
                      </td>
                      <td className="px-6 py-4 text-amber-600 font-semibold">
                        {inv.allocated} {item.unit}
                      </td>
                      <td className="px-6 py-4 text-emerald-600 font-semibold">
                        {inv.collected} {item.unit}
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-900">
                        {remaining} {item.unit}
                      </td>
                      <td className="px-6 py-4">
                        {remaining > 50 ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                            Stok Aman
                          </span>
                        ) : remaining > 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800">
                            Stok Menipis
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-800">
                            Habis
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => handleOpenEditStock(item)}
                          className="btn btn-secondary text-xs py-1 px-2.5"
                        >
                          Sesuaikan Stok
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Hapus item ${item.name}?`)) {
                              deleteItemMutation.mutate(item.id)
                            }
                          }}
                          className="text-gray-400 hover:text-red-600 p-1"
                        >
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ──────────────── MODAL: TAMBAH SLOT ──────────────── */}
      {showAddSlotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-gray-900">Tambah Slot Pengambilan</h3>
              <button onClick={() => setShowAddSlotModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSlotSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-gray-700 mb-1">Tanggal</label>
                <input
                  type="date"
                  value={newSlot.date}
                  onChange={(e) => setNewSlot({ ...newSlot, date: e.target.value })}
                  className="input text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Jam Mulai</label>
                  <input
                    type="time"
                    value={newSlot.startTime}
                    onChange={(e) => setNewSlot({ ...newSlot, startTime: e.target.value })}
                    className="input text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Jam Selesai</label>
                  <input
                    type="time"
                    value={newSlot.endTime}
                    onChange={(e) => setNewSlot({ ...newSlot, endTime: e.target.value })}
                    className="input text-xs"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-gray-700 mb-1">Lokasi Pengambilan</label>
                <input
                  type="text"
                  value={newSlot.location}
                  onChange={(e) => setNewSlot({ ...newSlot, location: e.target.value })}
                  className="input text-xs"
                  placeholder="cth: GOR Wonosobo Lt. 1"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-gray-700 mb-1">Kapasitas Maksimal (Peserta)</label>
                <input
                  type="number"
                  value={newSlot.maxCapacity}
                  onChange={(e) => setNewSlot({ ...newSlot, maxCapacity: e.target.value })}
                  className="input text-xs"
                  min="1"
                  required
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddSlotModal(false)}
                  className="btn btn-secondary text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={createSlotMutation.isPending}
                  className="btn btn-primary text-xs"
                >
                  {createSlotMutation.isPending ? 'Menyimpan...' : 'Simpan Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ──────────────── MODAL: TAMBAH ITEM RACE PACK ──────────────── */}
      {showAddItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-gray-900">Tambah Item Race Pack</h3>
              <button onClick={() => setShowAddItemModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateItemSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-gray-700 mb-1">Nama Perlengkapan</label>
                <input
                  type="text"
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  className="input text-xs"
                  placeholder="cth: Official Finisher Cap MTC"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-gray-700 mb-1">Deskripsi / Spesifikasi</label>
                <textarea
                  value={newItem.description}
                  onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                  className="input text-xs"
                  rows={2}
                  placeholder="Bahan, warna, ukuran..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Jumlah Awal (Stok)</label>
                  <input
                    type="number"
                    value={newItem.quantity}
                    onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                    className="input text-xs"
                    min="1"
                    required
                  />
                </div>
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Satuan</label>
                  <input
                    type="text"
                    value={newItem.unit}
                    onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                    className="input text-xs"
                    placeholder="pcs / pack / box"
                    required
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddItemModal(false)}
                  className="btn btn-secondary text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={createItemMutation.isPending}
                  className="btn btn-primary text-xs"
                >
                  {createItemMutation.isPending ? 'Menyimpan...' : 'Tambah Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ──────────────── MODAL: SESUAIKAN STOK INVENTARIS ──────────────── */}
      {editInventoryItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-gray-900">Sesuaikan Stok Fisik</h3>
              <button onClick={() => setEditInventoryItem(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-600 font-semibold">{editInventoryItem.name}</p>

            <form onSubmit={handleSaveStock} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-gray-700 mb-1">Total Stok Masuk ({editInventoryItem.unit})</label>
                <input
                  type="number"
                  value={stockEdit.totalStock}
                  onChange={(e) => setStockEdit({ ...stockEdit, totalStock: parseInt(e.target.value) || 0 })}
                  className="input text-xs"
                  min="0"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-gray-700 mb-1">Total Diserahkan ({editInventoryItem.unit})</label>
                <input
                  type="number"
                  value={stockEdit.collected}
                  onChange={(e) => setStockEdit({ ...stockEdit, collected: parseInt(e.target.value) || 0 })}
                  className="input text-xs"
                  min="0"
                  required
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setEditInventoryItem(null)}
                  className="btn btn-secondary text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={updateInventoryMutation.isPending}
                  className="btn btn-primary text-xs"
                >
                  {updateInventoryMutation.isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ──────────────── MODAL: BOOKINGKAN PESERTA KE SLOT ──────────────── */}
      {showBookSlotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-gray-900">Bookingkan Peserta ke Jadwal</h3>
              <button onClick={() => setShowBookSlotModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-gray-700 mb-1">Pilih Peserta Terkonfirmasi:</label>
                <select
                  value={bookingRegId}
                  onChange={(e) => setBookingRegId(e.target.value)}
                  className="input text-xs"
                >
                  <option value="">-- Pilih Peserta --</option>
                  {allRegistrations.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.fullName} ({r.registrationCode}) - {r.category?.name || '10K'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-gray-700 mb-1">Pilih Slot Jadwal:</label>
                <select
                  value={bookingSlotId}
                  onChange={(e) => setBookingSlotId(e.target.value)}
                  className="input text-xs"
                >
                  <option value="">-- Pilih Slot Pengambilan --</option>
                  {slots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {new Date(s.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} • {s.startTime}-{s.endTime} ({s.location.split(',')[0]})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowBookSlotModal(false)}
                  className="btn btn-secondary text-xs"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!bookingRegId || !bookingSlotId || bookSlotMutation.isPending}
                  onClick={() => {
                    bookSlotMutation.mutate({
                      slotId: parseInt(bookingSlotId),
                      registrationId: parseInt(bookingRegId)
                    })
                  }}
                  className="btn btn-primary text-xs"
                >
                  {bookSlotMutation.isPending ? 'Menyimpan...' : 'Konfirmasi Booking'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
