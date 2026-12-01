import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

// POST /api/auth/register
export const register = async (req, res) => {
  try {
    const { email, password, fullName, phone } = req.body

    if (!email || !password || !fullName) {
      return errorResponse(res, 'email, password and fullName are required', 400)
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return errorResponse(res, 'Email already registered', 409)
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: { email, password: hashedPassword, fullName, phone: phone || null },
      select: { id: true, email: true, fullName: true, phone: true, role: true, isActive: true, createdAt: true }
    })

    return successResponse(res, { user }, 'Registration successful', 201)
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Registration failed', 500)
  }
}

// POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return errorResponse(res, 'email and password are required', 400)
    }

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      return errorResponse(res, 'Invalid credentials', 401)
    }

    if (!user.isActive) {
      return errorResponse(res, 'Account is deactivated', 403)
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      return errorResponse(res, 'Invalid credentials', 401)
    }

    const payload = { id: user.id, email: user.email, role: user.role }

    const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '15m'
    })

    const refreshTokenValue = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
    })

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7)

    await prisma.refreshToken.create({
      data: { token: refreshTokenValue, userId: user.id, expiresAt }
    })

    const { password: _pw, ...safeUser } = user

    return successResponse(res, { accessToken, refreshToken: refreshTokenValue, user: safeUser }, 'Login successful')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Login failed', 500)
  }
}

// POST /api/auth/refresh
export const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.body

    if (!token) {
      return errorResponse(res, 'Refresh token is required', 400)
    }

    const stored = await prisma.refreshToken.findUnique({ where: { token } })
    if (!stored) {
      return errorResponse(res, 'Invalid refresh token', 401)
    }

    if (stored.expiresAt < new Date()) {
      await prisma.refreshToken.delete({ where: { id: stored.id } })
      return errorResponse(res, 'Refresh token expired', 401)
    }

    let decoded
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
      return errorResponse(res, 'Invalid refresh token', 401)
    }

    const accessToken = jwt.sign(
      { id: decoded.id, email: decoded.email, role: decoded.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
    )

    return successResponse(res, { accessToken }, 'Token refreshed')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Token refresh failed', 500)
  }
}

// POST /api/auth/logout  (requires authenticate middleware)
export const logout = async (req, res) => {
  try {
    const { refreshToken: token } = req.body

    if (token) {
      await prisma.refreshToken.deleteMany({ where: { token } })
    } else {
      // Delete all refresh tokens for this user
      await prisma.refreshToken.deleteMany({ where: { userId: req.user.id } })
    }

    return successResponse(res, null, 'Logged out successfully')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Logout failed', 500)
  }
}

// GET /api/auth/me  (requires authenticate middleware)
export const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, email: true, fullName: true, phone: true, role: true, isActive: true, createdAt: true, updatedAt: true }
    })

    if (!user) {
      return errorResponse(res, 'User not found', 404)
    }

    return successResponse(res, { user }, 'User fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch user', 500)
  }
}
