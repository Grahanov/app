import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

// GET /api/result/my
export const getMyResults = async (req, res) => {
  try {
    const userId = req.user.id
    const { bib } = req.query

    const orConditions = [{ userId: parseInt(userId) }]
    if (bib) {
      orConditions.push({ bibNumber: String(bib) })
    }

    const results = await prisma.raceResult.findMany({
      where: {
        OR: orConditions
      },
      include: {
        certificate: true
      },
      orderBy: { createdAt: 'desc' }
    })

    return successResponse(res, { results }, 'My race results fetched successfully')
  } catch (err) {
    console.error('getMyResults error:', err)
    return errorResponse(res, 'Failed to fetch my race results', 500)
  }
}

// ── Results ───────────────────────────────────────────────────────────────────

// POST /api/result/import
// Body: { results: [ { eventId, bibNumber, userId, fullName, categoryName,
//                      gunTime, chipTime, pace, distance, rank?, categoryRank?,
//                      genderRank?, status?, finishedAt? }, ... ] }
export const importResults = async (req, res) => {
  try {
    const { results } = req.body

    if (!Array.isArray(results) || results.length === 0) {
      return errorResponse(res, 'results array is required and must not be empty', 400)
    }

    const saved = []
    for (const row of results) {
      const {
        eventId, bibNumber, userId, fullName, categoryName,
        gunTime, chipTime, pace, distance,
        rank, categoryRank, genderRank, status, finishedAt
      } = row

      if (!eventId || !bibNumber || !userId || !fullName || !categoryName ||
          !gunTime || !chipTime || !pace || distance === undefined) {
        continue
      }

      const existing = await prisma.raceResult.findFirst({
        where: { eventId: parseInt(eventId), bibNumber: String(bibNumber) }
      })

      const data = {
        eventId: parseInt(eventId),
        bibNumber: String(bibNumber),
        userId: parseInt(userId),
        fullName,
        categoryName,
        gunTime,
        chipTime,
        pace,
        distance: parseFloat(distance),
        rank: rank !== undefined ? parseInt(rank) : null,
        categoryRank: categoryRank !== undefined ? parseInt(categoryRank) : null,
        genderRank: genderRank !== undefined ? parseInt(genderRank) : null,
        status: status || 'FINISHED',
        finishedAt: finishedAt ? new Date(finishedAt) : null
      }

      let record
      if (existing) {
        record = await prisma.raceResult.update({ where: { id: existing.id }, data })
      } else {
        record = await prisma.raceResult.create({ data })
      }

      saved.push(record)
    }

    return successResponse(res, { count: saved.length, results: saved }, 'Results imported', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to import results', 500)
  }
}

// GET /api/result/:eventId
// Query: page, limit, category, status, search
export const getLeaderboard = async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId)
    if (isNaN(eventId)) return errorResponse(res, 'Invalid eventId', 400)

    const page = Math.max(1, parseInt(req.query.page) || 1)
    const limit = Math.min(100, parseInt(req.query.limit) || 20)
    const skip = (page - 1) * limit

    const where = { eventId }
    if (req.query.category && req.query.category !== 'ALL') {
      where.categoryName = req.query.category
    }
    if (req.query.status && req.query.status !== 'ALL') {
      where.status = req.query.status
    }
    if (req.query.search) {
      where.OR = [
        { fullName: { contains: req.query.search } },
        { bibNumber: { contains: req.query.search } }
      ]
    }

    const [total, results] = await Promise.all([
      prisma.raceResult.count({ where }),
      prisma.raceResult.findMany({
        where,
        orderBy: [
          { status: 'desc' }, // FINISHED ('F') comes before DNF/DNS ('D')
          { rank: 'asc' },
          { chipTime: 'asc' }
        ],
        include: { certificate: true },
        skip,
        take: limit
      })
    ])

    return successResponse(res, {
      results,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    }, 'Leaderboard fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch leaderboard', 500)
  }
}

