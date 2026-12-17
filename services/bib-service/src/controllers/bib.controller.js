import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

// GET /api/bib/stats/:eventId
export const getBIBStats = async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId)
    if (isNaN(eventId)) return errorResponse(res, 'Invalid eventId', 400)

    const [total, available, assigned, printed, damaged] = await Promise.all([
      prisma.bibNumber.count({ where: { eventId } }),
      prisma.bibNumber.count({ where: { eventId, status: 'AVAILABLE' } }),
      prisma.bibNumber.count({ where: { eventId, status: 'ASSIGNED' } }),
      prisma.bibNumber.count({ where: { eventId, status: 'PRINTED' } }),
      prisma.bibNumber.count({ where: { eventId, status: 'DAMAGED' } })
    ])

    const totalJobs = await prisma.printJob.count({ where: { eventId } })

    return successResponse(res, {
      stats: {
        total,
        available,
        assigned,
        printed,
        damaged,
        totalJobs
      }
    }, 'BIB stats fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch BIB stats', 500)
  }
}

// GET /api/bib/numbers/:eventId
// Query: page, limit, status, search
export const getBIBNumbers = async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId)
    if (isNaN(eventId)) return errorResponse(res, 'Invalid eventId', 400)

    const { page = 1, limit = 20, status, search } = req.query
    const skip = (parseInt(page) - 1) * parseInt(limit)
    const take = parseInt(limit)

    const where = { eventId }
    if (status && status !== 'ALL') {
      where.status = status
    }
    if (search) {
      where.bibNo = { contains: search }
    }

    const [total, items] = await Promise.all([
      prisma.bibNumber.count({ where }),
      prisma.bibNumber.findMany({
        where,
        skip,
        take,
        orderBy: { bibNo: 'asc' },
        include: {
          assignment: true
        }
      })
    ])

    return successResponse(res, {
      items,
      pagination: {
        page: parseInt(page),
        limit: take,
        total,
        totalPages: Math.ceil(total / take)
      }
    }, 'BIB numbers fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch BIB numbers', 500)
  }
}

// POST /api/bib/generate/:eventId
// Body: { startNumber, count, prefix }
export const generateBIBs = async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId)
    if (isNaN(eventId)) return errorResponse(res, 'Invalid eventId', 400)

    const { startNumber, count, prefix = '', padLength = 4 } = req.body
    if (!startNumber || !count || count < 1) {
      return errorResponse(res, 'startNumber and count (>= 1) are required', 400)
    }

    const start = parseInt(startNumber)
    const total = parseInt(count)

    const data = Array.from({ length: total }, (_, i) => ({
      eventId,
      bibNo: `${prefix}${String(start + i).padStart(padLength, '0')}`,
      status: 'AVAILABLE'
    }))

    const result = await prisma.bibNumber.createMany({ data, skipDuplicates: true })

    return successResponse(res, { created: result.count }, `Generated ${result.count} BIB numbers`, 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to generate BIB numbers', 500)
  }
}

// POST /api/bib/assign
// Body: { eventId, registrationId, bibNumberId (optional), bibNo (optional) }
export const assignBIB = async (req, res) => {
  try {
    const { eventId, registrationId, bibNumberId, bibNo } = req.body

    if (!eventId || !registrationId) {
      return errorResponse(res, 'eventId and registrationId are required', 400)
    }

    const regId = parseInt(registrationId)
    const evtId = parseInt(eventId)

    // Check if already assigned
    const existingAssignment = await prisma.bibAssignment.findUnique({
      where: { registrationId: regId },
      include: { bibNumber: true }
    })
    if (existingAssignment) {
      return errorResponse(res, `Participant already assigned BIB: ${existingAssignment.bibNumber.bibNo}`, 400)
    }

    let targetBib

    if (bibNumberId) {
      targetBib = await prisma.bibNumber.findFirst({
        where: { id: parseInt(bibNumberId), eventId: evtId, status: 'AVAILABLE' }
      })
    } else if (bibNo) {
      targetBib = await prisma.bibNumber.findFirst({
        where: { bibNo, eventId: evtId, status: 'AVAILABLE' }
      })
    } else {
      // Pick first available
      targetBib = await prisma.bibNumber.findFirst({
        where: { eventId: evtId, status: 'AVAILABLE' },
        orderBy: { bibNo: 'asc' }
      })
    }

    if (!targetBib) {
      return errorResponse(res, 'No available BIB number found', 404)
    }

    const assignment = await prisma.$transaction(async (tx) => {
      await tx.bibNumber.update({
        where: { id: targetBib.id },
        data: { status: 'ASSIGNED' }
      })

      return tx.bibAssignment.create({
        data: {
          bibNumberId: targetBib.id,
          registrationId: regId,
          printStatus: 'PENDING'
        },
        include: { bibNumber: true }
      })
    })

    return successResponse(res, { assignment }, `BIB ${targetBib.bibNo} successfully assigned`)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to assign BIB', 500)
  }
}

