import { useState, useEffect } from 'react'
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, ArrowLeft, CheckCircle, Users, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { useQuery } from '@tanstack/react-query'
import {
  getEventBySlug,
  checkDuplicate,
  verifyPromo,
  createRegistration,
  initiatePayment
} from '../../services/registrationService.js'
import { formatIDR } from '../../utils/currency.js'
import { formatDate, getCurrentPrice, getPricingTier } from '../../utils/date.js'
import { loadMidtransSnap } from '../../utils/midtrans.js'
import provinces from '../../data/provinces.js'
import useAuthStore from '../../store/authStore.js'

const STEPS = ['Pilih Kategori', 'Data Diri', 'Deklarasi & Persetujuan', 'Pembayaran']

const participantSchema = z.object({
  fullName: z.string().min(3, 'Nama minimal 3 karakter'),
  email: z.string().email('Format email tidak valid'),
  phone: z.string().min(9, 'Nomor telepon tidak valid'),
  gender: z.enum(['MALE', 'FEMALE'], { required_error: 'Jenis kelamin wajib dipilih' }),
  birthDate: z.string().min(1, 'Tanggal lahir wajib diisi'),
  nationality: z.string().min(1, 'Kewarganegaraan wajib diisi'),
  idNumber: z.string().min(5, 'Nomor identitas wajib diisi'),
  bloodType: z.enum(['A', 'B', 'AB', 'O', 'A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE', 'AB_POSITIVE', 'AB_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE'], {
    required_error: 'Golongan darah wajib dipilih'
  }),
  address: z.string().min(5, 'Alamat wajib diisi'),
  city: z.string().min(2, 'Kota wajib diisi'),
  province: z.string().min(1, 'Provinsi wajib dipilih'),
  postalCode: z.string().min(5, 'Kode pos wajib diisi'),
  emergencyName: z.string().min(3, 'Nama kontak darurat wajib diisi'),
  emergencyPhone: z.string().min(9, 'Nomor darurat wajib diisi'),
  emergencyRelation: z.string().min(2, 'Hubungan wajib diisi'),
  shirtSize: z.enum(['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'], { required_error: 'Ukuran baju wajib dipilih' }),
  previousRace: z.string().optional(),
  estimatedFinish: z.string().optional()
})

