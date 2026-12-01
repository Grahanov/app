import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Clean up existing seed data
  await prisma.promoCode.deleteMany({})
  await prisma.eventCategory.deleteMany({})
  await prisma.event.deleteMany({})

  // Create event
  const event = await prisma.event.create({
    data: {
      name: 'Mountain Trail Challenge 2025',
      slug: 'mountain-trail-challenge-2025',
      description: 'Mountain Trail Challenge 2025 adalah ajang lari trail bergengsi di pegunungan Jawa Tengah. Melewati jalur-jalur indah dengan pemandangan alam yang menakjubkan.',
      shortDesc: 'Lari trail bergengsi di Gunung Prau, Wonosobo, Jawa Tengah',
      location: 'Gunung Prau, Wonosobo, Jawa Tengah',
      locationDetail: 'Start/Finish: Desa Patak Banteng, Kecamatan Kejajar',
      province: 'Jawa Tengah',
      eventDate: new Date('2025-08-17'),
      registrationOpenDate: new Date('2025-01-01'),
      registrationCloseDate: new Date('2025-08-01'),
      status: 'REGISTRATION_OPEN',
      maxParticipants: 1100,
      contactEmail: 'info@mountaintrailchallenge.id',
      contactPhone: '+6281234567890',
      instagramHandle: 'mountaintrailchallenge',
    }
  })

  console.log(`Event created: ${event.name} (id: ${event.id})`)

  // Create categories
  const earlyBirdUntil = new Date('2025-05-31')
  const lateFrom = new Date('2025-07-15')

  const categories = await Promise.all([
    prisma.eventCategory.create({
      data: {
        eventId: event.id,
        name: '10K',
        description: 'Kategori 10 kilometer, cocok untuk pelari pemula',
        distance: 10.00,
        earlyBirdPrice: 150000,
        earlyBirdUntil,
        regularPrice: 200000,
        latePrice: 250000,
        lateFrom,
        currency: 'IDR',
        maxParticipants: 500,
        currentCount: 0,
        isActive: true,
      }
    }),
    prisma.eventCategory.create({
      data: {
        eventId: event.id,
        name: '25K',
        description: 'Kategori 25 kilometer, untuk pelari menengah',
        distance: 25.00,
        earlyBirdPrice: 300000,
        earlyBirdUntil,
        regularPrice: 400000,
        latePrice: 500000,
        lateFrom,
        currency: 'IDR',
        maxParticipants: 300,
        currentCount: 0,
        isActive: true,
      }
    }),
    prisma.eventCategory.create({
      data: {
        eventId: event.id,
        name: '45K',
        description: 'Kategori 45 kilometer, untuk pelari berpengalaman',
        distance: 45.00,
        earlyBirdPrice: 500000,
        earlyBirdUntil,
        regularPrice: 650000,
        latePrice: 750000,
        lateFrom,
        currency: 'IDR',
        maxParticipants: 200,
        currentCount: 0,
        isActive: true,
      }
    }),
    prisma.eventCategory.create({
      data: {
        eventId: event.id,
        name: '85K',
        description: 'Kategori 85 kilometer, ultra trail untuk pelari elite',
        distance: 85.00,
        earlyBirdPrice: 850000,
        earlyBirdUntil,
        regularPrice: 1000000,
        latePrice: 1200000,
        lateFrom,
        currency: 'IDR',
        maxParticipants: 100,
        currentCount: 0,
        isActive: true,
      }
    }),
  ])

  console.log(`Created ${categories.length} categories`)

  // Create promo codes
  const promoCodes = await Promise.all([
    prisma.promoCode.create({
      data: {
        eventId: event.id,
        code: 'EARLYBIRD10',
        type: 'PERCENTAGE',
        value: 10,
        maxUses: 100,
        usedCount: 0,
        validFrom: new Date('2025-01-01'),
        validUntil: new Date('2025-05-31'),
        isActive: true,
      }
    }),
    prisma.promoCode.create({
      data: {
        eventId: event.id,
        code: 'KOMUNITAS50',
        type: 'FIXED_AMOUNT',
        value: 50000,
        maxUses: 50,
        usedCount: 0,
        validFrom: new Date('2025-01-01'),
        validUntil: new Date('2025-08-01'),
        isActive: true,
      }
    }),
  ])

  console.log(`Created ${promoCodes.length} promo codes`)
  console.log('Seeding complete.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
