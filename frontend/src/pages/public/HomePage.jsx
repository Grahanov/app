import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Map,
  ClipboardList,
  Tag,
  Package,
  Trophy,
  ArrowRight,
  Users,
  Calendar,
  CheckCircle,
  Loader2
} from 'lucide-react'
import EventCard from '../../components/events/EventCard.jsx'
import eventService from '../../services/eventService.js'

function mapStatus(status) {
  switch (status) {
    case 'REGISTRATION_OPEN':
      return 'open'
    case 'DRAFT':
    case 'PUBLISHED':
      return 'upcoming'
    case 'REGISTRATION_CLOSED':
    case 'COMPLETED':
      return 'closed'
    case 'CANCELLED':
      return 'cancelled'
    default:
      return 'upcoming'
  }
}

const mockEvents = [
  {
    id: 1,
    name: 'Mountain Trail Challenge 2025',
    slug: 'mountain-trail-challenge-2025',
    date: '2025-08-17',
    location: 'Gunung Prau, Wonosobo, Jawa Tengah',
    categoryCount: 4,
    status: 'open',
    image: null
  }
]

const steps = [
  {
    icon: Map,
    step: '01',
    title: 'Survey & Route Design',
    description:
      'We survey every road, every turn. Our team physically rides each route to ensure safety and comfort for all participants before the race day.'
  },
  {
    icon: ClipboardList,
    step: '02',
    title: 'Online Registration',
    description:
      'Paperless and hassle-free. Register from anywhere, anytime. No walk-in registration — minimizing human error and long queues.'
  },
  {
    icon: Tag,
    step: '03',
    title: 'BIB Printing',
    description:
      'High-quality, waterproof BIB numbers printed with care. Recyclable materials because we care about the environment.'
  },
  {
    icon: Package,
    step: '04',
    title: 'Race Pack Collection',
    description:
      'Pick up your bag, shirt, BIB number, and timing chip days before the event. No hassle on race day — just show up and run!'
  },
  {
    icon: Trophy,
    step: '05',
    title: 'Race Results',
    description:
      'Official results and race photos published on the same day, or within 24 hours after the race. See your achievement right away!'
  }
]

const stats = [
  { label: 'Total Events', value: '48+', icon: Calendar },
  { label: 'Total Participants', value: '125,000+', icon: Users },
  { label: 'Races Completed', value: '32', icon: CheckCircle }
]

export default function HomePage() {
  const { data: eventsData, isLoading } = useQuery({
    queryKey: ['featuredEvents'],
    queryFn: () => eventService.getEvents({ limit: 6 })
  })

  const apiEvents = eventsData?.data?.events || eventsData?.events || []
  const displayEvents = apiEvents.length > 0
    ? apiEvents.map((e) => ({
      id: e.id,
      name: e.name,
      slug: e.slug,
      date: e.eventDate || e.date,
      location: e.location,
      categoryCount: Array.isArray(e.categories) ? e.categories.length : (e.categoryCount || 0),
      status: mapStatus(e.status),
      image: e.imageUrl || e.bannerUrl || null
    }))
    : mockEvents

  return (
    <div className="bg-gray-50">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-800 via-primary-700 to-primary-600 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 text-9xl">🏃</div>
          <div className="absolute bottom-10 right-10 text-9xl">🏅</div>
          <div className="absolute top-40 right-40 text-7xl">⏱️</div>
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
          <div className="max-w-3xl">
            <span className="inline-block bg-white bg-opacity-20 text-white text-sm font-semibold px-4 py-1.5 rounded-full mb-6">
              🏁 Race Event Management Platform
            </span>
            <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-6">
              North Bandung <br />
              <span className="text-secondary-300">Trail</span> <br />
              Running Portal
            </h1>
            <p className="text-lg md:text-xl text-blue-100 mb-8 leading-relaxed max-w-2xl">
              From route design to race results — North Bandung Trail handles every step of your running event.
              Register online, collect your race pack, and find your results all in one place.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                to="/events"
                className="inline-flex items-center justify-center bg-secondary-500 hover:bg-secondary-600 text-white font-semibold px-8 py-4 rounded-xl transition-colors text-lg"
              >
                Browse Events
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center bg-white bg-opacity-20 hover:bg-opacity-30 text-white font-semibold px-8 py-4 rounded-xl transition-colors text-lg border border-white border-opacity-30"
              >
                Create Account
              </Link>
            </div>
          </div>
        </div>
        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 60L1440 60L1440 0C1200 50 960 60 720 40C480 20 240 10 0 30L0 60Z" fill="#f9fafb" />
          </svg>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {stats.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="bg-white rounded-xl shadow-md p-6 flex items-center space-x-4 border border-gray-100"
            >
              <div className="bg-primary-50 p-3 rounded-lg">
                <Icon className="h-7 w-7 text-primary-600" />
              </div>
              <div>
                <p className="text-3xl font-extrabold text-gray-900">{value}</p>
                <p className="text-gray-500 text-sm font-medium">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">How It Works</h2>
          <p className="text-gray-500 text-lg max-w-2xl mx-auto">
            Dari Pelari untuk pelari, Friend support Friend
          </p>
        </div>
        {/*         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {steps.map(({ icon: Icon, step, title, description }) => (
            <div
              key={step}
              className="bg-white rounded-xl p-7 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center space-x-3 mb-4">
                <div className="bg-primary-100 p-3 rounded-lg">
                  <Icon className="h-6 w-6 text-primary-600" />
                </div>
                <span className="text-4xl font-black text-gray-100">{step}</span>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{description}</p>
            </div>
          ))}
        </div> */}
      </section>

      {/* Featured Events */}
      <section className="bg-gray-100 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2">
                Featured Events
              </h2>
              <p className="text-gray-500">Upcoming races you don't want to miss</p>
            </div>
            <Link
              to="/events"
              className="hidden sm:flex items-center text-primary-600 font-semibold hover:text-primary-700 transition-colors"
            >
              View All Events
              <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {displayEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
          <div className="mt-8 text-center sm:hidden">
            <Link
              to="/events"
              className="inline-flex items-center text-primary-600 font-semibold hover:text-primary-700"
            >
              View All Events
              <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="bg-gradient-to-r from-secondary-600 to-secondary-500 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-extrabold mb-4">Ready to Race?</h2>
          <p className="text-orange-100 text-lg mb-8 max-w-xl mx-auto">
            Join thousands of runners across Indonesia. Register now and get your race pack ready.
          </p>
          <Link
            to="/events"
            className="inline-flex items-center bg-white text-secondary-600 font-bold px-8 py-4 rounded-xl hover:bg-orange-50 transition-colors text-lg"
          >
            Find Your Race
            <ArrowRight className="ml-2 h-5 w-5" />
          </Link>
        </div>
      </section>
    </div>
  )
}
