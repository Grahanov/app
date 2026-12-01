import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

export const createRoute = async (req, res) => {
  try {
    const { name, description, distance, difficulty, startPoint, endPoint, mapUrl } = req.body
    const route = await prisma.route.create({
      data: { name, description, distance, difficulty, startPoint, endPoint, mapUrl }
    })
    return successResponse(res, route, 'Route created successfully', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to create route', 500)
  }
}

export const getRoutes = async (req, res) => {
  try {
    const { status, difficulty, page = 1, limit = 10 } = req.query
    const where = {}
    if (status) where.status = status
    if (difficulty) where.difficulty = difficulty

    const skip = (Number(page) - 1) * Number(limit)
    const [routes, total] = await Promise.all([
      prisma.route.findMany({
        where,
        skip,
        take: Number(limit),
        include: { checkpoints: true, photos: true, categories: true },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.route.count({ where })
    ])

    return successResponse(res, { routes, total, page: Number(page), limit: Number(limit) })
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch routes', 500)
  }
}

export const getRouteById = async (req, res) => {
  try {
    const { id } = req.params
    const route = await prisma.route.findUnique({
      where: { id: Number(id) },
      include: { checkpoints: { orderBy: { orderIndex: 'asc' } }, photos: true, categories: true }
    })
    if (!route) return errorResponse(res, 'Route not found', 404)
    return successResponse(res, route)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch route', 500)
  }
}

export const updateRoute = async (req, res) => {
  try {
    const { id } = req.params
    const { name, description, distance, difficulty, status, startPoint, endPoint, mapUrl } = req.body
    const existing = await prisma.route.findUnique({ where: { id: Number(id) } })
    if (!existing) return errorResponse(res, 'Route not found', 404)

    const route = await prisma.route.update({
      where: { id: Number(id) },
      data: { name, description, distance, difficulty, status, startPoint, endPoint, mapUrl }
    })
    return successResponse(res, route, 'Route updated successfully')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to update route', 500)
  }
}

export const deleteRoute = async (req, res) => {
  try {
    const { id } = req.params
    const existing = await prisma.route.findUnique({ where: { id: Number(id) } })
    if (!existing) return errorResponse(res, 'Route not found', 404)

    await prisma.route.delete({ where: { id: Number(id) } })
    return successResponse(res, null, 'Route deleted successfully')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to delete route', 500)
  }
}

export const addCheckpoint = async (req, res) => {
  try {
    const { id } = req.params
    const { name, description, latitude, longitude, orderIndex, type } = req.body
    const route = await prisma.route.findUnique({ where: { id: Number(id) } })
    if (!route) return errorResponse(res, 'Route not found', 404)

    const checkpoint = await prisma.checkpoint.create({
      data: { routeId: Number(id), name, description, latitude, longitude, orderIndex, type }
    })
    return successResponse(res, checkpoint, 'Checkpoint added successfully', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to add checkpoint', 500)
  }
}

export const uploadPhoto = async (req, res) => {
  try {
    const { id } = req.params
    const { url, caption } = req.body
    const route = await prisma.route.findUnique({ where: { id: Number(id) } })
    if (!route) return errorResponse(res, 'Route not found', 404)

    const photo = await prisma.routePhoto.create({
      data: { routeId: Number(id), url, caption }
    })
    return successResponse(res, photo, 'Photo uploaded successfully', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to upload photo', 500)
  }
}