// GET /api/result/:eventId/:bibNo
export const getResultByBIB = async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId)
    const bibNumber = req.params.bibNo

    if (isNaN(eventId)) return errorResponse(res, 'Invalid eventId', 400)
    if (!bibNumber) return errorResponse(res, 'bibNumber is required', 400)

    const result = await prisma.raceResult.findFirst({
      where: { eventId, bibNumber },
      include: { certificate: true }
    })

    if (!result) return errorResponse(res, 'Result not found', 404)

    return successResponse(res, { result }, 'Result fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch result', 500)
  }
}

// GET /api/result/certificate/:id
// Generate (or return existing) certificate for a result
export const generateCertificate = async (req, res) => {
  try {
    const resultId = parseInt(req.params.id)
    if (isNaN(resultId)) return errorResponse(res, 'Invalid result id', 400)

    const raceResult = await prisma.raceResult.findUnique({
      where: { id: resultId },
      include: { certificate: true }
    })

    if (!raceResult) return errorResponse(res, 'Race result not found', 404)
    if (raceResult.status !== 'FINISHED') {
      return errorResponse(res, 'Certificate only available for FINISHED results', 400)
    }

    // Return existing certificate if already generated
    if (raceResult.certificate) {
      return successResponse(res, { certificate: raceResult.certificate }, 'Certificate already generated')
    }

    // Build a placeholder certificate URL (replace with real PDF generation logic as needed)
    const certificateUrl = `/certificates/${raceResult.eventId}/${raceResult.bibNumber}.pdf`

    const certificate = await prisma.certificate.create({
      data: {
        eventId: raceResult.eventId,
        userId: raceResult.userId,
        bibNumber: raceResult.bibNumber,
        resultId,
        certificateUrl,
        generatedAt: new Date()
      }
    })

    return successResponse(res, { certificate }, 'Certificate generated', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to generate certificate', 500)
  }
}

// ── Photos ────────────────────────────────────────────────────────────────────

// POST /api/result/photos
// Body: { photos: [ { eventId, url, thumbnailUrl?, caption?, bibTags?,
//                     photographer?, takenAt?, isPublic? }, ... ] }
export const uploadPhotos = async (req, res) => {
  try {
    const { photos } = req.body

    if (!Array.isArray(photos) || photos.length === 0) {
      return errorResponse(res, 'photos array is required and must not be empty', 400)
    }

    const created = []

    for (const photo of photos) {
      const { eventId, url, thumbnailUrl, caption, bibTags, photographer, takenAt, isPublic } = photo

      if (!eventId || !url) {
        return errorResponse(res, 'eventId and url are required for each photo', 400)
      }

      const gallery = await prisma.photoGallery.create({
        data: {
          eventId: parseInt(eventId),
          url,
          thumbnailUrl: thumbnailUrl || null,
          caption: caption || null,
          bibTags: bibTags || null,
          photographer: photographer || null,
          takenAt: takenAt ? new Date(takenAt) : null,
          isPublic: isPublic !== undefined ? Boolean(isPublic) : true
        }
      })

      // Create PhotoTag records for each BIB in bibTags
      if (bibTags) {
        const bibs = bibTags.split(',').map((b) => b.trim()).filter(Boolean)
        if (bibs.length > 0) {
          await prisma.photoTag.createMany({
            data: bibs.map((bibNumber) => ({ photoId: gallery.id, bibNumber }))
          })
        }
      }

      created.push(gallery)
    }

    return successResponse(res, { count: created.length, photos: created }, 'Photos uploaded', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to upload photos', 500)
  }
}

// GET /api/result/photos/:eventId
// Query: page, limit, bib
export const getGallery = async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId)
    if (isNaN(eventId)) return errorResponse(res, 'Invalid eventId', 400)

    const page = Math.max(1, parseInt(req.query.page) || 1)
    const limit = Math.min(100, parseInt(req.query.limit) || 20)
    const skip = (page - 1) * limit

    const where = { eventId, isPublic: true }

    // If filtering by bib number, join through PhotoTag
    if (req.query.bib) {
      const bibNumber = req.query.bib
      const taggedPhotoIds = await prisma.photoTag.findMany({
        where: { bibNumber },
        select: { photoId: true }
      })
      where.id = { in: taggedPhotoIds.map((t) => t.photoId) }
    }

    const [total, photos] = await Promise.all([
      prisma.photoGallery.count({ where }),
      prisma.photoGallery.findMany({
        where,
        include: { tags: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      })
    ])

    return successResponse(res, {
      photos,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    }, 'Gallery fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch gallery', 500)
  }
}

