import { useState, useRef, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Calendar,
  MapPin,
  Users,
  Search,
  Plus,
  Edit,
  Trash2,
  Eye,
  X,
  Check,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Filter,
  DollarSign,
  Mountain,
  Globe,
  Mail,
  Phone,
  Instagram,
  Clock,
  Layers,
  Sparkles,
  Award,
  Tag,
  UploadCloud,
  RefreshCw,
  Image as ImageIcon
} from 'lucide-react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import eventService from '../../services/eventService.js'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import provinces from '../../data/provinces.js'
import { formatIDR } from '../../utils/currency.js'
import { formatDate, formatDateShort } from '../../utils/date.js'

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Semua Status' },
  { value: 'REGISTRATION_OPEN', label: 'Pendaftaran Buka' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'REGISTRATION_CLOSED', label: 'Pendaftaran Tutup' },
  { value: 'ONGOING', label: 'Sedang Berlangsung' },
  { value: 'COMPLETED', label: 'Selesai' },
  { value: 'CANCELLED', label: 'Dibatalkan' }
]

const EDITABLE_STATUSES = [
  'DRAFT',
  'REGISTRATION_OPEN',
  'REGISTRATION_CLOSED',
  'ONGOING',
  'COMPLETED',
  'CANCELLED'
]

function generateSlug(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function formatDateForInput(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return ''
  return d.toISOString().split('T')[0]
}

/**
 * Resize and optimize image according to web standards
 * Default: max 1200x800px, quality 0.82, outputs WebP/JPEG dataUrl
 */
function resizeAndOptimizeImage(file, maxWidth = 1200, maxHeight = 800, quality = 0.82) {
  return new Promise((resolve, reject) => {
    // Validate MIME type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
    if (!validTypes.includes(file.type)) {
      return reject(new Error('Format file tidak didukung! Gunakan file JPG, PNG, atau WebP.'))
    }

    // Validate size limit (10MB raw file before resizing)
    const MAX_SIZE = 10 * 1024 * 1024
    if (file.size > MAX_SIZE) {
      return reject(new Error('Ukuran file awal melebihi batas maksimal 10MB!'))
    }

    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = (e) => {
      const img = new window.Image()
      img.src = e.target.result
      img.onload = () => {
        let width = img.width
        let height = img.height

        // Sizing according to web standard preserving aspect ratio
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, width, height)

        // Web standard optimization:
        // Use JPEG or WebP for photos (banners) to keep payload ~100-250KB.
        // For small images (logos <= 400px), PNG is preserved if transparency is needed.
        let outputMime = 'image/jpeg'
        if (file.type === 'image/png' && maxWidth <= 400) {
          outputMime = 'image/png'
        } else if (file.type === 'image/webp') {
          outputMime = 'image/webp'
        }

        let dataUrl = canvas.toDataURL(outputMime, quality)

        // Fallback if dataURL is still unexpectedly huge (> 2MB): re-compress with JPEG
        if (dataUrl.length > 2 * 1024 * 1024) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.72)
        }

        resolve({
          dataUrl,
          originalSize: file.size,
          width,
          height,
          name: file.name
        })
      }
      img.onerror = () => reject(new Error('Gagal memproses file gambar.'))
    }
    reader.onerror = () => reject(new Error('Gagal membaca file dari perangkat.'))
  })
}

