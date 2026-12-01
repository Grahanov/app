import { validationResult } from 'express-validator'
import prisma from '../config/database.js'
import { sendMail } from '../config/mailer.js'
import { successResponse, errorResponse } from '../utils/response.js'

// Render a template body by replacing {{variable}} placeholders
const renderTemplate = (body, variables = {}) => {
  return body.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] ?? `{{${key}}}`)
}

export const sendEmail = async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 422, errors.array())
    }

    const { to, subject, html, templateId } = req.body

    const log = await prisma.notificationLog.create({
      data: {
        templateId: templateId ? Number(templateId) : null,
        recipient: to,
        subject,
        body: html,
        type: 'EMAIL',
        status: 'PENDING'
      }
    })

    try {
      await sendMail(to, subject, html)

      await prisma.notificationLog.update({
        where: { id: log.id },
        data: { status: 'SENT', sentAt: new Date() }
      })

      return successResponse(res, { logId: log.id }, 'Email sent successfully')
    } catch (mailErr) {
      await prisma.notificationLog.update({
        where: { id: log.id },
        data: { status: 'FAILED', error: mailErr.message }
      })
      return errorResponse(res, 'Failed to send email', 500)
    }
  } catch (err) {
    next(err)
  }
}

export const sendBulkEmail = async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 422, errors.array())
    }

    const { recipients, templateId } = req.body

    const template = await prisma.notificationTemplate.findUnique({
      where: { id: Number(templateId) }
    })

    if (!template) {
      return errorResponse(res, 'Template not found', 404)
    }

    const tasks = recipients.map(async ({ to, variables }) => {
      const renderedBody = renderTemplate(template.body, variables)
      const renderedSubject = renderTemplate(template.subject, variables)

      const log = await prisma.notificationLog.create({
        data: {
          templateId: template.id,
          recipient: to,
          subject: renderedSubject,
          body: renderedBody,
          type: 'EMAIL',
          status: 'PENDING'
        }
      })

      try {
        await sendMail(to, renderedSubject, renderedBody)
        await prisma.notificationLog.update({
          where: { id: log.id },
          data: { status: 'SENT', sentAt: new Date() }
        })
        return { to, status: 'fulfilled' }
      } catch (mailErr) {
        await prisma.notificationLog.update({
          where: { id: log.id },
          data: { status: 'FAILED', error: mailErr.message }
        })
        return { to, status: 'rejected', reason: mailErr.message }
      }
    })

    const results = await Promise.allSettled(tasks)

    const summary = results.map(r => (r.status === 'fulfilled' ? r.value : { status: 'rejected', reason: r.reason?.message }))
    const sent = summary.filter(s => s.status === 'fulfilled').length
    const failed = summary.length - sent

    return successResponse(res, { total: summary.length, sent, failed, details: summary }, 'Bulk email processed')
  } catch (err) {
    next(err)
  }
}

export const getTemplates = async (req, res, next) => {
  try {
    const templates = await prisma.notificationTemplate.findMany({
      orderBy: { createdAt: 'desc' }
    })
    return successResponse(res, templates)
  } catch (err) {
    next(err)
  }
}

export const createTemplate = async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 422, errors.array())
    }

    const { name, subject, body, type, variables } = req.body

    const template = await prisma.notificationTemplate.create({
      data: {
        name,
        subject,
        body,
        type: type || 'EMAIL',
        variables: variables || null
      }
    })

    return successResponse(res, template, 'Template created', 201)
  } catch (err) {
    if (err.code === 'P2002') {
      return errorResponse(res, 'Template name already exists', 409)
    }
    next(err)
  }
}

export const updateTemplate = async (req, res, next) => {
  try {
    const { id } = req.params
    const { name, subject, body, type, variables, isActive } = req.body

    const existing = await prisma.notificationTemplate.findUnique({ where: { id: Number(id) } })
    if (!existing) {
      return errorResponse(res, 'Template not found', 404)
    }

    const template = await prisma.notificationTemplate.update({
      where: { id: Number(id) },
      data: {
        ...(name !== undefined && { name }),
        ...(subject !== undefined && { subject }),
        ...(body !== undefined && { body }),
        ...(type !== undefined && { type }),
        ...(variables !== undefined && { variables }),
        ...(isActive !== undefined && { isActive })
      }
    })

    return successResponse(res, template, 'Template updated')
  } catch (err) {
    if (err.code === 'P2002') {
      return errorResponse(res, 'Template name already exists', 409)
    }
    next(err)
  }
}

export const getLogs = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))
    const skip = (page - 1) * limit

    const [logs, total] = await Promise.all([
      prisma.notificationLog.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.notificationLog.count()
    ])

    return successResponse(res, {
      logs,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    })
  } catch (err) {
    next(err)
  }
}
