import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding rems_result database...')

  // Clean existing data
  await prisma.certificate.deleteMany({})
  await prisma.photoTag.deleteMany({})
  await prisma.photoGallery.deleteMany({})
  await prisma.raceResult.deleteMany({})
  await prisma.raceStat.deleteMany({})

  const eventId = 1

  console.log('Seeding race results for Event 1 (Mountain Trail Challenge 2025)...')

  const resultsData = [
    // 10K Category
    {
      eventId,
      bibNumber: '1001',
      userId: 2,
      fullName: 'Budi Santoso',
      categoryName: '10K',
      gunTime: '00:52:15',
      chipTime: '00:51:30',
      pace: '5:09/km',
      distance: 10.0,
      rank: 1,
      categoryRank: 1,
      genderRank: 1,
      status: 'FINISHED',
      finishedAt: new Date('2025-08-17T06:51:30Z')
    },
    {
      eventId,
      bibNumber: '1002',
      userId: 3,
      fullName: 'Ahmad Dahlan',
      categoryName: '10K',
      gunTime: '00:54:10',
      chipTime: '00:53:45',
      pace: '5:22/km',
      distance: 10.0,
      rank: 2,
      categoryRank: 2,
      genderRank: 2,
      status: 'FINISHED',
      finishedAt: new Date('2025-08-17T06:53:45Z')
    },
    {
      eventId,
      bibNumber: '1003',
      userId: 4,
      fullName: 'Siti Rahmawati',
      categoryName: '10K',
      gunTime: '00:58:30',
      chipTime: '00:57:50',
      pace: '5:47/km',
      distance: 10.0,
      rank: 3,
      categoryRank: 3,
      genderRank: 1,
      status: 'FINISHED',
      finishedAt: new Date('2025-08-17T06:57:50Z')
    },
    {
      eventId,
      bibNumber: '1004',
      userId: 5,
      fullName: 'Dian Kusuma',
      categoryName: '10K',
      gunTime: '01:02:15',
      chipTime: '01:01:20',
      pace: '6:08/km',
      distance: 10.0,
      rank: 4,
      categoryRank: 4,
      genderRank: 2,
      status: 'FINISHED',
      finishedAt: new Date('2025-08-17T07:01:20Z')
    },
    {
      eventId,
      bibNumber: '1005',
      userId: 6,
      fullName: 'Eko Prasetyo',
      categoryName: '10K',
      gunTime: '00:45:00',
      chipTime: '00:44:30',
      pace: '7:25/km',
      distance: 6.0,
      rank: null,
      categoryRank: null,
      genderRank: null,
      status: 'DNF',
      finishedAt: null
    },
    {
      eventId,
      bibNumber: '1006',
      userId: 7,
      fullName: 'Fajar Nugraha',
      categoryName: '10K',
      gunTime: '00:00:00',
      chipTime: '00:00:00',
      pace: '-',
      distance: 0.0,
      rank: null,
      categoryRank: null,
      genderRank: null,
      status: 'DNS',
      finishedAt: null
    },

    // 25K Category
    {
      eventId,
      bibNumber: '2001',
      userId: 8,
      fullName: 'Hendra Wijaya',
      categoryName: '25K',
      gunTime: '02:15:30',
      chipTime: '02:14:45',
      pace: '5:23/km',
      distance: 25.0,
      rank: 5,
      categoryRank: 1,
      genderRank: 3,
      status: 'FINISHED',
      finishedAt: new Date('2025-08-17T08:14:45Z')
    },
    {
      eventId,
      bibNumber: '2002',
      userId: 9,
      fullName: 'Maya Safitri',
      categoryName: '25K',
      gunTime: '02:28:10',
      chipTime: '02:27:00',
      pace: '5:52/km',
      distance: 25.0,
      rank: 6,
      categoryRank: 2,
      genderRank: 3,
      status: 'FINISHED',
      finishedAt: new Date('2025-08-17T08:27:00Z')
    },
    {
      eventId,
      bibNumber: '2003',
      userId: 10,
      fullName: 'Reza Pratama',
      categoryName: '25K',
      gunTime: '02:40:20',
      chipTime: '02:39:15',
      pace: '6:22/km',
      distance: 25.0,
      rank: 7,
      categoryRank: 3,
      genderRank: 4,
      status: 'FINISHED',
      finishedAt: new Date('2025-08-17T08:39:15Z')
    },

    // 45K Category
    {
      eventId,
      bibNumber: '4001',
      userId: 11,
      fullName: 'Agus Setiawan',
      categoryName: '45K',
      gunTime: '04:45:10',
      chipTime: '04:44:00',
      pace: '6:18/km',
      distance: 45.0,
      rank: 8,
      categoryRank: 1,
      genderRank: 5,
      status: 'FINISHED',
      finishedAt: new Date('2025-08-17T10:44:00Z')
    },
    {
      eventId,
      bibNumber: '4002',
      userId: 12,
      fullName: 'Rina Marlina',
      categoryName: '45K',
      gunTime: '05:12:40',
      chipTime: '05:11:15',
      pace: '6:55/km',
      distance: 45.0,
      rank: 9,
      categoryRank: 2,
      genderRank: 4,
      status: 'FINISHED',
      finishedAt: new Date('2025-08-17T11:11:15Z')
    },

    // 85K Ultra Trail
    {
      eventId,
      bibNumber: '8001',
      userId: 13,
      fullName: 'Joko Widodo',
      categoryName: '85K',
      gunTime: '10:32:00',
      chipTime: '10:30:15',
      pace: '7:24/km',
      distance: 85.0,
      rank: 10,
      categoryRank: 1,
      genderRank: 6,
      status: 'FINISHED',
      finishedAt: new Date('2025-08-17T16:30:15Z')
    },
    {
      eventId,
      bibNumber: '8002',
      userId: 14,
      fullName: 'Nurul Hidayah',
      categoryName: '85K',
      gunTime: '11:45:20',
      chipTime: '11:43:50',
      pace: '8:16/km',
      distance: 85.0,
      rank: 11,
      categoryRank: 2,
      genderRank: 5,
      status: 'FINISHED',
      finishedAt: new Date('2025-08-17T17:43:50Z')
    }
  ]

  const createdResults = []
  for (const item of resultsData) {
    const res = await prisma.raceResult.create({ data: item })
    createdResults.push(res)
  }
  console.log(`Created ${createdResults.length} race results`)

  // Create certificates for finishers
  const budiResult = createdResults.find((r) => r.bibNumber === '1001')
  if (budiResult) {
    await prisma.certificate.create({
      data: {
        eventId,
        userId: budiResult.userId,
        bibNumber: budiResult.bibNumber,
        resultId: budiResult.id,
        certificateUrl: `/certificates/${eventId}/1001.pdf`,
        generatedAt: new Date()
      }
    })
    console.log('Created certificate for Budi Santoso (BIB 1001)')
  }

  const hendraResult = createdResults.find((r) => r.bibNumber === '2001')
  if (hendraResult) {
    await prisma.certificate.create({
      data: {
        eventId,
        userId: hendraResult.userId,
        bibNumber: hendraResult.bibNumber,
        resultId: hendraResult.id,
        certificateUrl: `/certificates/${eventId}/2001.pdf`,
        generatedAt: new Date()
      }
    })
    console.log('Created certificate for Hendra Wijaya (BIB 2001)')
  }

  // Create Photo Gallery and Tags
  const photosData = [
    {
      eventId,
      url: 'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?auto=format&fit=crop&w=1200&q=80',
      thumbnailUrl: 'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?auto=format&fit=crop&w=400&q=80',
      caption: 'Pelari 10K melintasi savana Gunung Prau saat sunrise',
      bibTags: '1001,1002,1003',
      photographer: 'Trail Media Indonesia',
      takenAt: new Date('2025-08-17T06:20:00Z'),
      isPublic: true
    },
    {
      eventId,
      url: 'https://images.unsplash.com/photo-1513593771513-7b58b6c4af38?auto=format&fit=crop&w=1200&q=80',
      thumbnailUrl: 'https://images.unsplash.com/photo-1513593771513-7b58b6c4af38?auto=format&fit=crop&w=400&q=80',
      caption: 'Budi Santoso (BIB 1001) memimpin tanjakan Bukit Teletubbies',
      bibTags: '1001',
      photographer: 'Wonosobo Runners Official',
      takenAt: new Date('2025-08-17T06:35:00Z'),
      isPublic: true
    },
    {
      eventId,
      url: 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=1200&q=80',
      thumbnailUrl: 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=400&q=80',
      caption: 'Hendra Wijaya (BIB 2001) di Water Station 2 jalur 25K',
      bibTags: '2001,2002',
      photographer: 'Trail Media Indonesia',
      takenAt: new Date('2025-08-17T07:15:00Z'),
      isPublic: true
    },
    {
      eventId,
      url: 'https://images.unsplash.com/photo-1486218119243-13883505764c?auto=format&fit=crop&w=1200&q=80',
      thumbnailUrl: 'https://images.unsplash.com/photo-1486218119243-13883505764c?auto=format&fit=crop&w=400&q=80',
      caption: 'Selebrasi di garis finish Patak Banteng',
      bibTags: '1001,1002,1003,1004',
      photographer: 'REMS Official Photographer',
      takenAt: new Date('2025-08-17T07:05:00Z'),
      isPublic: true
    }
  ]

  for (const p of photosData) {
    const gallery = await prisma.photoGallery.create({
      data: {
        eventId: p.eventId,
        url: p.url,
        thumbnailUrl: p.thumbnailUrl,
        caption: p.caption,
        bibTags: p.bibTags,
        photographer: p.photographer,
        takenAt: p.takenAt,
        isPublic: p.isPublic
      }
    })

    const bibs = p.bibTags.split(',').map((b) => b.trim()).filter(Boolean)
    if (bibs.length > 0) {
      await prisma.photoTag.createMany({
        data: bibs.map((bibNumber) => ({ photoId: gallery.id, bibNumber }))
      })
    }
  }
  console.log(`Created ${photosData.length} photo gallery entries and tags`)

  // Pre-aggregated Race Stats
  await prisma.raceStat.upsert({
    where: { eventId },
    create: {
      eventId,
      totalFinishers: 11,
      totalDNF: 1,
      totalDNS: 1,
      maleFinishers: 6,
      femaleFinishers: 5,
      avgFinishTime: '04:02:18',
      fastestTime: '00:51:30',
      slowestTime: '11:43:50'
    },
    update: {
      totalFinishers: 11,
      totalDNF: 1,
      totalDNS: 1,
      maleFinishers: 6,
      femaleFinishers: 5,
      avgFinishTime: '04:02:18',
      fastestTime: '00:51:30',
      slowestTime: '11:43:50'
    }
  })
  console.log('Created RaceStat for Event 1')

  console.log('rems_result seed complete!')
}

main()
  .catch((e) => {
    console.error('Seed error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