// GET /api/bib/:registrationId
export const getBIBByRegistration = async (req, res) => {
  try {
    const registrationId = parseInt(req.params.registrationId)
    if (isNaN(registrationId)) return errorResponse(res, 'Invalid registrationId', 400)

    const assignment = await prisma.bibAssignment.findUnique({
      where: { registrationId },
      include: {
        bibNumber: true,
        printJob: { include: { printJob: true } }
      }
    })

    if (!assignment) return errorResponse(res, 'BIB assignment not found', 404)

    return successResponse(res, { assignment }, 'BIB assignment fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch BIB assignment', 500)
  }
}

// PUT /api/bib/:id/status
// Body: { printStatus, printedAt, deliveredAt }
export const updatePrintStatus = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid assignment id', 400)

    const { printStatus, printedAt, deliveredAt } = req.body
    const allowedStatuses = ['PENDING', 'PRINTING', 'PRINTED', 'DELIVERED']
    if (!printStatus || !allowedStatuses.includes(printStatus)) {
      return errorResponse(res, `printStatus must be one of: ${allowedStatuses.join(', ')}`, 400)
    }

    const existing = await prisma.bibAssignment.findUnique({ where: { id } })
    if (!existing) return errorResponse(res, 'BIB assignment not found', 404)

    const data = { printStatus }
    if (printedAt) data.printedAt = new Date(printedAt)
    if (deliveredAt) data.deliveredAt = new Date(deliveredAt)

    if (printStatus === 'PRINTED' || printStatus === 'DELIVERED') {
      await prisma.bibNumber.update({
        where: { id: existing.bibNumberId },
        data: { status: 'PRINTED' }
      })
    }

    const assignment = await prisma.bibAssignment.update({
      where: { id },
      data,
      include: { bibNumber: true }
    })

    return successResponse(res, { assignment }, 'Print status updated')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to update print status', 500)
  }
}

// GET /api/bib/jobs
export const getPrintJobs = async (req, res) => {
  try {
    const { eventId } = req.query
    const where = eventId ? { eventId: parseInt(eventId) } : {}

    const jobs = await prisma.printJob.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: {
            bibAssignment: {
              include: { bibNumber: true }
            }
          }
        }
      }
    })

    return successResponse(res, { jobs }, 'Print jobs fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch print jobs', 500)
  }
}

// POST /api/bib/jobs
// Body: { eventId, name, registrationIds[] }
export const createPrintJob = async (req, res) => {
  try {
    const { eventId, name, registrationIds } = req.body

    if (!eventId || !name || !Array.isArray(registrationIds) || registrationIds.length === 0) {
      return errorResponse(res, 'eventId, name, and registrationIds[] are required', 400)
    }

    const assignments = await prisma.bibAssignment.findMany({
      where: { registrationId: { in: registrationIds.map(Number) } }
    })

    if (assignments.length === 0) {
      return errorResponse(res, 'No BIB assignments found for the provided registrationIds', 404)
    }

    const result = await prisma.$transaction(async (tx) => {
      const job = await tx.printJob.create({
        data: {
          eventId: parseInt(eventId),
          name,
          status: 'PENDING',
          totalBibs: assignments.length
        }
      })

      await tx.printJobItem.createMany({
        data: assignments.map((a) => ({
          printJobId: job.id,
          bibAssignmentId: a.id,
          status: 'PENDING'
        }))
      })

      // Update assignments to PRINTING
      await tx.bibAssignment.updateMany({
        where: { id: { in: assignments.map((a) => a.id) } },
        data: { printStatus: 'PRINTING' }
      })

      return job
    })

    const job = await prisma.printJob.findUnique({
      where: { id: result.id },
      include: { items: true }
    })

    return successResponse(res, { job }, 'Print job created', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to create print job', 500)
  }
}

// PUT /api/bib/jobs/:id/complete
export const completePrintJob = async (req, res) => {
  try {
    const id = parseInt(req.params.id)
    if (isNaN(id)) return errorResponse(res, 'Invalid print job id', 400)

    const job = await prisma.printJob.findUnique({
      where: { id },
      include: { items: { include: { bibAssignment: true } } }
    })

    if (!job) return errorResponse(res, 'Print job not found', 404)

    await prisma.$transaction(async (tx) => {
      await tx.printJob.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          printedCount: job.totalBibs
        }
      })

      await tx.printJobItem.updateMany({
        where: { printJobId: id },
        data: { status: 'PRINTED', printedAt: new Date() }
      })

      const assignmentIds = job.items.map((it) => it.bibAssignmentId)
      await tx.bibAssignment.updateMany({
        where: { id: { in: assignmentIds } },
        data: { printStatus: 'PRINTED', printedAt: new Date() }
      })

      const bibNumberIds = job.items.map((it) => it.bibAssignment.bibNumberId)
      await tx.bibNumber.updateMany({
        where: { id: { in: bibNumberIds } },
        data: { status: 'PRINTED' }
      })
    })

    return successResponse(res, { jobId: id }, 'Print job marked as completed')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to complete print job', 500)
  }
}

// GET /api/bib/templates
export const getTemplates = async (req, res) => {
  try {
    const templates = await prisma.bibTemplate.findMany({
      orderBy: { createdAt: 'desc' }
    })

    return successResponse(res, { templates }, 'Templates fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch templates', 500)
  }
}
