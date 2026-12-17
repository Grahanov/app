import { check, validationResult } from 'express-validator'
import { errorResponse } from '../utils/response.js'

const SHIRT_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']
const PROMO_TYPES = ['PERCENTAGE', 'FIXED_AMOUNT']

export const registerValidation = [
  check('fullName')
    .trim()
    .isLength({ min: 3 })
    .withMessage('Full name must be at least 3 characters'),

  check('email')
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail(),

  check('phone')
    .trim()
    .isLength({ min: 8, max: 20 })
    .withMessage('Must be a valid phone number'),

  check('gender')
    .isIn(['MALE', 'FEMALE'])
    .withMessage('Gender must be MALE or FEMALE'),

  check('dateOfBirth')
    .custom((value, { req }) => {
      const val = value || req.body.birthDate
      if (!val) {
        throw new Error('Date of birth is required')
      }
      const d = new Date(val)
      if (isNaN(d.getTime())) {
        throw new Error('Date of birth must be a valid ISO 8601 date')
      }
      return true
    }),

  check('nationality')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Nationality cannot be blank'),

  check('idNumber')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('ID number cannot be blank'),

  check('shirtSize')
    .optional()
    .isIn(SHIRT_SIZES)
    .withMessage(`Shirt size must be one of: ${SHIRT_SIZES.join(', ')}`),

  check('emergencyName')
    .optional()
    .trim()
    .isLength({ min: 2 })
    .withMessage('Emergency contact name must be at least 2 characters'),

  check('emergencyPhone')
    .optional()
    .isMobilePhone()
    .withMessage('Emergency contact phone must be a valid phone number'),

  check('emergencyRelation')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Emergency contact relation cannot be blank'),

  check('agreeTerms')
    .custom((value) => {
      if (value !== true && value !== 'true') {
        throw new Error('You must agree to the terms and conditions')
      }
      return true
    }),

  check('agreeHealthDecl')
    .custom((value) => {
      if (value !== true && value !== 'true') {
        throw new Error('You must agree to the health declaration')
      }
      return true
    }),
]

export const eventValidation = [
  check('name')
    .trim()
    .notEmpty()
    .withMessage('Event name is required'),

  check('slug')
    .trim()
    .notEmpty()
    .withMessage('Slug is required')
    .matches(/^[a-z0-9-]+$/)
    .withMessage('Slug must contain only lowercase letters, numbers, and hyphens'),

  check('eventDate')
    .optional()
    .isISO8601()
    .withMessage('eventDate must be a valid ISO 8601 date'),

  check('registrationOpenDate')
    .optional()
    .isISO8601()
    .withMessage('registrationOpenDate must be a valid ISO 8601 date'),

  check('registrationCloseDate')
    .optional()
    .isISO8601()
    .withMessage('registrationCloseDate must be a valid ISO 8601 date'),

  check('location')
    .trim()
    .notEmpty()
    .withMessage('Location is required'),
]

export const promoCodeValidation = [
  check('code')
    .trim()
    .notEmpty()
    .withMessage('Promo code is required')
    .toUpperCase(),

  check('type')
    .isIn(PROMO_TYPES)
    .withMessage(`Type must be one of: ${PROMO_TYPES.join(', ')}`),

  check('value')
    .isInt({ min: 1 })
    .withMessage('Value must be a positive integer'),

  check('validFrom')
    .isISO8601()
    .withMessage('validFrom must be a valid ISO 8601 date'),

  check('validUntil')
    .isISO8601()
    .withMessage('validUntil must be a valid ISO 8601 date'),
]

export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return errorResponse(res, 'Validation failed', 422, errors.array())
  }
  next()
}
