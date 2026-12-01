import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

// POST /api/bib/generate/:eventId
// Body: { startNumber, count }
export const generateBIBs = async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId)
    if (isNaN(eventId)) return errorResponse(res, 'Invalid eventId', 400)

    const { startNumber, count } = req.body
    if (!startNumber || !count || count < 1) {
      return errorResponse(res, 'startNumber and count (>= 1) are required', 400)
    }

    const start = parseInt(startNumber)
    const total = parseInt(count)

    const data = Array.from({ length: total }, (_, i) => ({
      eventId,
      bibNo: String(start + i).padStart(4, '0'),
      status: 'AVAILABLE'
    }))

    const result = await prisma.bibNumber.createMany({ data, skipDuplicates: true })

    return successResponse(res, { created: result.count }, `Generated ${result.count} BIB numbers`, 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to generate BIB numbers', 500)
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

    // If delivered, also mark the BibNumber as PRINTED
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
      include: { items: true }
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

    // Fetch BIB assignments for the given registrations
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
