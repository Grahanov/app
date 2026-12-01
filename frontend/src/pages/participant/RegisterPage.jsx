import { useState } from 'react'
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, ArrowLeft, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { createRegistration } from '../../services/registrationService.js'
import useAuthStore from '../../store/authStore.js'

const registrationSchema = z.object({
  fullName: z.string().min(3, 'Full name required'),
  phone: z.string().min(10, 'Valid phone number required'),
  dateOfBirth: z.string().min(1, 'Date of birth required'),
  gender: z.enum(['M', 'F'], { required_error: 'Gender is required' }),
  emergencyContact: z.string().min(10, 'Emergency contact number required'),
  tshirtSize: z.enum(['XS', 'S', 'M', 'L', 'XL', 'XXL'], { required_error: 'T-shirt size required' }),
  bloodType: z.enum(['A', 'B', 'AB', 'O'], { required_error: 'Blood type required' }),
  medicalCondition: z.string().optional(),
  agreeTerms: z.literal(true, { errorMap: () => ({ message: 'You must agree to the terms' }) })
})

export default function RegisterPage() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const category = searchParams.get('category') || ''
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      phone: user?.phone || ''
    }
  })

  const onSubmit = async (data) => {
    setIsSubmitting(true)
    try {
      await createRegistration({ ...data, eventSlug: slug, categoryName: category })
      setSubmitted(true)
      toast.success('Registration successful!')
    } catch (error) {
      const message = error?.response?.data?.message || 'Registration failed. Please try again.'
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <CheckCircle className="h-20 w-20 text-green-500 mx-auto mb-6" />
        <h1 className="text-3xl font-extrabold text-gray-900 mb-3">Registration Complete!</h1>
        <p className="text-gray-500 mb-8">
          Your registration for <strong>{category}</strong> has been submitted. Check your dashboard for details.
        </p>
        <Link
          to="/dashboard"
          className="bg-primary-600 text-white px-8 py-3 rounded-lg hover:bg-primary-700 font-semibold transition-colors"
        >
          Go to Dashboard
        </Link>
      </div>
    )
  }

  const inputClass = (hasError) =>
    `w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm ${
      hasError ? 'border-red-400 bg-red-50' : 'border-gray-200'
    }`

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Link
        to={`/events/${slug}`}
        className="inline-flex items-center text-gray-500 hover:text-gray-700 mb-6 text-sm"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Back to Event
      </Link>

      <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Race Registration</h1>
      {category && (
        <p className="text-gray-500 mb-8">
          Registering for: <span className="font-semibold text-primary-600">{category}</span>
        </p>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Full Name */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Full Name</label>
              <input {...register('fullName')} className={inputClass(errors.fullName)} placeholder="As per ID card" />
              {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>}
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Phone Number</label>
              <input {...register('phone')} type="tel" className={inputClass(errors.phone)} placeholder="08123456789" />
              {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
            </div>

            {/* Date of Birth */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Date of Birth</label>
              <input {...register('dateOfBirth')} type="date" className={inputClass(errors.dateOfBirth)} />
              {errors.dateOfBirth && <p className="mt-1 text-xs text-red-600">{errors.dateOfBirth.message}</p>}
            </div>

            {/* Gender */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Gender</label>
              <select {...register('gender')} className={inputClass(errors.gender)}>
                <option value="">Select gender</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
              </select>
              {errors.gender && <p className="mt-1 text-xs text-red-600">{errors.gender.message}</p>}
            </div>

            {/* Blood Type */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Blood Type</label>
              <select {...register('bloodType')} className={inputClass(errors.bloodType)}>
                <option value="">Select blood type</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="AB">AB</option>
                <option value="O">O</option>
              </select>
              {errors.bloodType && <p className="mt-1 text-xs text-red-600">{errors.bloodType.message}</p>}
            </div>

            {/* T-shirt Size */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">T-Shirt Size</label>
              <select {...register('tshirtSize')} className={inputClass(errors.tshirtSize)}>
                <option value="">Select size</option>
                {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              {errors.tshirtSize && <p className="mt-1 text-xs text-red-600">{errors.tshirtSize.message}</p>}
            </div>

            {/* Emergency Contact */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Emergency Contact</label>
              <input {...register('emergencyContact')} type="tel" className={inputClass(errors.emergencyContact)} placeholder="Family member phone" />
              {errors.emergencyContact && <p className="mt-1 text-xs text-red-600">{errors.emergencyContact.message}</p>}
            </div>

            {/* Medical Condition */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Medical Condition <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <textarea
                {...register('medicalCondition')}
                rows={3}
                className={inputClass(false)}
                placeholder="Any known medical conditions, allergies, etc."
              />
            </div>
          </div>

          {/* Terms */}
          <div className="flex items-start space-x-3">
            <input
              {...register('agreeTerms')}
              type="checkbox"
              id="agreeTerms"
              className="mt-1 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <label htmlFor="agreeTerms" className="text-sm text-gray-600">
              I agree to the{' '}
              <a href="#" className="text-primary-600 underline">
                Terms and Conditions
              </a>{' '}
              and confirm that I am physically fit to participate in this race.
            </label>
          </div>
          {errors.agreeTerms && <p className="text-xs text-red-600">{errors.agreeTerms.message}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-primary-600 text-white py-3 px-4 rounded-lg hover:bg-primary-700 font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Submitting...
              </>
            ) : (
              'Complete Registration'
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
