import prisma from '../src/config/database.js'

async function main() {
  console.log('--- Seeding Race Pack Database ---')

  const eventId = 1

  // 1. Clear existing seed data if any
  await prisma.collectionRecord.deleteMany()
  await prisma.slotBooking.deleteMany()
  await prisma.collectionSlot.deleteMany()
  await prisma.inventory.deleteMany()
  await prisma.racePackItem.deleteMany()

  console.log('Cleared existing race pack data.')

  // 2. Create Collection Slots
  const slotsData = [
    {
      eventId,
      date: new Date('2025-08-15T00:00:00.000Z'),
      startTime: '09:00',
      endTime: '12:00',
      location: 'GOR Wonosobo, Ruang Yudistira Lt. 1',
      maxCapacity: 250,
      currentBookings: 0,
      isActive: true
    },
    {
      eventId,
      date: new Date('2025-08-15T00:00:00.000Z'),
      startTime: '13:00',
      endTime: '17:00',
      location: 'GOR Wonosobo, Ruang Yudistira Lt. 1',
      maxCapacity: 350,
      currentBookings: 0,
      isActive: true
    },
    {
      eventId,
      date: new Date('2025-08-16T00:00:00.000Z'),
      startTime: '08:00',
      endTime: '12:00',
      location: 'GOR Wonosobo, Ruang Yudistira Lt. 1',
      maxCapacity: 300,
      currentBookings: 0,
      isActive: true
    },
    {
      eventId,
      date: new Date('2025-08-16T00:00:00.000Z'),
      startTime: '13:00',
      endTime: '18:00',
      location: 'Basecamp Patak Banteng Outdoor Race Village',
      maxCapacity: 200,
      currentBookings: 0,
      isActive: true
    }
  ]

  const createdSlots = []
  for (const s of slotsData) {
    const slot = await prisma.collectionSlot.create({ data: s })
    createdSlots.push(slot)
  }
  console.log(`Created ${createdSlots.length} collection slots.`)

  // 3. Create Race Pack Items & Inventories
  const itemsData = [
    {
      name: 'Official Running Jersey MTC 2025 (Dry-fit)',
      description: 'Jersey sublimasi polyester dry-fit premium dengan reflective accents',
      quantity: 1100,
      unit: 'pcs',
      allocated: 1,
      collected: 0
    },
    {
      name: 'Waterproof Drawstring Bag MTC',
      description: 'Tas serut tahan air bahan ripstop honeycomb untuk race kit',
      quantity: 1100,
      unit: 'pcs',
      allocated: 1,
      collected: 0
    },
    {
      name: 'Tyvek BIB Number + RFID Timing Chip',
      description: 'Nomor dada Tyvek sintetis anti-air dengan dual disposable timing tag',
      quantity: 1100,
      unit: 'pcs',
      allocated: 1,
      collected: 0
    },
    {
      name: 'Energy Gel & Electrolyte Sachets',
      description: 'Paket nutrisi 2x GU Energy Gel + 1 botol tablet elektrolit',
      quantity: 1100,
      unit: 'pack',
      allocated: 1,
      collected: 0
    },
    {
      name: 'Race Guidebook & Official Merchandise Sticker',
      description: 'Buku panduan rute, peta elevasi, cut-off time, dan stiker MTC',
      quantity: 1100,
      unit: 'kit',
      allocated: 1,
      collected: 0
    },
    {
      name: 'Emergency Thermal Foil Blanket',
      description: 'Selimut darurat thermal reflektif (Mandatory gear 45K & 85K)',
      quantity: 350,
      unit: 'pcs',
      allocated: 0,
      collected: 0
    }
  ]

  for (const itemData of itemsData) {
    const { allocated, collected, ...baseItem } = itemData
    const item = await prisma.racePackItem.create({
      data: {
        eventId,
        ...baseItem,
        inventory: {
          create: {
            totalStock: baseItem.quantity,
            allocated,
            collected,
            remaining: baseItem.quantity - allocated
          }
        }
      }
    })
    console.log(`Created race pack item: ${item.name}`)
  }

  // 4. Create Initial Booking for Registration 1 (Budi Santoso, userId: 4)
  const firstSlot = createdSlots[0]
  const sampleBooking = await prisma.slotBooking.create({
    data: {
      slotId: firstSlot.id,
      registrationId: 1,
      userId: 4,
      status: 'CONFIRMED'
    }
  })

  await prisma.collectionSlot.update({
    where: { id: firstSlot.id },
    data: { currentBookings: 1 }
  })

  console.log(`Created sample booking for registrationId=1 in Slot ${firstSlot.id}`)
  console.log('--- Race Pack Seeding Completed Successfully ---')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