function EventImageUploader({
  label,
  description,
  value,
  onChange,
  maxWidth = 1200,
  maxHeight = 800,
  folder = 'events',
  presetImage = '/image/gunung_bandung.jpg'
}) {
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgressText, setUploadProgressText] = useState('')
  const fileInputRef = useRef(null)

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setIsUploading(true)
      setUploadProgressText('Memproses & mengoptimasi gambar...')

      // 1. Client-side validation & resizing to web standard
      const optimized = await resizeAndOptimizeImage(file, maxWidth, maxHeight, 0.85)

      setUploadProgressText('Mengunggah ke server...')

      // 2. Upload to backend
      const res = await eventService.uploadImage(optimized.dataUrl, folder)
      const serverUrl = res?.data?.url || res?.url

      if (serverUrl) {
        onChange(serverUrl)
        toast.success(`${label} berhasil diunggah (${optimized.width}×${optimized.height}px, WebP standard)!`)
      } else {
        throw new Error('Server tidak mengembalikan URL gambar yang valid')
      }
    } catch (err) {
      toast.error(err.message || 'Gagal mengunggah gambar')
    } finally {
      setIsUploading(false)
      setUploadProgressText('')
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-heading font-bold uppercase tracking-wider text-ink">
          {label}
        </label>
        <span className="text-[11px] text-muted">
          Maks 5MB · Filter (JPG/PNG/WebP) · Max {maxWidth}px
        </span>
      </div>

      {description && <p className="text-xs text-muted">{description}</p>}

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/jpeg,image/png,image/webp,image/jpg"
        className="hidden"
      />

      {/* Image Preview or Drop Area */}
      {value ? (
        <div className="relative group rounded-xl border border-ink/20 overflow-hidden bg-cream/40 shadow-sm">
          <div className="relative h-44 w-full overflow-hidden flex items-center justify-center bg-[#11261b]">
            <img
              src={value}
              alt={label}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                e.target.src = '/image/gunung_bandung.jpg'
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent opacity-85" />
            <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-white">
              <span className="truncate max-w-[240px] font-mono text-[11px] text-lime font-medium">
                {value}
              </span>
              <span className="bg-forest-dark/90 text-lime text-[10px] px-2 py-0.5 rounded font-bold border border-lime/30">
                Web Standard
              </span>
            </div>
          </div>

          {/* Action bar below preview */}
          <div className="flex items-center justify-between p-2.5 bg-paper border-t border-ink/10 gap-2">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-heading font-bold text-forest bg-forest/10 hover:bg-forest hover:text-white transition-colors"
            >
              {isUploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{isUploading ? uploadProgressText : 'Browse / Ganti Gambar'}</span>
            </button>

            <button
              type="button"
              disabled={isUploading}
              onClick={() => onChange('')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-heading font-bold text-red-600 hover:bg-red-50 transition-colors"
              title="Hapus gambar"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => !isUploading && fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2
            ${isUploading ? 'bg-cream/70 border-forest' : 'border-ink/20 hover:border-forest hover:bg-forest/5 bg-paper'}`}
        >
          {isUploading ? (
            <div className="flex flex-col items-center gap-2 py-3">
              <Loader2 className="w-8 h-8 text-forest animate-spin" />
              <p className="text-xs font-bold text-forest">{uploadProgressText}</p>
            </div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-full bg-forest/10 text-forest flex items-center justify-center shadow-xs">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-heading font-bold text-ink">
                  Klik untuk Browse Image dari Perangkat
                </p>
                <p className="text-[11px] text-muted mt-0.5">
                  Maksimal 5MB · Format JPG, PNG, WebP (Otomatis di-resize sesuai standard web)
                </p>
              </div>
              {presetImage && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onChange(presetImage)
                  }}
                  className="mt-1 text-[11px] font-heading font-bold text-forest hover:underline"
                >
                  Gunakan gambar lokal ({presetImage})
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* Manual URL Input fallback */}
      <div className="flex items-center gap-2 pt-1">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Atau masukkan path/URL langsung (misal: /image/gunung_bandung.jpg)"
          className="flex-1 px-3 py-1.5 text-xs border border-ink/20 rounded-lg bg-paper focus:outline-none focus:border-forest text-ink font-mono"
        />
      </div>
    </div>
  )
}

export default function AdminEventsPage() {
  const queryClient = useQueryClient()
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const debounceTimer = useRef(null)
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [page, setPage] = useState(1)
  const limit = 10

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('basic') // 'basic', 'location', 'categories', 'contact'

  // Selected event for edit / detail / delete
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [deleteConfirmEvent, setDeleteConfirmEvent] = useState(null)

  // Form State
  const initialFormState = {
    name: '',
    slug: '',
    isSlugCustom: false,
    shortDesc: '',
    description: '',
    location: '',
    locationDetail: '',
    province: '',
    eventDate: '',
    registrationOpenDate: '',
    registrationCloseDate: '',
    maxParticipants: 1000,
    status: 'DRAFT',
    bannerUrl: '',
    logoUrl: '',
    imageUrl: '',
    website: '',
    contactEmail: '',
    contactPhone: '',
    instagramHandle: '',
    categories: [
      {
        id: `temp-${Date.now()}-0`,
        name: '5K Fun Run',
        distance: 5,
        regularPrice: 200000,
        earlyBirdPrice: 150000,
        earlyBirdUntil: '',
        latePrice: 250000,
        lateFrom: '',
        elevationGain: 50,
        maxParticipants: 300,
        currency: 'IDR'
      }
    ]
  }

  const [formData, setFormData] = useState(initialFormState)
  const [formErrors, setFormErrors] = useState({})

  // Debounce search input
  const handleSearchChange = (e) => {
    const val = e.target.value
    setSearchInput(val)
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(val)
      setPage(1)
    }, 400)
  }

  // Fetch events list
  const queryParams = {
    page,
    limit,
    status: filterStatus !== 'ALL' ? filterStatus : undefined,
    search: debouncedSearch || undefined
  }

  const { data, isLoading, isError, error, isFetching } = useQuery({
    queryKey: ['adminEvents', queryParams],
    queryFn: () => eventService.getEvents(queryParams)
  })

  const events = data?.data?.events || data?.events || []
  const pagination = data?.data?.pagination || data?.pagination || { total: events.length, totalPages: 1 }

  // Mutations
  const invalidateAllEventQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['adminEvents'] })
    queryClient.invalidateQueries({ queryKey: ['events'] })
    queryClient.invalidateQueries({ queryKey: ['featuredEvents'] })
    queryClient.invalidateQueries({ queryKey: ['event'] })
  }

  const createMutation = useMutation({
    mutationFn: (payload) => eventService.createEvent(payload),
    onSuccess: () => {
      toast.success('Event berhasil dibuat!')
      invalidateAllEventQueries()
      setIsFormModalOpen(false)
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal membuat event')
    }
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => eventService.updateEvent(id, payload),
    onSuccess: () => {
      toast.success('Event berhasil diperbarui!')
      invalidateAllEventQueries()
      setIsFormModalOpen(false)
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal memperbarui event')
    }
  })

  const quickStatusMutation = useMutation({
    mutationFn: ({ id, status }) => eventService.updateEvent(id, { status }),
    onSuccess: () => {
      toast.success('Status event berhasil diubah')
      invalidateAllEventQueries()
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal mengubah status event')
    }
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => eventService.deleteEvent(id),
    onSuccess: () => {
      toast.success('Event berhasil dihapus')
      queryClient.invalidateQueries({ queryKey: ['adminEvents'] })
      setIsDeleteModalOpen(false)
      setDeleteConfirmEvent(null)
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal menghapus event')
    }
  })

  // Open Create Modal
  const handleOpenCreate = () => {
    setSelectedEvent(null)
    setFormData(initialFormState)
    setFormErrors({})
    setActiveTab('basic')
    setIsFormModalOpen(true)
  }

  // Open Edit Modal
  const handleOpenEdit = async (event) => {
    try {
      // Fetch full event details including all categories
      const res = await eventService.getEventById(event.id)
      const fullEvent = res.data?.event || event
      setSelectedEvent(fullEvent)
      setFormData({
        name: fullEvent.name || '',
        slug: fullEvent.slug || '',
        isSlugCustom: true,
        shortDesc: fullEvent.shortDesc || '',
        description: fullEvent.description || '',
        location: fullEvent.location || '',
        locationDetail: fullEvent.locationDetail || '',
        province: fullEvent.province || '',
        eventDate: formatDateForInput(fullEvent.eventDate),
        registrationOpenDate: formatDateForInput(fullEvent.registrationOpenDate || fullEvent.registrationStart),
        registrationCloseDate: formatDateForInput(fullEvent.registrationCloseDate || fullEvent.registrationEnd),
        maxParticipants: fullEvent.maxParticipants || 1000,
        status: fullEvent.status || 'DRAFT',
        bannerUrl: fullEvent.bannerUrl || '',
        logoUrl: fullEvent.logoUrl || '',
        imageUrl: fullEvent.imageUrl || '',
        website: fullEvent.website || '',
        contactEmail: fullEvent.contactEmail || '',
        contactPhone: fullEvent.contactPhone || '',
        instagramHandle: fullEvent.instagramHandle || '',
        categories: (fullEvent.categories && fullEvent.categories.length > 0)
          ? fullEvent.categories.map((c) => ({
            id: c.id,
            name: c.name,
            distance: c.distance,
            regularPrice: c.regularPrice,
            earlyBirdPrice: c.earlyBirdPrice || '',
            earlyBirdUntil: formatDateForInput(c.earlyBirdUntil),
            latePrice: c.latePrice || '',
            lateFrom: formatDateForInput(c.lateFrom),
            elevationGain: c.elevationGain || '',
            maxParticipants: c.maxParticipants || 0,
            currency: c.currency || 'IDR'
          }))
          : [
            {
              id: `temp-${Date.now()}-0`,
              name: '10K',
              distance: 10,
              regularPrice: 250000,
              earlyBirdPrice: '',
              earlyBirdUntil: '',
              latePrice: '',
              lateFrom: '',
              elevationGain: '',
              maxParticipants: 500,
              currency: 'IDR'
            }
          ]
      })
      setFormErrors({})
      setActiveTab('basic')
      setIsFormModalOpen(true)
    } catch {
      toast.error('Gagal mengambil data lengkap event')
    }
  }

  // Open Detail Modal
  const handleOpenDetail = async (event) => {
    try {
      const res = await eventService.getEventById(event.id)
      setSelectedEvent(res.data?.event || event)
      setIsDetailModalOpen(true)
    } catch {
      setSelectedEvent(event)
      setIsDetailModalOpen(true)
    }
  }

  // Handle Input Changes
  const handleNameChange = (e) => {
    const val = e.target.value
    setFormData((prev) => ({
      ...prev,
      name: val,
      slug: prev.isSlugCustom ? prev.slug : generateSlug(val)
    }))
  }

  const handleSlugChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      slug: generateSlug(e.target.value),
      isSlugCustom: true
    }))
  }

  // Category Builder Actions
  const handleAddCategory = () => {
    setFormData((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        {
          id: `temp-${Date.now()}-${prev.categories.length}`,
          name: '',
          distance: 5,
          regularPrice: 150000,
          earlyBirdPrice: '',
          earlyBirdUntil: '',
          latePrice: '',
          lateFrom: '',
          elevationGain: '',
          maxParticipants: 200,
          currency: 'IDR'
        }
      ]
    }))
  }

  const handleUpdateCategory = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.categories]
      updated[index] = { ...updated[index], [field]: value }
      return { ...prev, categories: updated }
    })
  }

  const handleRemoveCategory = async (index, cat) => {
    if (selectedEvent && cat.id && !String(cat.id).startsWith('temp-')) {
      if (!confirm(`Hapus kategori "${cat.name}"? Jika ada pendaftar, kategori akan diarsipkan.`)) {
        return
      }
      try {
        await eventService.deleteCategory(selectedEvent.id, cat.id)
        toast.success(`Kategori "${cat.name}" berhasil dihapus / diarsipkan`)
      } catch (err) {
        toast.error(err?.response?.data?.message || 'Gagal menghapus kategori')
        return
      }
    }
    setFormData((prev) => ({
      ...prev,
      categories: prev.categories.filter((_, i) => i !== index)
    }))
  }

  // Form Validation & Submission
  const validateForm = () => {
    const errors = {}
    if (!formData.name.trim()) errors.name = 'Nama event wajib diisi'
    if (!formData.slug.trim()) errors.slug = 'Slug wajib diisi'
    if (!formData.location.trim()) errors.location = 'Lokasi wajib diisi'
    if (!formData.description.trim()) errors.description = 'Deskripsi event wajib diisi'
    if (!formData.eventDate) errors.eventDate = 'Tanggal event wajib diisi'

    if (!formData.categories || formData.categories.length === 0) {
      errors.categories = 'Minimal harus memiliki 1 kategori lomba'
    } else {
      formData.categories.forEach((cat, idx) => {
        if (!cat.name?.trim()) errors[`cat_${idx}_name`] = 'Nama kategori wajib'
        if (!cat.distance || Number(cat.distance) <= 0) errors[`cat_${idx}_distance`] = 'Jarak > 0'
        if (cat.regularPrice === '' || Number(cat.regularPrice) < 0) errors[`cat_${idx}_price`] = 'Biaya >= 0'
      })
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmitForm = (e) => {
    e.preventDefault()
    if (!validateForm()) {
      toast.error('Periksa kembali isian formulir yang bertanda merah')
      return
    }

    const payload = {
      name: formData.name.trim(),
      slug: formData.slug.trim(),
      shortDesc: formData.shortDesc?.trim() || null,
      description: formData.description.trim(),
      location: formData.location.trim(),
      locationDetail: formData.locationDetail?.trim() || null,
      province: formData.province || null,
      eventDate: formData.eventDate ? new Date(formData.eventDate).toISOString() : null,
      registrationOpenDate: formData.registrationOpenDate ? new Date(formData.registrationOpenDate).toISOString() : null,
      registrationCloseDate: formData.registrationCloseDate ? new Date(formData.registrationCloseDate).toISOString() : null,
      maxParticipants: parseInt(formData.maxParticipants) || 0,
      status: formData.status,
      bannerUrl: formData.bannerUrl?.trim() || null,
      logoUrl: formData.logoUrl?.trim() || null,
      imageUrl: formData.imageUrl?.trim() || null,
      website: formData.website?.trim() || null,
      contactEmail: formData.contactEmail?.trim() || null,
      contactPhone: formData.contactPhone?.trim() || null,
      instagramHandle: formData.instagramHandle?.trim() || null,
      categories: formData.categories.map((c) => ({
        id: String(c.id).startsWith('temp-') ? undefined : c.id,
        name: c.name.trim(),
        distance: parseFloat(c.distance),
        regularPrice: parseInt(c.regularPrice),
        earlyBirdPrice: c.earlyBirdPrice ? parseInt(c.earlyBirdPrice) : null,
        earlyBirdUntil: c.earlyBirdUntil ? new Date(c.earlyBirdUntil).toISOString() : null,
        latePrice: c.latePrice ? parseInt(c.latePrice) : null,
        lateFrom: c.lateFrom ? new Date(c.lateFrom).toISOString() : null,
        elevationGain: c.elevationGain ? parseInt(c.elevationGain) : null,
        maxParticipants: parseInt(c.maxParticipants) || 0,
        currency: c.currency || 'IDR'
      }))
    }

    if (selectedEvent) {
      updateMutation.mutate({ id: selectedEvent.id, payload })
    } else {
      createMutation.mutate(payload)
    }
  }

  // Stats calculation
  const stats = useMemo(() => {
    const totalEvents = pagination.total || events.length
    const activeEvents = events.filter((e) => e.status === 'REGISTRATION_OPEN').length
    const totalCategories = events.reduce((acc, curr) => acc + (curr.categories?.length || 0), 0)
    const totalRegistrations = events.reduce((acc, curr) => acc + (curr._count?.registrations || 0), 0)
    return { totalEvents, activeEvents, totalCategories, totalRegistrations }
  }, [events, pagination.total])

  return (
    <div className="space-y-6">
      {/* Top Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Manajemen Event</h1>
          <p className="text-sm text-gray-500 mt-1">
            Kelola jadwal lomba, kuota tiket, kategori jarak, dan status pendaftaran
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-medium text-sm rounded-lg shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
        >
          <Plus className="h-4 w-4 mr-2" />
          Tambah Event Baru
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-forest/10 text-forest rounded-lg">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Event</p>
            <p className="text-2xl font-bold text-gray-900">{stats.totalEvents}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-green-50 text-green-600 rounded-lg">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Pendaftaran Buka</p>
            <p className="text-2xl font-bold text-green-600">{stats.activeEvents}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Kategori Lomba</p>
            <p className="text-2xl font-bold text-gray-900">{stats.totalCategories}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Pendaftar</p>
            <p className="text-2xl font-bold text-gray-900">{stats.totalRegistrations}</p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={searchInput}
            onChange={handleSearchChange}
            placeholder="Cari nama event, lokasi, kota..."
            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
          />
        </div>

        {/* Status Filter Tabs / Dropdown */}
        <div className="flex items-center space-x-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <Filter className="h-4 w-4 text-gray-400 hidden sm:block" />
          <div className="flex bg-gray-100 p-1 rounded-lg text-xs font-medium">
            {STATUS_OPTIONS.slice(0, 4).map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  setFilterStatus(opt.value)
                  setPage(1)
                }}
                className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${filterStatus === opt.value
                  ? 'bg-white text-gray-900 font-semibold shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value)
              setPage(1)
            }}
            className="border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Events Table / Card View */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center">
            <Loader2 className="h-8 w-8 text-primary-600 animate-spin mx-auto mb-3" />
            <p className="text-sm text-gray-500">Memuat daftar event...</p>
          </div>
        ) : isError ? (
          <div className="p-12 text-center">
            <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
            <p className="text-base font-semibold text-gray-800">Gagal memuat event</p>
            <p className="text-sm text-red-500 mt-1 max-w-md mx-auto">
              {error?.response?.data?.message || error?.message || 'Terjadi kesalahan jaringan atau autentikasi'}
            </p>
          </div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center">
            <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-base font-semibold text-gray-700">Tidak ada event ditemukan</p>
            <p className="text-sm text-gray-500 mt-1">
              {debouncedSearch
                ? `Tidak ada event dengan kata kunci "${debouncedSearch}"`
                : 'Mulai dengan menambahkan event pertama Anda'}
            </p>
            <button
              onClick={handleOpenCreate}
              className="mt-4 inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Buat Event Baru
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  <th className="py-3.5 px-4 sm:px-6">Event</th>
                  <th className="py-3.5 px-4">Tanggal & Lokasi</th>
                  <th className="py-3.5 px-4">Kategori Jarak</th>
                  <th className="py-3.5 px-4">Kuota / Pendaftar</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {events.map((ev) => {
                  const regCount = ev._count?.registrations || 0
                  const maxQuota = ev.maxParticipants || 1000
                  const percentFilled = Math.min(100, Math.round((regCount / (maxQuota || 1)) * 100))

                  return (
                    <tr key={ev.id} className="hover:bg-gray-50 transition-colors">
                      {/* Event Banner & Title */}
                      <td className="py-4 px-4 sm:px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-14 h-14 rounded-lg bg-forest/10 border border-ink/10 flex-shrink-0 overflow-hidden flex items-center justify-center">
                            <img
                              src={ev.bannerUrl || ev.imageUrl || '/image/gunung_bandung.jpg'}
                              alt={ev.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = '/image/gunung_bandung.jpg'
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-gray-900 block truncate hover:text-primary-600">
                              {ev.name}
                            </span>
                            <div className="flex items-center space-x-2 text-xs text-gray-500 mt-0.5">
                              <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded text-gray-600">
                                /{ev.slug}
                              </span>
                              <Link
                                to={`/events/${ev.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-gray-400 hover:text-primary-600 inline-flex items-center"
                                title="Lihat Halaman Publik"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Tanggal & Lokasi */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="text-xs text-gray-800 font-medium flex items-center">
                          <Calendar className="h-3.5 w-3.5 mr-1 text-gray-400 flex-shrink-0" />
                          {ev.eventDate ? formatDateShort(ev.eventDate) : '-'}
                        </div>
                        <div className="text-xs text-gray-500 flex items-center mt-1">
                          <MapPin className="h-3.5 w-3.5 mr-1 text-gray-400 flex-shrink-0" />
                          <span className="truncate max-w-[150px]">
                            {ev.location} {ev.province ? `(${ev.province})` : ''}
                          </span>
                        </div>
                      </td>

                      {/* Kategori Jarak */}
                      <td className="py-4 px-4">
                        <div className="flex flex-wrap gap-1.5 max-w-xs">
                          {ev.categories && ev.categories.length > 0 ? (
                            ev.categories.map((cat) => (
                              <span
                                key={cat.id}
                                className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200"
                                title={`Biaya: ${formatIDR(cat.regularPrice)}`}
                              >
                                <Tag className="h-2.5 w-2.5 mr-1 text-gray-400" />
                                {cat.name} ({cat.distance}K)
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-gray-400 italic">Belum ada kategori</span>
                          )}
                        </div>
                      </td>

                      {/* Kuota & Pendaftar */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-semibold text-gray-900">{regCount} terdaftar</span>
                          <span className="text-gray-500">/ {maxQuota}</span>
                        </div>
                        <div className="w-28 bg-gray-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${percentFilled >= 100
                              ? 'bg-red-500'
                              : percentFilled > 80
                                ? 'bg-amber-500'
                                : 'bg-primary-600'
                              }`}
                            style={{ width: `${percentFilled}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-gray-400 mt-0.5 block">{percentFilled}% terisi</span>
                      </td>

                      {/* Status & Quick Toggle */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="space-y-1">
                          <StatusBadge status={ev.status} type="event" />
                          <div>
                            <select
                              value={ev.status}
                              onChange={(e) =>
                                quickStatusMutation.mutate({ id: ev.id, status: e.target.value })
                              }
                              disabled={quickStatusMutation.isPending}
                              className="text-[11px] font-medium text-gray-600 bg-transparent border-b border-dashed border-gray-300 hover:border-primary-500 focus:outline-none cursor-pointer"
                            >
                              {EDITABLE_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  Ubah: {st}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-4 px-4 sm:px-6 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end space-x-1">
                          <button
                            onClick={() => handleOpenDetail(ev)}
                            title="Lihat Detail Event"
                            className="p-1.5 text-gray-400 hover:text-forest hover:bg-forest/10 rounded-lg transition-colors"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(ev)}
                            title="Edit Event"
                            className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => {
                              setDeleteConfirmEvent(ev)
                              setIsDeleteModalOpen(true)
                            }}
                            title="Hapus Event"
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
            <span>
              Menampilkan {events.length} dari {pagination.total} event
            </span>
            <div className="flex items-center space-x-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 border border-gray-300 rounded-md disabled:opacity-40 hover:bg-gray-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-medium">
                Hal {page} / {pagination.totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={page === pagination.totalPages}
                className="p-1.5 border border-gray-300 rounded-md disabled:opacity-40 hover:bg-gray-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CREATE / EDIT EVENT MODAL */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {selectedEvent ? `Edit Event: ${selectedEvent.name}` : 'Buat Event Baru'}
                </h2>
                <p className="text-xs text-gray-500">
                  {selectedEvent
                    ? 'Perbarui detail informasi event dan kategori lomba'
                    : 'Lengkapi formulir berikut untuk mendaftarkan lomba lari baru'}
                </p>
              </div>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-gray-200 bg-white px-6 overflow-x-auto text-sm font-medium">
              {[
                { id: 'basic', label: '1. Informasi Dasar' },
                { id: 'location', label: '2. Lokasi & Jadwal' },
                { id: 'categories', label: `3. Kategori Lomba (${formData.categories.length})` },
                { id: 'contact', label: '4. Kontak & Media' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-3 px-4 border-b-2 font-medium whitespace-nowrap transition-colors ${activeTab === tab.id
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Form Content */}
            <form onSubmit={handleSubmitForm} className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* TAB 1: INFORMASI DASAR */}
              {activeTab === 'basic' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Nama Event <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={handleNameChange}
                        placeholder="Contoh: Jakarta International Marathon 2025"
                        className={`w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500 ${formErrors.name ? 'border-red-500 bg-red-50' : 'border-gray-300'
                          }`}
                      />
                      {formErrors.name && (
                        <p className="text-xs text-red-500 mt-1">{formErrors.name}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Slug URL <span className="text-red-500">*</span>
                      </label>
                      <div className="flex items-center">
                        <span className="bg-gray-100 text-gray-500 px-3 py-2 border border-r-0 border-gray-300 rounded-l-lg text-xs font-mono">
                          /events/
                        </span>
                        <input
                          type="text"
                          value={formData.slug}
                          onChange={handleSlugChange}
                          placeholder="jakarta-marathon-2025"
                          className={`w-full px-3 py-2 border rounded-r-lg text-sm font-mono outline-none focus:ring-2 focus:ring-primary-500 ${formErrors.slug ? 'border-red-500 bg-red-50' : 'border-gray-300'
                            }`}
                        />
                      </div>
                      {formErrors.slug && (
                        <p className="text-xs text-red-500 mt-1">{formErrors.slug}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Status Event
                      </label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-primary-500 outline-none"
                      >
                        {EDITABLE_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-gray-400 mt-1">
                        Pilih "REGISTRATION_OPEN" agar peserta dapat mendaftar langsung di web.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Ringkasan Singkat (Short Desc)
                      </label>
                      <input
                        type="text"
                        value={formData.shortDesc}
                        onChange={(e) => setFormData({ ...formData, shortDesc: e.target.value })}
                        placeholder="Contoh: Lomba lari jalanan terbesar se-Indonesia dengan rute ikonik."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Deskripsi Lengkap <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={4}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Jelaskan fasilitas lomba, rute lari, ketentuan peserta, dan informasi penting lainnya..."
                      className={`w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500 ${formErrors.description ? 'border-red-500 bg-red-50' : 'border-gray-300'
                        }`}
                    />
                    {formErrors.description && (
                      <p className="text-xs text-red-500 mt-1">{formErrors.description}</p>
                    )}
                  </div>

                  {/* Image Uploaders (Banner & Logo) */}
                  <div className="pt-3 border-t border-ink/10 space-y-4">
                    <EventImageUploader
                      label="Banner Event (Landscape)"
                      description="Foto utama event untuk hero, card, dan halaman detail (Ukuran web standard: max 1200x800px)"
                      value={formData.bannerUrl}
                      onChange={(url) =>
                        setFormData((prev) => ({ ...prev, bannerUrl: url, imageUrl: url }))
                      }
                      maxWidth={1200}
                      maxHeight={800}
                      folder="events"
                      presetImage="/image/gunung_bandung.jpg"
                    />

                    <EventImageUploader
                      label="Logo Event / Icon"
                      description="Logo resmi atau badge event (Ukuran web standard: max 400x400px)"
                      value={formData.logoUrl}
                      onChange={(url) => setFormData((prev) => ({ ...prev, logoUrl: url }))}
                      maxWidth={400}
                      maxHeight={400}
                      folder="logos"
                      presetImage=""
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: LOKASI & JADWAL */}
              {activeTab === 'location' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Nama Lokasi / Venue <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        placeholder="Contoh: Gelora Bung Karno, Senayan"
                        className={`w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500 ${formErrors.location ? 'border-red-500 bg-red-50' : 'border-gray-300'
                          }`}
                      />
                      {formErrors.location && (
                        <p className="text-xs text-red-500 mt-1">{formErrors.location}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Provinsi
                      </label>
                      <select
                        value={formData.province}
                        onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-primary-500 outline-none"
                      >
                        <option value="">-- Pilih Provinsi --</option>
                        {provinces.map((p) => (
                          <option key={p.value} value={p.label}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Detail Alamat / Titik Start
                    </label>
                    <input
                      type="text"
                      value={formData.locationDetail}
                      onChange={(e) => setFormData({ ...formData, locationDetail: e.target.value })}
                      placeholder="Contoh: Plaza Timur GBK, Jl. Pintu Satu Senayan"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-gray-100">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Tanggal Pelaksanaan Lomba <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={formData.eventDate}
                        onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                        className={`w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500 ${formErrors.eventDate ? 'border-red-500 bg-red-50' : 'border-gray-300'
                          }`}
                      />
                      {formErrors.eventDate && (
                        <p className="text-xs text-red-500 mt-1">{formErrors.eventDate}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Buka Pendaftaran
                      </label>
                      <input
                        type="date"
                        value={formData.registrationOpenDate}
                        onChange={(e) =>
                          setFormData({ ...formData, registrationOpenDate: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Tutup Pendaftaran
                      </label>
                      <input
                        type="date"
                        value={formData.registrationCloseDate}
                        onChange={(e) =>
                          setFormData({ ...formData, registrationCloseDate: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Maksimal Total Peserta (Semua Kategori)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={formData.maxParticipants}
                      onChange={(e) =>
                        setFormData({ ...formData, maxParticipants: parseInt(e.target.value) || 0 })
                      }
                      className="w-full md:w-60 px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: KATEGORI LOMBA (MULTI-CATEGORY BUILDER) */}
              {activeTab === 'categories' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">Daftar Kategori Jarak</h3>
                      <p className="text-xs text-gray-500">
                        Atur kategori (5K, 10K, HM, FM), tarif pendaftaran reguler, early bird, dan kuota.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCategory}
                      className="inline-flex items-center px-3 py-1.5 bg-gray-900 text-white text-xs font-semibold rounded-lg hover:bg-gray-800 transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Tambah Kategori
                    </button>
                  </div>

                  {formErrors.categories && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600 flex items-center">
                      <AlertCircle className="h-4 w-4 mr-2 flex-shrink-0" />
                      {formErrors.categories}
                    </div>
                  )}

                  <div className="space-y-4">
                    {formData.categories.map((cat, idx) => (
                      <div
                        key={cat.id || idx}
                        className="p-4 border border-gray-200 rounded-xl bg-gray-50 relative space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center">
                            <Tag className="h-3.5 w-3.5 mr-1 text-primary-600" />
                            Kategori #{idx + 1}
                          </span>
                          {formData.categories.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCategory(idx, cat)}
                              className="text-red-500 hover:text-red-700 text-xs font-medium inline-flex items-center"
                            >
                              <Trash2 className="h-3.5 w-3.5 mr-1" />
                              Hapus
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                              Nama Kategori (contoh: 10K) <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              value={cat.name}
                              onChange={(e) => handleUpdateCategory(idx, 'name', e.target.value)}
                              placeholder="10K Run"
                              className={`w-full px-2.5 py-1.5 border rounded-lg text-xs outline-none bg-white ${formErrors[`cat_${idx}_name`] ? 'border-red-500' : 'border-gray-300'
                                }`}
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                              Jarak (KM) <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="number"
                              step="0.1"
                              min="0.1"
                              value={cat.distance}
                              onChange={(e) => handleUpdateCategory(idx, 'distance', e.target.value)}
                              placeholder="10"
                              className={`w-full px-2.5 py-1.5 border rounded-lg text-xs outline-none bg-white ${formErrors[`cat_${idx}_distance`] ? 'border-red-500' : 'border-gray-300'
                                }`}
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                              Biaya Reguler (IDR) <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={cat.regularPrice}
                              onChange={(e) => handleUpdateCategory(idx, 'regularPrice', e.target.value)}
                              placeholder="250000"
                              className={`w-full px-2.5 py-1.5 border rounded-lg text-xs outline-none bg-white ${formErrors[`cat_${idx}_price`] ? 'border-red-500' : 'border-gray-300'
                                }`}
                            />
                          </div>
                        </div>

                        {/* Optional Pricing Tiers & Specs */}
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-gray-200 text-xs">
                          <div>
                            <label className="block text-[10px] font-medium text-gray-500 mb-1">
                              Harga Early Bird (opsional)
                            </label>
                            <input
                              type="number"
                              value={cat.earlyBirdPrice || ''}
                              onChange={(e) => handleUpdateCategory(idx, 'earlyBirdPrice', e.target.value)}
                              placeholder="200000"
                              className="w-full px-2 py-1 border border-gray-300 rounded text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-medium text-gray-500 mb-1">
                              Batas Early Bird
                            </label>
                            <input
                              type="date"
                              value={cat.earlyBirdUntil || ''}
                              onChange={(e) => handleUpdateCategory(idx, 'earlyBirdUntil', e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-medium text-gray-500 mb-1">
                              Elevation Gain (m)
                            </label>
                            <input
                              type="number"
                              value={cat.elevationGain || ''}
                              onChange={(e) => handleUpdateCategory(idx, 'elevationGain', e.target.value)}
                              placeholder="120"
                              className="w-full px-2 py-1 border border-gray-300 rounded text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-medium text-gray-500 mb-1">
                              Kuota Peserta
                            </label>
                            <input
                              type="number"
                              value={cat.maxParticipants || ''}
                              onChange={(e) => handleUpdateCategory(idx, 'maxParticipants', e.target.value)}
                              placeholder="500"
                              className="w-full px-2 py-1 border border-gray-300 rounded text-xs bg-white"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: KONTAK & MEDIA */}
              {activeTab === 'contact' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Email Kontak Panitia
                      </label>
                      <div className="flex items-center">
                        <span className="bg-gray-100 text-gray-500 px-3 py-2 border border-r-0 border-gray-300 rounded-l-lg">
                          <Mail className="h-4 w-4" />
                        </span>
                        <input
                          type="email"
                          value={formData.contactEmail}
                          onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                          placeholder="info@jakartamarathon.com"
                          className="w-full px-3 py-2 border border-gray-300 rounded-r-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        No. Telepon / WhatsApp
                      </label>
                      <div className="flex items-center">
                        <span className="bg-gray-100 text-gray-500 px-3 py-2 border border-r-0 border-gray-300 rounded-l-lg">
                          <Phone className="h-4 w-4" />
                        </span>
                        <input
                          type="text"
                          value={formData.contactPhone}
                          onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                          placeholder="+62 812-3456-7890"
                          className="w-full px-3 py-2 border border-gray-300 rounded-r-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Akun Instagram
                      </label>
                      <div className="flex items-center">
                        <span className="bg-gray-100 text-gray-500 px-3 py-2 border border-r-0 border-gray-300 rounded-l-lg">
                          <Instagram className="h-4 w-4" />
                        </span>
                        <input
                          type="text"
                          value={formData.instagramHandle}
                          onChange={(e) =>
                            setFormData({ ...formData, instagramHandle: e.target.value })
                          }
                          placeholder="@jakartamarathon"
                          className="w-full px-3 py-2 border border-gray-300 rounded-r-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Website Resmi
                      </label>
                      <div className="flex items-center">
                        <span className="bg-gray-100 text-gray-500 px-3 py-2 border border-r-0 border-gray-300 rounded-l-lg">
                          <Globe className="h-4 w-4" />
                        </span>
                        <input
                          type="url"
                          value={formData.website}
                          onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                          placeholder="https://jakartamarathon.com"
                          className="w-full px-3 py-2 border border-gray-300 rounded-r-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Actions */}
              <div className="pt-4 border-t border-gray-200 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50"
                >
                  Batal
                </button>
                <div className="flex items-center space-x-2">
                  {activeTab !== 'contact' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeTab === 'basic') setActiveTab('location')
                        else if (activeTab === 'location') setActiveTab('categories')
                        else if (activeTab === 'categories') setActiveTab('contact')
                      }}
                      className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-medium rounded-lg"
                    >
                      Selanjutnya &rarr;
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="inline-flex items-center px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-lg shadow-sm disabled:opacity-50"
                  >
                    {(createMutation.isPending || updateMutation.isPending) && (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    )}
                    {selectedEvent ? 'Simpan Perubahan' : 'Buat Event'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL / PREVIEW MODAL */}
      {isDetailModalOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header with image */}
            <div className="relative h-44 bg-gray-900 overflow-hidden">
              {selectedEvent.bannerUrl || selectedEvent.imageUrl ? (
                <img
                  src={selectedEvent.bannerUrl || selectedEvent.imageUrl}
                  alt={selectedEvent.name}
                  className="w-full h-full object-cover opacity-80"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-primary-800 to-indigo-900">
                  <Calendar className="h-12 w-12 text-white opacity-40" />
                </div>
              )}
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="absolute top-4 right-4 p-2 bg-black bg-opacity-40 hover:bg-opacity-70 text-white rounded-full transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute bottom-4 left-6 right-6">
                <StatusBadge status={selectedEvent.status} type="event" />
                <h2 className="text-xl font-bold text-white mt-1 drop-shadow-sm">
                  {selectedEvent.name}
                </h2>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
              {/* Short & Full Description */}
              {selectedEvent.shortDesc && (
                <p className="font-medium text-gray-700">{selectedEvent.shortDesc}</p>
              )}
              <div className="bg-gray-50 p-4 rounded-xl text-gray-600 text-xs leading-relaxed whitespace-pre-line border border-gray-200">
                {selectedEvent.description}
              </div>

              {/* Event Metadata Grid */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-gray-400 block mb-0.5">Tanggal Event:</span>
                  <span className="font-semibold text-gray-800 flex items-center">
                    <Calendar className="h-3.5 w-3.5 mr-1 text-primary-600" />
                    {selectedEvent.eventDate ? formatDate(selectedEvent.eventDate) : '-'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block mb-0.5">Lokasi:</span>
                  <span className="font-semibold text-gray-800 flex items-center">
                    <MapPin className="h-3.5 w-3.5 mr-1 text-red-500" />
                    {selectedEvent.location} {selectedEvent.province ? `(${selectedEvent.province})` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block mb-0.5">Masa Pendaftaran:</span>
                  <span className="font-medium text-gray-700">
                    {selectedEvent.registrationOpenDate
                      ? formatDateShort(selectedEvent.registrationOpenDate)
                      : 'Buka'}{' '}
                    -{' '}
                    {selectedEvent.registrationCloseDate
                      ? formatDateShort(selectedEvent.registrationCloseDate)
                      : 'Tutup'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block mb-0.5">Kuota Keseluruhan:</span>
                  <span className="font-semibold text-gray-800 flex items-center">
                    <Users className="h-3.5 w-3.5 mr-1 text-forest" />
                    {selectedEvent._count?.registrations || 0} / {selectedEvent.maxParticipants || 1000} Peserta
                  </span>
                </div>
              </div>

              {/* Categories Breakdown */}
              <div>
                <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                  Kategori Lomba & Tarif
                </h4>
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-100 text-gray-600 font-semibold border-b border-gray-200">
                      <tr>
                        <th className="py-2 px-3">Kategori</th>
                        <th className="py-2 px-3">Jarak</th>
                        <th className="py-2 px-3">Tarif Reguler</th>
                        <th className="py-2 px-3">Early Bird</th>
                        <th className="py-2 px-3">Kuota</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {selectedEvent.categories && selectedEvent.categories.length > 0 ? (
                        selectedEvent.categories.map((c) => (
                          <tr key={c.id}>
                            <td className="py-2.5 px-3 font-semibold text-gray-800">{c.name}</td>
                            <td className="py-2.5 px-3">{c.distance} KM</td>
                            <td className="py-2.5 px-3 font-medium text-primary-600">
                              {formatIDR(c.regularPrice)}
                            </td>
                            <td className="py-2.5 px-3 text-gray-500">
                              {c.earlyBirdPrice ? formatIDR(c.earlyBirdPrice) : '-'}
                            </td>
                            <td className="py-2.5 px-3 text-gray-600">
                              {c.maxParticipants || 'Bebas'}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="py-3 px-3 text-center text-gray-400">
                            Belum ada kategori lomba
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Social / Contact Links */}
              <div className="pt-3 border-t border-gray-100 flex flex-wrap gap-4 text-xs text-gray-600">
                {selectedEvent.contactEmail && (
                  <span className="flex items-center">
                    <Mail className="h-3.5 w-3.5 mr-1 text-gray-400" />
                    {selectedEvent.contactEmail}
                  </span>
                )}
                {selectedEvent.contactPhone && (
                  <span className="flex items-center">
                    <Phone className="h-3.5 w-3.5 mr-1 text-gray-400" />
                    {selectedEvent.contactPhone}
                  </span>
                )}
                {selectedEvent.instagramHandle && (
                  <span className="flex items-center">
                    <Instagram className="h-3.5 w-3.5 mr-1 text-gray-400" />
                    {selectedEvent.instagramHandle}
                  </span>
                )}
                {selectedEvent.website && (
                  <a
                    href={selectedEvent.website}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center text-primary-600 hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5 mr-1" />
                    Website Resmi
                  </a>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
              <Link
                to={`/events/${selectedEvent.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center text-xs font-semibold text-primary-600 hover:text-primary-700"
              >
                Buka Halaman Peserta
                <ExternalLink className="h-3.5 w-3.5 ml-1" />
              </Link>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setIsDetailModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-100"
                >
                  Tutup
                </button>
                <button
                  onClick={() => {
                    setIsDetailModalOpen(false)
                    handleOpenEdit(selectedEvent)
                  }}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-semibold"
                >
                  Edit Event
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {isDeleteModalOpen && deleteConfirmEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="h-6 w-6" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-gray-900">Hapus Event?</h3>
              <p className="text-xs text-gray-500 mt-1">
                Apakah Anda yakin ingin menghapus event{' '}
                <span className="font-semibold text-gray-800">
                  "{deleteConfirmEvent.name}"
                </span>
                ? Tindakan ini tidak dapat dibatalkan.
              </p>
              {(deleteConfirmEvent._count?.registrations || 0) > 0 && (
                <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 text-left">
                  <span className="font-bold">Perhatian:</span> Event ini memiliki{' '}
                  <span className="font-semibold">
                    {deleteConfirmEvent._count.registrations} peserta terdaftar
                  </span>
                  . Backend akan menolak penghapusan event jika masih memiliki registrasi aktif.
                </div>
              )}
            </div>
            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteModalOpen(false)
                  setDeleteConfirmEvent(null)
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 text-xs font-medium rounded-lg hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(deleteConfirmEvent.id)}
                disabled={deleteMutation.isPending}
                className="inline-flex items-center px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg shadow-sm disabled:opacity-50"
              >
                {deleteMutation.isPending && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
                Ya, Hapus Event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