function StepIndicator({ current }) {
  return (
    <div className="flex items-center justify-between mb-8">
      {STEPS.map((label, idx) => {
        const step = idx + 1
        const isActive = current === step
        const isDone = current > step
        return (
          <div key={step} className="flex items-center flex-1">
            <div className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 ${
                  isDone
                    ? 'bg-green-500 border-green-500 text-white'
                    : isActive
                    ? 'bg-primary-600 border-primary-600 text-white'
                    : 'bg-white border-gray-300 text-gray-400'
                }`}
              >
                {isDone ? <CheckCircle className="h-4 w-4" /> : step}
              </div>
              <span className={`text-xs mt-1 text-center hidden sm:block ${isActive ? 'text-primary-600 font-semibold' : 'text-gray-400'}`}>
                {label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 ${isDone ? 'bg-green-500' : 'bg-gray-200'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

function inputClass(hasError) {
  return `w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm ${
    hasError ? 'border-red-400 bg-red-50' : 'border-gray-200'
  }`
}

export default function RegisterPage() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user, token } = useAuthStore()

  const [step, setStep] = useState(1)
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [duplicateError, setDuplicateError] = useState('')
  const [checkingDuplicate, setCheckingDuplicate] = useState(false)
  const [promoCode, setPromoCode] = useState('')
  const [promoResult, setPromoResult] = useState(null)
  const [verifyingPromo, setVerifyingPromo] = useState(false)
  const [medicalCondition, setMedicalCondition] = useState(false)
  const [medicalDetail, setMedicalDetail] = useState('')
  const [agreeTerms, setAgreeTerms] = useState(false)
  const [agreeHealthDecl, setAgreeHealthDecl] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [paymentPending, setPaymentPending] = useState(false)

  // Redirect if not authenticated
  useEffect(() => {
    if (!token || !user) {
      navigate(`/login?redirect=/events/${slug}/register${searchParams.toString() ? '?' + searchParams.toString() : ''}`)
    }
  }, [token, user, navigate, slug, searchParams])

  const { data: eventData, isLoading: eventLoading } = useQuery({
    queryKey: ['event', slug],
    queryFn: () => getEventBySlug(slug),
    retry: false,
    enabled: !!(token && user)
  })

  const event = eventData?.data?.event || eventData?.event || eventData?.data || eventData
  const categories = event?.categories || []

  // Pre-select category from query param
  const preSelectedId = searchParams.get('categoryId')
  useEffect(() => {
    if (preSelectedId && categories.length > 0 && !selectedCategory) {
      const cat = categories.find((c) => String(c.id) === String(preSelectedId))
      if (cat) setSelectedCategory(cat)
    }
  }, [preSelectedId, categories, selectedCategory])

  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(participantSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      email: user?.email || '',
      phone: user?.phone || '',
      nationality: 'Indonesia'
    }
  })

  if (!token || !user) return null

  if (eventLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        <span className="ml-3 text-gray-500">Memuat event...</span>
      </div>
    )
  }

  const handleSelectCategory = (cat) => {
    setSelectedCategory(cat)
    setDuplicateError('')
  }

  const handleStep1Next = async () => {
    if (!selectedCategory) {
      toast.error('Pilih kategori terlebih dahulu')
      return
    }
    if (!user?.email) {
      setStep(2)
      return
    }
    setCheckingDuplicate(true)
    try {
      const res = await checkDuplicate(user.email, selectedCategory.id)
      const isDuplicate = res?.data?.isDuplicate || res?.isDuplicate
      if (isDuplicate) {
        setDuplicateError('Kamu sudah terdaftar di kategori ini.')
        return
      }
      setStep(2)
    } catch {
      setStep(2)
    } finally {
      setCheckingDuplicate(false)
    }
  }

  const handleStep2Next = async () => {
    const valid = await trigger([
      'fullName', 'email', 'phone', 'gender', 'birthDate', 'nationality',
      'idNumber', 'bloodType', 'address', 'city', 'province', 'postalCode',
      'emergencyName', 'emergencyPhone', 'emergencyRelation', 'shirtSize'
    ])
    if (valid) setStep(3)
  }

  const handleStep3Next = () => {
    if (!agreeTerms || !agreeHealthDecl) {
      toast.error('Mohon setujui semua pernyataan')
      return
    }
    setStep(4)
  }

  const handleVerifyPromo = async () => {
    if (!promoCode.trim()) return
    setVerifyingPromo(true)
    try {
      const res = await verifyPromo(promoCode, selectedCategory?.id)
      const result = res?.data || res
      if (result?.valid) {
        setPromoResult(result)
        toast.success('Kode promo berhasil diterapkan!')
      } else {
        setPromoResult(null)
        toast.error(result?.message || 'Kode promo tidak valid')
      }
    } catch (err) {
      setPromoResult(null)
      toast.error(err?.response?.data?.message || 'Kode promo tidak valid')
    } finally {
      setVerifyingPromo(false)
    }
  }

  const basePrice = selectedCategory ? getCurrentPrice(selectedCategory) : 0
  const discount = promoResult?.discount || 0
  const finalPrice = promoResult?.finalPrice ?? (basePrice - discount)

  const handlePayment = handleSubmit(async (formData) => {
    setSubmitting(true)
    try {
      const payload = {
        ...formData,
        eventId: event?.id,
        eventSlug: slug,
        dateOfBirth: formData.birthDate,
        birthDate: formData.birthDate,
        categoryId: selectedCategory.id,
        medicalCondition,
        medicalDetail: medicalCondition ? medicalDetail : '',
        agreeTerms: true,
        agreeHealthDecl: true,
        promoCode: promoResult ? promoCode : undefined
      }

      const regRes = await createRegistration(payload)
      const regData = regRes?.data || regRes
      const registration = regData?.registration || regData
      const registrationId = registration?.id || regData?.id
      const registrationCode = regData?.registrationCode || registration?.registrationCode

      if (!registrationId) {
        toast.error('Gagal membuat pendaftaran')
        return
      }

      const payRes = await initiatePayment(registrationId)
      const payData = payRes?.data || payRes
      const snapToken = payData?.token

      if (!snapToken) {
        toast.error('Gagal mendapatkan token pembayaran')
        return
      }

      await loadMidtransSnap()

      if (window.snap) {
        window.snap.pay(snapToken, {
          onSuccess: () => {
            navigate(`/registration/success/${registrationCode || registrationId}`)
          },
          onPending: () => {
            setPaymentPending(true)
          },
          onError: () => {
            toast.error('Pembayaran gagal. Silakan coba lagi.')
          },
          onClose: () => {}
        })
      } else {
        toast.error('Gagal memuat modul pembayaran')
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Terjadi kesalahan. Silakan coba lagi.')
    } finally {
      setSubmitting(false)
    }
  })

  if (paymentPending) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">⏳</div>
        <h1 className="text-2xl font-extrabold text-gray-900 mb-3">Pembayaran Sedang Diproses</h1>
        <p className="text-gray-500 mb-8">Selesaikan pembayaran melalui metode yang kamu pilih.</p>
        <Link to="/dashboard" className="bg-primary-600 text-white px-8 py-3 rounded-lg hover:bg-primary-700 font-semibold transition-colors">
          Ke Dashboard
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Link to={`/events/${slug}`} className="inline-flex items-center text-gray-500 hover:text-gray-700 mb-6 text-sm">
        <ArrowLeft className="h-4 w-4 mr-1" />
        Kembali ke Event
      </Link>

      <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Pendaftaran Race</h1>
      {event?.name && <p className="text-gray-500 mb-6">{event.name}</p>}

      <StepIndicator current={step} />

      {/* Step 1: Pilih Kategori */}
      {step === 1 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Pilih Kategori</h2>
          {event && (
            <div className="bg-primary-50 rounded-lg p-4 mb-6 flex items-start gap-4">
              <div>
                <p className="font-semibold text-primary-800">{event.name}</p>
                {(event.eventDate || event.date) && (
                  <p className="text-sm text-primary-600">{formatDate(event.eventDate || event.date)}</p>
                )}
                {event.location && (
                  <p className="text-sm text-primary-600">{event.location}</p>
                )}
              </div>
            </div>
          )}
          <div className="space-y-4">
            {categories.length === 0 && (
              <p className="text-gray-400 text-center py-8">Tidak ada kategori tersedia</p>
            )}
            {categories.map((cat) => {
              const tier = getPricingTier(cat)
              const price = getCurrentPrice(cat)
              const fillPercent = Math.min(((cat.currentCount || 0) / (cat.maxParticipants || 1)) * 100, 100)
              const remaining = (cat.maxParticipants || 0) - (cat.currentCount || 0)
              const isFull = remaining <= 0
              const isSelected = selectedCategory?.id === cat.id

              return (
                <button
                  key={cat.id}
                  onClick={() => !isFull && handleSelectCategory(cat)}
                  disabled={isFull}
                  className={`w-full text-left border-2 rounded-xl p-5 transition-all ${
                    isFull
                      ? 'border-gray-200 opacity-60 cursor-not-allowed'
                      : isSelected
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-bold text-gray-900 text-lg">{cat.name}</p>
                      {cat.description && <p className="text-sm text-gray-500">{cat.description}</p>}
                      <p className="text-xs text-gray-400 mt-0.5">
                        {tier === 'EARLY_BIRD' ? '🟢 Early Bird' : tier === 'LATE' ? '🔴 Late Registration' : '🔵 Regular'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-extrabold text-primary-600">{formatIDR(price)}</p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" />{(cat.currentCount || 0).toLocaleString('id-ID')} terdaftar</span>
                      <span className={isFull ? 'text-red-600 font-medium' : 'text-green-600'}>
                        {isFull ? 'Penuh' : `${remaining} slot tersisa`}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full ${isFull ? 'bg-red-500' : fillPercent > 80 ? 'bg-yellow-500' : 'bg-green-500'}`}
                        style={{ width: `${fillPercent}%` }}
                      />
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
          {duplicateError && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {duplicateError}
            </div>
          )}
          <div className="flex justify-end mt-6">
            <button
              onClick={handleStep1Next}
              disabled={!selectedCategory || checkingDuplicate}
              className="flex items-center bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {checkingDuplicate ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Lanjut <ChevronRight className="h-4 w-4 ml-1" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Data Diri */}
      {step === 2 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-6">Data Diri Peserta</h2>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Lengkap *</label>
                <input {...register('fullName')} className={inputClass(errors.fullName)} placeholder="Sesuai KTP" />
                {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email *</label>
                <input {...register('email')} type="email" className={inputClass(errors.email)} />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nomor Telepon *</label>
                <input {...register('phone')} type="tel" className={inputClass(errors.phone)} placeholder="08123456789" />
                {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Jenis Kelamin *</label>
                <select {...register('gender')} className={inputClass(errors.gender)}>
                  <option value="">Pilih jenis kelamin</option>
                  <option value="MALE">Laki-laki</option>
                  <option value="FEMALE">Perempuan</option>
                </select>
                {errors.gender && <p className="mt-1 text-xs text-red-600">{errors.gender.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tanggal Lahir *</label>
                <input {...register('birthDate')} type="date" className={inputClass(errors.birthDate)} />
                {errors.birthDate && <p className="mt-1 text-xs text-red-600">{errors.birthDate.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Kewarganegaraan *</label>
                <input {...register('nationality')} className={inputClass(errors.nationality)} placeholder="Indonesia" />
                {errors.nationality && <p className="mt-1 text-xs text-red-600">{errors.nationality.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">No. KTP / Paspor *</label>
                <input {...register('idNumber')} className={inputClass(errors.idNumber)} placeholder="Nomor identitas" />
                {errors.idNumber && <p className="mt-1 text-xs text-red-600">{errors.idNumber.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Golongan Darah *</label>
                <select {...register('bloodType')} className={inputClass(errors.bloodType)}>
                  <option value="">Pilih golongan darah</option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="AB">AB</option>
                  <option value="O">O</option>
                  <option value="A_POSITIVE">A+</option>
                  <option value="A_NEGATIVE">A-</option>
                  <option value="B_POSITIVE">B+</option>
                  <option value="B_NEGATIVE">B-</option>
                  <option value="AB_POSITIVE">AB+</option>
                  <option value="AB_NEGATIVE">AB-</option>
                  <option value="O_POSITIVE">O+</option>
                  <option value="O_NEGATIVE">O-</option>
                </select>
                {errors.bloodType && <p className="mt-1 text-xs text-red-600">{errors.bloodType.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Ukuran Baju *</label>
                <select {...register('shirtSize')} className={inputClass(errors.shirtSize)}>
                  <option value="">Pilih ukuran</option>
                  {['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                {errors.shirtSize && <p className="mt-1 text-xs text-red-600">{errors.shirtSize.message}</p>}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Alamat *</label>
                <input {...register('address')} className={inputClass(errors.address)} placeholder="Jalan, RT/RW, Kelurahan" />
                {errors.address && <p className="mt-1 text-xs text-red-600">{errors.address.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Kota *</label>
                <input {...register('city')} className={inputClass(errors.city)} placeholder="Kota/Kabupaten" />
                {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Provinsi *</label>
                <select {...register('province')} className={inputClass(errors.province)}>
                  <option value="">Pilih provinsi</option>
                  {provinces.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
                {errors.province && <p className="mt-1 text-xs text-red-600">{errors.province.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Kode Pos *</label>
                <input {...register('postalCode')} className={inputClass(errors.postalCode)} placeholder="12345" />
                {errors.postalCode && <p className="mt-1 text-xs text-red-600">{errors.postalCode.message}</p>}
              </div>

              <div className="sm:col-span-2 border-t pt-5 mt-2">
                <h3 className="text-sm font-bold text-gray-700 mb-3">Kontak Darurat</h3>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama *</label>
                <input {...register('emergencyName')} className={inputClass(errors.emergencyName)} placeholder="Nama kontak darurat" />
                {errors.emergencyName && <p className="mt-1 text-xs text-red-600">{errors.emergencyName.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nomor Telepon *</label>
                <input {...register('emergencyPhone')} type="tel" className={inputClass(errors.emergencyPhone)} placeholder="08123456789" />
                {errors.emergencyPhone && <p className="mt-1 text-xs text-red-600">{errors.emergencyPhone.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Hubungan *</label>
                <input {...register('emergencyRelation')} className={inputClass(errors.emergencyRelation)} placeholder="Orang tua / Pasangan / dll" />
                {errors.emergencyRelation && <p className="mt-1 text-xs text-red-600">{errors.emergencyRelation.message}</p>}
              </div>

              <div className="sm:col-span-2 border-t pt-5 mt-2">
                <h3 className="text-sm font-bold text-gray-700 mb-3">Informasi Tambahan</h3>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Pengalaman Race Sebelumnya <span className="text-gray-400 font-normal">(opsional)</span>
                </label>
                <textarea {...register('previousRace')} rows={2} className={inputClass(false)} placeholder="Contoh: Borobudur Marathon 2023, finish time 4:30" />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Estimasi Waktu Finish <span className="text-gray-400 font-normal">(opsional)</span>
                </label>
                <input {...register('estimatedFinish')} className={inputClass(false)} placeholder="Contoh: 6 jam" />
              </div>
            </div>
          </div>

          <div className="flex justify-between mt-6">
            <button onClick={() => setStep(1)} className="px-6 py-3 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 font-medium">
              Kembali
            </button>
            <button onClick={handleStep2Next} className="flex items-center bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 font-semibold">
              Lanjut <ChevronRight className="h-4 w-4 ml-1" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Deklarasi & Persetujuan */}
      {step === 3 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-6">Deklarasi &amp; Persetujuan</h2>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-6">
            {/* Medical */}
            <div>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={medicalCondition}
                  onChange={(e) => setMedicalCondition(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-primary-600"
                />
                <span className="text-sm text-gray-700">Saya memiliki kondisi medis yang perlu diketahui panitia</span>
              </label>
              {medicalCondition && (
                <textarea
                  value={medicalDetail}
                  onChange={(e) => setMedicalDetail(e.target.value)}
                  rows={3}
                  className="w-full mt-3 px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                  placeholder="Deskripsikan kondisi medis kamu..."
                />
              )}
            </div>

            {/* Terms */}
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-primary-600"
              />
              <span className="text-sm text-gray-700">
                Saya menyetujui{' '}
                <a href="#" className="text-primary-600 underline">Syarat &amp; Ketentuan</a>{' '}
                dan peraturan lomba yang berlaku.
              </span>
            </label>

            {/* Health Declaration */}
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={agreeHealthDecl}
                onChange={(e) => setAgreeHealthDecl(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-primary-600"
              />
              <span className="text-sm text-gray-700">
                Saya menyatakan bahwa saya dalam kondisi fisik yang sehat dan siap untuk mengikuti lomba ini.
              </span>
            </label>

            {/* Promo code */}
            <div className="border-t pt-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Kode Promo</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm uppercase"
                  placeholder="Masukkan kode promo"
                />
                <button
                  type="button"
                  onClick={handleVerifyPromo}
                  disabled={verifyingPromo || !promoCode.trim()}
                  className="px-4 py-2.5 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 font-medium text-sm disabled:opacity-50"
                >
                  {verifyingPromo ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verifikasi'}
                </button>
              </div>
              {promoResult?.valid && (
                <p className="mt-2 text-sm text-green-600">
                  ✅ Diskon {formatIDR(promoResult.discount)} berhasil diterapkan!
                </p>
              )}
            </div>

            {/* Order summary */}
            <div className="bg-gray-50 rounded-lg p-4 border">
              <h3 className="font-semibold text-gray-800 mb-3">Ringkasan Pesanan</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Event</span>
                  <span className="font-medium text-gray-900">{event?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Kategori</span>
                  <span className="font-medium text-gray-900">{selectedCategory?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Harga</span>
                  <span className="font-medium">{formatIDR(basePrice)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Diskon ({promoCode})</span>
                    <span>- {formatIDR(discount)}</span>
                  </div>
                )}
                <div className="border-t pt-2 flex justify-between font-bold text-base">
                  <span>Total</span>
                  <span className="text-primary-600">{formatIDR(finalPrice)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-between mt-6">
            <button onClick={() => setStep(2)} className="px-6 py-3 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 font-medium">
              Kembali
            </button>
            <button onClick={handleStep3Next} className="flex items-center bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 font-semibold">
              Lanjut <ChevronRight className="h-4 w-4 ml-1" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Pembayaran */}
      {step === 4 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-6">Pembayaran</h2>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
            <h3 className="font-semibold text-gray-800 mb-4">Ringkasan Pesanan</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Event</span>
                <span className="font-medium text-gray-900 text-right max-w-xs">{event?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Kategori</span>
                <span className="font-medium text-gray-900">{selectedCategory?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Harga Dasar</span>
                <span className="font-medium">{formatIDR(basePrice)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Diskon</span>
                  <span>- {formatIDR(discount)}</span>
                </div>
              )}
              <div className="border-t pt-3 flex justify-between font-bold text-lg">
                <span>Total Pembayaran</span>
                <span className="text-primary-600">{formatIDR(finalPrice)}</span>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-sm text-blue-700">
            <p className="font-semibold mb-1">ℹ️ Informasi Pembayaran</p>
            <p>Kamu akan diarahkan ke halaman pembayaran Midtrans. Tersedia berbagai metode: transfer bank, e-wallet, kartu kredit, dan lainnya.</p>
          </div>

          <div className="flex justify-between">
            <button onClick={() => setStep(3)} className="px-6 py-3 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 font-medium">
              Kembali
            </button>
            <button
              onClick={handlePayment}
              disabled={submitting}
              className="flex items-center bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Bayar Sekarang {formatIDR(finalPrice)}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
