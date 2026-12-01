import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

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
// Query: page, limit, category, status
export const getLeaderboard = async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId)
    if (isNaN(eventId)) return errorResponse(res, 'Invalid eventId', 400)

    const page = Math.max(1, parseInt(req.query.page) || 1)
    const limit = Math.min(100, parseInt(req.query.limit) || 20)
    const skip = (page - 1) * limit

    const where = { eventId }
    if (req.query.category) where.categoryName = req.query.category
    if (req.query.status) where.status = req.query.status

    const [total, results] = await Promise.all([
      prisma.raceResult.count({ where }),
      prisma.raceResult.findMany({
        where,
        orderBy: [{ rank: 'asc' }, { chipTime: 'asc' }],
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
