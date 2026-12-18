import fs from 'fs/promises'
import path from 'path'
import crypto from 'crypto'
import { successResponse, errorResponse } from '../utils/response.js'

export const uploadImage = async (req, res) => {
  try {
    const { image, folder = 'events' } = req.body

    if (!image || typeof image !== 'string') {
      return errorResponse(res, 'File gambar tidak ditemukan atau format salah', 400)
    }

    // Match base64 data URI: data:image/(jpeg|png|webp|gif);base64,...
    const matches = image.match(/^data:image\/([a-zA-Z0-9.+-]+)(?:;[a-zA-Z0-9=.-]+)*;base64,(.+)$/s)
    if (!matches || matches.length < 3) {
      return errorResponse(
        res,
        'Format gambar harus berupa data URL yang valid (data:image/...)',
        400
      )
    }

    let ext = matches[1].toLowerCase().replace('jpeg', 'jpg')
    const allowedExtensions = ['jpg', 'png', 'webp', 'gif']
    if (!allowedExtensions.includes(ext)) {
      return errorResponse(res, 'Hanya tipe file JPG, PNG, dan WebP yang diizinkan', 400)
    }

    const buffer = Buffer.from(matches[2].trim(), 'base64')

    // Max size check: 10MB
    const MAX_SIZE = 10 * 1024 * 1024
    if (buffer.length > MAX_SIZE) {
      return errorResponse(res, 'Ukuran gambar melebihi batas maksimal 10MB', 400)
    }

    // Sanitize folder name
    const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '') || 'events'
    const targetDir = path.join(process.cwd(), 'uploads', safeFolder)
    await fs.mkdir(targetDir, { recursive: true })

    // Also sync to frontend/public/uploads if exists (for local monorepo access)
    const frontendPublicUploads = path.join(
      process.cwd(),
      '..',
      'frontend',
      'public',
      'uploads',
      safeFolder
    )
    try {
      await fs.mkdir(frontendPublicUploads, { recursive: true })
    } catch (_) {}

    const uniqueId = crypto.randomUUID().slice(0, 8)
    const filename = `${safeFolder}-${Date.now()}-${uniqueId}.${ext}`
    const filePath = path.join(targetDir, filename)

    await fs.writeFile(filePath, buffer)

    // Sync to frontend/public/uploads (dev) and /var/www/northbandungtrail.com/html/uploads (prod) if accessible
    const syncDirs = [
      frontendPublicUploads,
      path.join('/var/www/northbandungtrail.com/html/uploads', safeFolder)
    ]
    for (const dir of syncDirs) {
      try {
        await fs.mkdir(dir, { recursive: true })
        await fs.writeFile(path.join(dir, filename), buffer)
      } catch (_) {}
    }

    const publicUrl = `/uploads/${safeFolder}/${filename}`

    return successResponse(res, { url: publicUrl }, 'Gambar berhasil diunggah', 201)
  } catch (err) {
    console.error('Upload error:', err)
    return errorResponse(res, 'Gagal mengunggah gambar: ' + err.message, 500)
  }
}
