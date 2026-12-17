import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding BIB templates and initial numbers...')

  // 1. Seed Templates
  const defaultTemplate = await prisma.bibTemplate.upsert({
    where: { id: 1 },
    update: {},
    create: {
      name: 'Standard Waterproof Tyvek 20x14cm',
      width: 200,
      height: 140,
      isDefault: true,
      design: {
        background: '#ffffff',
        headerText: 'MOUNTAIN TRAIL CHALLENGE 2025',
        headerColor: '#1e3a8a',
        bibColor: '#111827',
        fontFamily: 'Impact, sans-serif',
        showQrCode: true,
        showEmergencyContact: true,
        showCategory: true,
        sponsorLogos: true,
      }
    }
  })
  console.log('Template created/verified:', defaultTemplate.name)

  const ultraTemplate = await prisma.bibTemplate.upsert({
    where: { id: 2 },
    update: {},
    create: {
      name: 'Ultra Distance Reflective 22x15cm',
      width: 220,
      height: 150,
      isDefault: false,
      design: {
        background: '#0f172a',
        headerText: 'MTC ULTRA TRAIL 85K',
        headerColor: '#f59e0b',
        bibColor: '#ffffff',
        fontFamily: 'Impact, sans-serif',
        showQrCode: true,
        showEmergencyContact: true,
        showCategory: true,
        sponsorLogos: true,
      }
    }
  })
  console.log('Template created/verified:', ultraTemplate.name)

  // 2. Generate initial stock of BIB numbers for Event 1 (Mountain Trail Challenge 2025)
  // 10K (1001-1100), 25K (2001-2100), 45K (4001-4050), 85K (8001-8030)
  const bibsToSeed = [
    ...Array.from({ length: 50 }, (_, i) => ({ eventId: 1, bibNo: `10${String(i + 1).padStart(2, '0')}`, status: 'AVAILABLE' })),
    ...Array.from({ length: 50 }, (_, i) => ({ eventId: 1, bibNo: `25${String(i + 1).padStart(2, '0')}`, status: 'AVAILABLE' })),
    ...Array.from({ length: 30 }, (_, i) => ({ eventId: 1, bibNo: `45${String(i + 1).padStart(2, '0')}`, status: 'AVAILABLE' })),
    ...Array.from({ length: 20 }, (_, i) => ({ eventId: 1, bibNo: `85${String(i + 1).padStart(2, '0')}`, status: 'AVAILABLE' }))
  ]

  const count = await prisma.bibNumber.createMany({
    data: bibsToSeed,
    skipDuplicates: true
  })
  console.log(`Initial BIB numbers seeded: ${count.count} numbers for event 1.`)
}

main()
  .catch((e) => {
    console.error('Error seeding bib-service:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
