import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Flag, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { login } from '../../services/authService.js'
import useAuthStore from '../../store/authStore.js'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters')
})

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get('redirect') || '/dashboard'
  const loginStore = useAuthStore((state) => state.login)

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' }
  })

  const onSubmit = async (data) => {
    setIsSubmitting(true)
    try {
      const response = await login(data.email, data.password)
      const dataObj = response.data || response
      const user = dataObj.user
      const token = dataObj.accessToken || dataObj.token
      loginStore(user, token)
      toast.success(`Welcome back, ${user.fullName || user.email}!`)

      // If user is admin/organizer and logging in without specific redirect, go to admin
      const isAdmin = ['SUPER_ADMIN', 'EVENT_ORGANIZER', 'ADMIN'].includes(user?.role?.toUpperCase())
      if (isAdmin && redirect === '/dashboard') {
        navigate('/admin')
      } else {
        navigate(redirect)
      }
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        'Login failed. Please check your credentials.'
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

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
            Welcome back
          </h1>
          <p className="mt-1.5 text-cream/70 text-xs sm:text-sm">
            Sign in to track your trail events and registration
          </p>
        </div>

        {/* Card */}
        <div className="bg-paper rounded-3xl shadow-2xl border border-ink/10 p-7 sm:p-9 backdrop-blur-md">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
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
                className={`w-full px-4 py-3 bg-cream/50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest focus:bg-white transition-all text-sm text-ink placeholder:text-muted/60 ${errors.email ? 'border-red-400 bg-red-50/60' : 'border-ink/15'
                  }`}
              />
              {errors.email && (
                <p className="mt-1.5 text-xs text-red-600 font-medium">{errors.email.message}</p>
              )}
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
                  autoComplete="current-password"
                  {...register('password')}
                  placeholder="••••••••"
                  className={`w-full px-4 py-3 bg-cream/50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-forest focus:bg-white transition-all text-sm text-ink pr-12 ${errors.password ? 'border-red-400 bg-red-50/60' : 'border-ink/15'
                    }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-600 font-medium">{errors.password.message}</p>
              )}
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
                  Signing in...
                </>
              ) : (
                <>
                  Sign In to Trail Portal
                  <span>↗</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-ink/10 text-center">
            <p className="text-xs text-muted">
              Don't have an account yet?{' '}
              <Link to="/register" className="text-forest font-bold hover:text-ink underline decoration-lime decoration-2 underline-offset-2">
                Join the movement
              </Link>
            </p>
          </div>
        </div>

        {/* Footer info */}
        <p className="mt-8 text-center text-[11px] text-cream/50 uppercase tracking-widest font-heading">
          Find your wild · Find your people
        </p>
      </div>
    </div>
  )
}
