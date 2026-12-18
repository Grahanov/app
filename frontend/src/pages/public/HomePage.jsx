import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  MapPin,
  Users,
  Compass,
  CheckCircle2,
  Sparkles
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
    name: 'North Bandung Trail Challenge 2026',
    slug: 'north-bandung-trail-challenge-2026',
    date: '2026-08-17',
    location: 'Lembang - Cikole, Bandung Utara',
    categoryCount: 3,
    status: 'open',
    image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80'
  }
]

export default function HomePage() {
  const { data: eventsData, isLoading } = useQuery({
    queryKey: ['featuredEvents'],
    queryFn: () => eventService.getEvents({ limit: 3 })
  })

  const apiEvents = eventsData?.data?.events || eventsData?.events || []
  const displayEvents =
    apiEvents.length > 0
      ? apiEvents.map((e) => ({
        id: e.id,
        name: e.name,
        slug: e.slug,
        date: e.eventDate || e.date,
        location: e.location,
        categoryCount: Array.isArray(e.categories)
          ? e.categories.length
          : e.categoryCount || 0,
        status: mapStatus(e.status),
        image: e.imageUrl || e.bannerUrl || null
      }))
      : mockEvents

  return (
    <div className="bg-cream text-ink">
      {/* ── 1. Hero Section ────────────────────────────────────────────── */}
      <section
        id="home"
        className="relative min-h-[760px] h-[92vh] max-h-[920px] flex items-center text-white bg-[#243d31] overflow-hidden"
        style={{
          backgroundImage: `url("https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2200&q=88")`,
          backgroundPosition: 'center 48%',
          backgroundSize: 'cover'
        }}
      >
        {/* Dark Natural Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a1913]/85 via-[#0a1913]/55 to-[#0a1913]/25 z-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a1913]/70 via-transparent to-transparent z-0" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="max-w-3xl pt-16">
            <div className="text-xs uppercase tracking-[0.24em] font-bold text-lime flex items-center gap-3 mb-6">
              <span className="w-9 h-[1px] bg-lime inline-block"></span>
              Explore the highlands · Bandung, Indonesia
            </div>

            <h1 className="font-heading font-extrabold text-5xl sm:text-7xl lg:text-[88px] leading-[0.98] tracking-[-0.06em] mb-6">
              Find your <br />
              <span className="italic font-medium text-lime font-sans">wild.</span> Find <br />
              your people.
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-white/85 max-w-xl mb-10">
              Di utara Bandung, setiap jalur punya cerita. Temukan ruang untuk
              berlari, menjelajah alam, dan tumbuh bersama komunitas yang
              menyambut siapa saja.
            </p>

            <div className="flex flex-wrap gap-4 items-center">
              <Link
                to="/events"
                className="inline-flex items-center gap-2.5 bg-lime hover:bg-lime-hover text-ink font-heading font-bold text-sm px-7 py-4 rounded-full transition-all transform hover:-translate-y-0.5 shadow-lg"
              >
                <span>Run with KauYou!</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <a
                href="#about"
                className="inline-flex items-center gap-2 border border-white/50 hover:bg-white/15 text-white font-heading font-bold text-sm px-7 py-4 rounded-full transition-all"
              >
                <span>Discover our story</span>
                <span>↓</span>
              </a>
            </div>
          </div>
        </div>

        {/* Hero vertical note */}
        <div className="hidden lg:block absolute bottom-12 right-12 text-xs uppercase tracking-[0.2em] text-white/70 font-mono [writing-mode:vertical-rl] z-10">
          Lembang · Cikole · Tangkuban Parahu
        </div>
      </section>

      {/* ── 2. Intro Section (#about) ─────────────────────────────────── */}
      <section id="about" className="py-24 sm:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-start">
            <div className="lg:col-span-5">
              <span className="text-xs uppercase tracking-[0.2em] text-forest font-bold block mb-3">
                01 / More than a run
              </span>
              <h2 className="font-heading font-extrabold text-3xl sm:text-5xl leading-[1.12] tracking-tight text-ink">
                Where trails <br />
                bring us together.
              </h2>
            </div>

            <div className="lg:col-span-7 space-y-6 text-muted text-base sm:text-lg leading-relaxed">
              <p>
                <strong className="text-ink font-semibold">North Bandung Trail</strong> adalah
                tentang menikmati perjalanan, bukan sekadar mencapai garis
                akhir. Dari hutan pinus Cikole hingga lanskap perbukitan
                Lembang, kami merayakan setiap langkah, setiap napas, dan setiap
                cerita di sepanjang jalur.
              </p>
              <p>
                Bersama <strong className="text-ink font-semibold">KauYou!</strong>, kami
                membangun ruang yang terbuka bagi pelari pemula maupun
                berpengalaman. Tidak harus paling cepat. Tidak harus paling kuat.
                Cukup datang, bergerak, dan saling menguatkan.
              </p>
              <div className="border-l-2 border-forest pl-5 py-2 font-heading font-semibold text-forest text-lg sm:text-xl italic">
                “The best trails are the ones we share.”
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Active Events Section ───────────────────────────────────── */}
      <section className="py-20 bg-paper border-y border-ink/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] text-forest font-bold block mb-2">
                Join The Race
              </span>
              <h2 className="font-heading font-extrabold text-3xl sm:text-4xl text-ink tracking-tight">
                Upcoming Race Events
              </h2>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-2 text-forest font-bold hover:text-forest-dark text-sm group"
            >
              <span>Lihat Semua Jadwal Event</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {displayEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </div>
      </section>

      {/* ── 4. Manifesto Section ───────────────────────────────────────── */}
      <section className="bg-forest text-white py-24 sm:py-28 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] text-lime font-bold block mb-3">
                Our Purpose
              </span>
              <h2 className="font-heading font-bold text-3xl sm:text-5xl leading-tight tracking-tight mb-5">
                One trail. <br />
                Many stories.
              </h2>
              <p className="text-white/75 text-base sm:text-lg leading-relaxed">
                Kami percaya alam punya cara sederhana untuk mendekatkan
                manusia. Di jalur yang sama, kita belajar menghargai perbedaan,
                menjaga alam, dan memberi ruang bagi satu sama lain.
              </p>
            </div>

            <div className="font-heading font-medium text-2xl sm:text-3xl lg:text-[34px] leading-relaxed text-lime italic lg:pl-8 border-l border-white/20">
              “To bring people together through running, exploration, and shared
              experiences, regardless of who they are or how they run.”
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. The Experience (#experience) ───────────────────────────── */}
      <section id="experience" className="py-24 sm:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] text-forest font-bold block mb-2">
                02 / The experience
              </span>
              <h2 className="font-heading font-extrabold text-3xl sm:text-5xl text-ink tracking-tight">
                More than miles. <br />
                Memories for life.
              </h2>
            </div>
            <p className="text-muted text-sm sm:text-base max-w-sm leading-relaxed">
              Setiap pertemuan adalah kesempatan untuk mengenal jalur baru,
              menemukan batas diri, dan pulang membawa cerita.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1 */}
            <article className="group relative h-[420px] rounded-xl overflow-hidden shadow-lg bg-[#43594c] text-white">
              <img
                src="https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=900&q=85"
                alt="Hutan hijau dan suasana alam pegunungan"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#091911]/90 via-[#091911]/40 to-transparent" />
              <div className="absolute bottom-8 left-8 right-8 z-10">
                <span className="text-[11px] font-mono tracking-widest text-lime font-bold">
                  01 — EXPLORE
                </span>
                <h3 className="font-heading font-bold text-2xl mt-2 mb-2">
                  Into the wild
                </h3>
                <p className="text-sm text-white/80 leading-relaxed max-w-xs">
                  Jelajahi hutan, punggung bukit, dan jalur alam Bandung Utara.
                </p>
              </div>
            </article>

            {/* Card 2 */}
            <article className="group relative h-[420px] rounded-xl overflow-hidden shadow-lg bg-[#43594c] text-white">
              <img
                src="https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=900&q=85"
                alt="Sekelompok pendaki menjelajahi jalur alam"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#091911]/90 via-[#091911]/40 to-transparent" />
              <div className="absolute bottom-8 left-8 right-8 z-10">
                <span className="text-[11px] font-mono tracking-widest text-lime font-bold">
                  02 — CONNECT
                </span>
                <h3 className="font-heading font-bold text-2xl mt-2 mb-2">
                  Run as one
                </h3>
                <p className="text-sm text-white/80 leading-relaxed max-w-xs">
                  Bergerak bersama, saling menunggu, dan tumbuh sebagai
                  komunitas.
                </p>
              </div>
            </article>

            {/* Card 3 */}
            <article className="group relative h-[420px] rounded-xl overflow-hidden shadow-lg bg-[#43594c] text-white">
              <img
                src="https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=900&q=85"
                alt="Pemandangan puncak gunung dan pegunungan"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#091911]/90 via-[#091911]/40 to-transparent" />
              <div className="absolute bottom-8 left-8 right-8 z-10">
                <span className="text-[11px] font-mono tracking-widest text-lime font-bold">
                  03 — DISCOVER
                </span>
                <h3 className="font-heading font-bold text-2xl mt-2 mb-2">
                  Beyond the summit
                </h3>
                <p className="text-sm text-white/80 leading-relaxed max-w-xs">
                  Temukan perspektif baru di setiap tanjakan dan setiap
                  perjalanan.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ── 6. Gallery Section (#gallery) ─────────────────────────────── */}
      <section id="gallery" className="py-20 bg-cream">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] text-forest font-bold block mb-2">
                03 / Trail moments
              </span>
              <h2 className="font-heading font-extrabold text-3xl sm:text-5xl text-ink tracking-tight">
                Nature is calling.
              </h2>
            </div>
            <p className="text-muted text-sm sm:text-base max-w-sm leading-relaxed">
              Udara dingin, tanah di bawah kaki, dan pemandangan yang membuat
              setiap usaha terasa berarti.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1 md:row-span-2 overflow-hidden rounded-xl h-[320px] md:h-full">
              <img
                src="https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1000&q=85"
                alt="Cahaya matahari menembus hutan pinus"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="overflow-hidden rounded-xl h-[240px]">
              <img
                src="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=800&q=85"
                alt="Pendaki menikmati pemandangan alam"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="overflow-hidden rounded-xl h-[240px]">
              <img
                src="https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=800&q=85"
                alt="Aktivitas menjelajah jalur alam bersama"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="md:col-span-2 overflow-hidden rounded-xl h-[240px]">
              <img
                src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=85"
                alt="Lanskap danau dan pegunungan berkabut"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── 7. Join Section (#join) ───────────────────────────────────── */}
      <section id="join" className="py-24 bg-[#e6eadc]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-10">
            <div className="max-w-2xl">
              <span className="text-xs uppercase tracking-[0.2em] text-forest font-bold block mb-3">
                Your trail starts here
              </span>
              <h2 className="font-heading font-extrabold text-3xl sm:text-5xl text-ink tracking-tight mb-4">
                Come as you are. <br />
                Leave with a story.
              </h2>
              <p className="text-muted text-base sm:text-lg leading-relaxed">
                Sepatu apa pun, pace berapa pun, pengalaman sebanyak apa pun —
                selalu ada tempat untukmu di perjalanan ini. Mari berlari dan
                menjelajah bersama KauYou!
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                to="/events"
                className="inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-dark text-white font-heading font-bold text-sm px-8 py-4 rounded-full transition-all shadow-md"
              >
                <span>Daftar Event Lomba</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-white/80 hover:bg-white text-ink font-heading font-bold text-sm px-8 py-4 rounded-full border border-forest/20 transition-all"
              >
                <span>Connect with KauYou!</span>
                <ArrowUpRight className="w-4 h-4 text-forest" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