// ── Stats ─────────────────────────────────────────────────────────────────────

// GET /api/result/stats/:eventId
export const getStats = async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId)
    if (isNaN(eventId)) return errorResponse(res, 'Invalid eventId', 400)

    const stat = await prisma.raceStat.findUnique({ where: { eventId } })

    if (!stat) {
      // Return computed stats on the fly if no pre-aggregated record exists
      const [finishers, dnf, dns] = await Promise.all([
        prisma.raceResult.count({ where: { eventId, status: 'FINISHED' } }),
        prisma.raceResult.count({ where: { eventId, status: 'DNF' } }),
        prisma.raceResult.count({ where: { eventId, status: 'DNS' } })
      ])

      return successResponse(res, {
        stats: {
          eventId,
          totalFinishers: finishers,
          totalDNF: dnf,
          totalDNS: dns
        }
      }, 'Stats computed on the fly')
    }

    return successResponse(res, { stats: stat }, 'Stats fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch stats', 500)
  }
}

// ── Manual Result Management & Recalculation ──────────────────────────────────

// POST /api/result/record
export const recordResult = async (req, res) => {
  try {
    const {
      eventId, bibNumber, userId, fullName, categoryName,
      gunTime, chipTime, pace, distance,
      rank, categoryRank, genderRank, status, finishedAt
    } = req.body

    if (!eventId || !bibNumber || !fullName || !categoryName) {
      return errorResponse(res, 'eventId, bibNumber, fullName, and categoryName are required', 400)
    }

    const data = {
      eventId: parseInt(eventId),
      bibNumber: String(bibNumber),
      userId: userId ? parseInt(userId) : 0,
      fullName,
      categoryName,
      gunTime: gunTime || '00:00:00',
      chipTime: chipTime || '00:00:00',
      pace: pace || '0:00/km',
      distance: distance ? parseFloat(distance) : 10.0,
      rank: rank ? parseInt(rank) : null,
      categoryRank: categoryRank ? parseInt(categoryRank) : null,
      genderRank: genderRank ? parseInt(genderRank) : null,
      status: status || 'FINISHED',
      finishedAt: finishedAt ? new Date(finishedAt) : new Date()
    }

    const existing = await prisma.raceResult.findFirst({
      where: { eventId: parseInt(eventId), bibNumber: String(bibNumber) }
    })

    let record
    if (existing) {
      record = await prisma.raceResult.update({ where: { id: existing.id }, data })
    } else {
      record = await prisma.raceResult.create({ data })
    }

    return successResponse(res, { result: record }, 'Result recorded successfully', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to record result', 500)
  }
}

// PUT /api/result/:id
export const updateResult = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid id', 400)

    const existing = await prisma.raceResult.findUnique({ where: { id } })
    if (!existing) return errorResponse(res, 'Result not found', 404)

    const {
      bibNumber, fullName, categoryName,
      gunTime, chipTime, pace, distance,
      rank, categoryRank, genderRank, status, finishedAt
    } = req.body

    const data = {}
    if (bibNumber !== undefined) data.bibNumber = String(bibNumber)
    if (fullName !== undefined) data.fullName = fullName
    if (categoryName !== undefined) data.categoryName = categoryName
    if (gunTime !== undefined) data.gunTime = gunTime
    if (chipTime !== undefined) data.chipTime = chipTime
    if (pace !== undefined) data.pace = pace
    if (distance !== undefined) data.distance = parseFloat(distance)
    if (rank !== undefined) data.rank = rank ? parseInt(rank) : null
    if (categoryRank !== undefined) data.categoryRank = categoryRank ? parseInt(categoryRank) : null
    if (genderRank !== undefined) data.genderRank = genderRank ? parseInt(genderRank) : null
    if (status !== undefined) data.status = status
    if (finishedAt !== undefined) data.finishedAt = finishedAt ? new Date(finishedAt) : null

    const updated = await prisma.raceResult.update({
      where: { id },
      data
    })

    return successResponse(res, { result: updated }, 'Result updated successfully')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to update result', 500)
  }
}

