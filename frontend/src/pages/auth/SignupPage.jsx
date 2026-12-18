import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Flag, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { signup } from '../../services/authService.js'

const signupSchema = z
  .object({
    fullName: z.string().min(3, 'Full name must be at least 3 characters'),
    email: z.string().email('Please enter a valid email address'),
    phone: z
      .string()
      .min(10, 'Phone number must be at least 10 digits')
      .regex(/^[0-9+\-\s]+$/, 'Please enter a valid phone number'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string()
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword']
  })

function FieldError({ error }) {
  if (!error) return null
  return <p className="mt-1.5 text-xs text-red-600">{error.message}</p>
}

export default function SignupPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(signupSchema)
  })

  const onSubmit = async (data) => {
    setIsSubmitting(true)
    const { confirmPassword, ...payload } = data
    try {
      await signup(payload)
      toast.success('Account created! Please sign in.')
      navigate('/login')
    } catch (error) {
      const message =
        error?.response?.data?.message || 'Registration failed. Please try again.'
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputClass = (hasError) =>
    `w-full px-4 py-3 bg-cream/50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest focus:bg-white transition-all text-sm text-ink placeholder:text-muted/60 ${hasError ? 'border-red-400 bg-red-50/60' : 'border-ink/15'
    }`

  return (
    <div className="min-h-screen bg-ink relative flex items-center justify-center px-4 py-12 overflow-hidden">
      {/* Background Hero Image with Nature Tint */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2200&q=88"
          alt="Highland Trail"
          className="w-full h-full object-cover opacity-35 filter brightness-75 contrast-125"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/80 to-ink/60" />
      </div>

      <div className="max-w-md w-full relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex flex-col items-center group">
            <div className="w-14 h-14 rounded-full border border-lime/40 bg-forest/80 flex items-center justify-center text-lime text-2xl mb-3 shadow-lg group-hover:border-lime transition-colors">
              ↟
            </div>
            <span className="font-heading font-extrabold text-xl tracking-[0.18em] text-cream uppercase">
              North Bandung Trail
            </span>
            <span className="text-[10px] tracking-[0.3em] font-semibold text-lime uppercase mt-0.5">
              By KauYou!
            </span>
          </Link>
          <h1 className="mt-5 font-heading text-2xl sm:text-3xl font-bold text-cream">
            Join the Movement
          </h1>
          <p className="mt-1.5 text-cream/70 text-xs sm:text-sm">
            Create an account to register for upcoming trail runs & community sessions
          </p>
        </div>

        {/* Card */}
        <div className="bg-paper rounded-3xl shadow-2xl border border-ink/10 p-7 sm:p-9 backdrop-blur-md">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            {/* Full Name */}
            <div>
              <label htmlFor="fullName" className="block text-xs font-bold uppercase tracking-wider text-ink/80 mb-1.5 font-heading">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                {...register('fullName')}
                placeholder="Rafi Pratama"
                className={inputClass(errors.fullName)}
              />
              <FieldError error={errors.fullName} />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-ink/80 mb-1.5 font-heading">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                {...register('email')}
                placeholder="runner@kauYou!.id"
                className={inputClass(errors.email)}
              />
              <FieldError error={errors.email} />
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-xs font-bold uppercase tracking-wider text-ink/80 mb-1.5 font-heading">
                WhatsApp / Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                {...register('phone')}
                placeholder="081234567890"
                className={inputClass(errors.phone)}
              />
              <FieldError error={errors.phone} />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-ink/80 mb-1.5 font-heading">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  {...register('password')}
                  placeholder="Min. 8 characters"
                  className={inputClass(errors.password) + ' pr-12'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <FieldError error={errors.password} />
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className="block text-xs font-bold uppercase tracking-wider text-ink/80 mb-1.5 font-heading">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  {...register('confirmPassword')}
                  placeholder="Repeat your password"
                  className={inputClass(errors.confirmPassword) + ' pr-12'}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition-colors"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <FieldError error={errors.confirmPassword} />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 bg-lime text-ink hover:bg-[#e5f2c2] py-3.5 px-4 rounded-xl font-heading font-bold text-sm tracking-wide transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.99]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-ink" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account / Join Movement
                  <span>↗</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-ink/10 text-center">
            <p className="text-xs text-muted">
              Already have an account?{' '}
              <Link to="/login" className="text-forest font-bold hover:text-ink underline decoration-lime decoration-2 underline-offset-2">
                Sign in here
              </Link>
            </p>
          </div>
        </div>

        {/* Footer info */}
        <p className="mt-8 text-center text-[11px] text-cream/50 uppercase tracking-widest font-heading">
          Lembang · Cikole · Tangkuban Parahu
        </p>
      </div>
    </div>
  )
}
