import crypto from 'crypto'
import midtransClient from 'midtrans-client'
import prisma from '../config/database.js'
import { successResponse, errorResponse } from '../utils/response.js'

function getMidtransSnap() {
  return new midtransClient.Snap({
    isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
    serverKey: process.env.MIDTRANS_SERVER_KEY,
    clientKey: process.env.MIDTRANS_CLIENT_KEY,
  })
}

// POST /api/payment/initiate/:registrationId
export const initiatePayment = async (req, res) => {
  try {
    const registrationId = parseInt(req.params.registrationId)
    if (isNaN(registrationId)) return errorResponse(res, 'Invalid registration id', 400)

    const registration = await prisma.registration.findUnique({
      where: { id: registrationId },
      include: { payment: true, event: true, category: true }
    })

    if (!registration) return errorResponse(res, 'Registration not found', 404)

    if (registration.userId !== req.user.id) {
      return errorResponse(res, 'Forbidden', 403)
    }

    const { payment } = registration
    if (!payment) return errorResponse(res, 'Payment record not found', 404)

    if (!['PENDING', 'WAITING'].includes(payment.status)) {
      return errorResponse(res, `Payment cannot be initiated — current status: ${payment.status}`, 400)
    }

    const orderId = `REG-${registration.registrationCode}-${Date.now()}`
    const snap = getMidtransSnap()

    const transactionParams = {
      transaction_details: {
        order_id: orderId,
        gross_amount: payment.amount,
      },
      customer_details: {
        first_name: registration.fullName,
        email: registration.email,
        phone: registration.phone,
      },
      item_details: [
        {
          id: `CAT-${registration.categoryId}`,
          price: payment.amount,
          quantity: 1,
          name: `${registration.event.name} - ${registration.category.name}`,
        }
      ],
    }

    const midtransResponse = await snap.createTransaction(transactionParams)

    // Update payment record with Midtrans details
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        midtransOrderId: orderId,
        midtransToken: midtransResponse.token,
        midtransRedirectUrl: midtransResponse.redirect_url,
        status: 'WAITING',
      }
    })

    // Update registration status
    await prisma.registration.update({
      where: { id: registrationId },
      data: { status: 'WAITING_PAYMENT' }
    })

    return successResponse(res, {
      token: midtransResponse.token,
      redirect_url: midtransResponse.redirect_url,
    }, 'Payment initiated')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to initiate payment', 500)
  }
}

// POST /api/payment/callback
export const paymentCallback = async (req, res) => {
  try {
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
    } = req.body

    // Verify signature: SHA512(orderId + statusCode + grossAmount + serverKey)
    const serverKey = process.env.MIDTRANS_SERVER_KEY
    const expectedSignature = crypto
      .createHash('sha512')
      .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
      .digest('hex')

    if (signature_key !== expectedSignature) {
      console.warn('Invalid Midtrans signature for order:', order_id)
      return res.status(200).json({ message: 'Invalid signature' })
    }

    const payment = await prisma.payment.findFirst({
      where: { midtransOrderId: order_id },
      include: { registration: true }
    })

    if (!payment) {
      return res.status(200).json({ message: 'Payment not found' })
    }

    let newPaymentStatus = payment.status
    let newRegistrationStatus = payment.registration.status
    let paidAt = null

    if (
      transaction_status === 'settlement' ||
      (transaction_status === 'capture' && fraud_status === 'accept')
    ) {
      newPaymentStatus = 'PAID'
      newRegistrationStatus = 'CONFIRMED'
      paidAt = new Date()
    } else if (transaction_status === 'pending') {
      newPaymentStatus = 'WAITING'
      newRegistrationStatus = 'WAITING_PAYMENT'
    } else if (transaction_status === 'deny') {
      newPaymentStatus = 'FAILED'
      newRegistrationStatus = 'PENDING'
    } else if (transaction_status === 'cancel') {
      newPaymentStatus = 'FAILED'
      newRegistrationStatus = 'PENDING'
    } else if (transaction_status === 'expire') {
      newPaymentStatus = 'EXPIRED'
      newRegistrationStatus = 'PENDING'
    }

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: newPaymentStatus,
          paidAt: paidAt,
        }
      }),
      prisma.registration.update({
        where: { id: payment.registrationId },
        data: { status: newRegistrationStatus }
      })
    ])

    return res.status(200).json({ message: 'OK' })
  } catch (err) {
    console.error(err)
    return res.status(200).json({ message: 'Error processing callback' })
  }
}

// GET /api/payment/status/:registrationId
export const getPaymentStatus = async (req, res) => {
  try {
    const registrationId = parseInt(req.params.registrationId)
    if (isNaN(registrationId)) return errorResponse(res, 'Invalid registration id', 400)

    const payment = await prisma.payment.findUnique({
      where: { registrationId },
      include: {
        registration: {
          select: {
            id: true,
            registrationCode: true,
            status: true,
            userId: true,
          }
        }
      }
    })

    if (!payment) return errorResponse(res, 'Payment not found', 404)

    if (
      payment.registration.userId !== req.user.id &&
      !['SUPER_ADMIN', 'EVENT_ORGANIZER'].includes(req.user.role)
    ) {
      return errorResponse(res, 'Forbidden', 403)
    }

    return successResponse(res, { payment }, 'Payment status fetched')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to fetch payment status', 500)
  }
}

// POST /api/verify-promo
export const verifyPromoCode = async (req, res) => {
  try {
    const { code, categoryId } = req.body

    if (!code || !categoryId) {
      return errorResponse(res, 'code and categoryId are required', 400)
    }

    const category = await prisma.eventCategory.findUnique({
      where: { id: parseInt(categoryId) }
    })
    if (!category) return errorResponse(res, 'Category not found', 404)

    const promo = await prisma.promoCode.findFirst({
      where: {
        code,
        isActive: true,
        eventId: category.eventId,
      }
    })

    if (!promo) {
      return successResponse(res, { valid: false, reason: 'Promo code not found or inactive' }, 'Promo code invalid')
    }

    const now = new Date()
    if (now < promo.validFrom || now > promo.validUntil) {
      return successResponse(res, { valid: false, reason: 'Promo code has expired or is not yet valid' }, 'Promo code invalid')
    }

    if (promo.usedCount >= promo.maxUses) {
      return successResponse(res, { valid: false, reason: 'Promo code has reached maximum usage' }, 'Promo code invalid')
    }

    // Calculate discount and final price
    const now2 = Date.now()
    let currentPrice = category.regularPrice
    if (category.earlyBirdUntil && now2 < new Date(category.earlyBirdUntil).getTime()) {
      currentPrice = category.earlyBirdPrice ?? category.regularPrice
    } else if (category.lateFrom && now2 >= new Date(category.lateFrom).getTime()) {
      currentPrice = category.latePrice ?? category.regularPrice
    }

    let discount = 0
    if (promo.type === 'PERCENTAGE') {
      discount = Math.round(currentPrice * promo.value / 100)
    } else {
      discount = promo.value
    }

    const finalPrice = Math.max(0, currentPrice - discount)

    return successResponse(res, {
      valid: true,
      promoCode: promo.code,
      type: promo.type,
      value: promo.value,
      discount,
      currentPrice,
      finalPrice,
    }, 'Promo code valid')
  } catch (err) {
    console.error(err)
    return errorResponse(res, 'Failed to verify promo code', 500)
  }
}