// DELETE /api/result/:id
export const deleteResult = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid id', 400)

    await prisma.raceResult.delete({ where: { id } })
    return successResponse(res, null, 'Result deleted successfully')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to delete result', 500)
  }
}

// POST /api/result/recalculate/:eventId
export const recalculateRanksAndStats = async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId)
    if (isNaN(eventId)) return errorResponse(res, 'Invalid eventId', 400)

    const finished = await prisma.raceResult.findMany({
      where: { eventId, status: 'FINISHED' },
      orderBy: { chipTime: 'asc' }
    })

    const categoryCounters = {}
    for (let i = 0; i < finished.length; i++) {
      const item = finished[i]
      const overallRank = i + 1
      categoryCounters[item.categoryName] = (categoryCounters[item.categoryName] || 0) + 1
      const catRank = categoryCounters[item.categoryName]

      await prisma.raceResult.update({
        where: { id: item.id },
        data: {
          rank: overallRank,
          categoryRank: catRank
        }
      })
    }

    // Reset ranks for DNF and DNS
    await prisma.raceResult.updateMany({
      where: { eventId, status: { in: ['DNF', 'DNS'] } },
      data: { rank: null, categoryRank: null, genderRank: null }
    })

    // Compute stats
    const [totalFinishers, totalDNF, totalDNS] = await Promise.all([
      prisma.raceResult.count({ where: { eventId, status: 'FINISHED' } }),
      prisma.raceResult.count({ where: { eventId, status: 'DNF' } }),
      prisma.raceResult.count({ where: { eventId, status: 'DNS' } })
    ])

    const fastest = finished.length > 0 ? finished[0].chipTime : null
    const slowest = finished.length > 0 ? finished[finished.length - 1].chipTime : null

    // Compute average time
    let avgFinishTime = null
    if (finished.length > 0) {
      const totalSeconds = finished.reduce((acc, curr) => {
        const parts = curr.chipTime.split(':').map(Number)
        if (parts.length === 3) {
          return acc + parts[0] * 3600 + parts[1] * 60 + parts[2]
        }
        return acc
      }, 0)
      const avgSec = Math.round(totalSeconds / finished.length)
      const h = String(Math.floor(avgSec / 3600)).padStart(2, '0')
      const m = String(Math.floor((avgSec % 3600) / 60)).padStart(2, '0')
      const s = String(avgSec % 60).padStart(2, '0')
      avgFinishTime = `${h}:${m}:${s}`
    }

    const stat = await prisma.raceStat.upsert({
      where: { eventId },
      create: {
        eventId,
        totalFinishers,
        totalDNF,
        totalDNS,
        fastestTime: fastest,
        slowestTime: slowest,
        avgFinishTime
      },
      update: {
        totalFinishers,
        totalDNF,
        totalDNS,
        fastestTime: fastest,
        slowestTime: slowest,
        avgFinishTime
      }
    })

    return successResponse(res, {
      recalculatedCount: finished.length,
      stats: stat
    }, 'Ranks and stats recalculated successfully')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to recalculate ranks and stats', 500)
  }
}
