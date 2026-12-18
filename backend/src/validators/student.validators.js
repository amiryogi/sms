const { body, query } = require('express-validator');
const { isDateOnly } = require('../utils/calendar/dateValidation');
const { middleNameRule, optionalEmailRule, usernameRule, optionalPasswordRule } = require('./common.validators');

const studentRules = [
  // User info
  optionalEmailRule,
  usernameRule,
  optionalPasswordRule(),
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  middleNameRule,
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('phone').optional().trim(),
  body('avatarUrl').optional({ values: 'falsy' }).isString().isLength({ max: 500 }).withMessage('Photo address is too long'),
  
  // Student info
  // Empty: the server generates one (school initials and a running number).
  body('admissionNumber').optional({ values: 'falsy' }).isString().trim().isLength({ max: 50 }).withMessage('Admission number must be at most 50 characters'),
  body('dateOfBirth').custom(isDateOnly).withMessage('Valid date of birth is required'),
  body('gender').isIn(['male', 'female', 'other']).withMessage('Valid gender is required'),
  body('bloodGroup').optional().trim(),
  body('address').optional().trim(),
  body('emergencyContact').optional().trim(),
  body('admissionDate').custom(isDateOnly).withMessage('Valid admission date is required'),
  
  // Enrollment info
  body('classId').isInt().withMessage('Valid Class ID is required'),
  body('sectionId').isInt().withMessage('Valid Section ID is required'),
  body('academicYearId').isInt().withMessage('Valid Academic Year ID is required'),
  body('rollNumber').optional().isInt({ min: 1 }).withMessage('Roll number must be a positive integer'),
];

const updateStudentRules = [
  optionalEmailRule,
  usernameRule,
  body('firstName').optional().trim().notEmpty().withMessage('First name cannot be empty'),
  middleNameRule,
  body('lastName').optional().trim().notEmpty().withMessage('Last name cannot be empty'),
  body('phone').optional().trim(),
  body('dateOfBirth').optional().custom(isDateOnly).withMessage('Valid date of birth is required'),
  body('gender').optional().isIn(['male', 'female', 'other']).withMessage('Valid gender is required'),
  body('bloodGroup').optional().trim(),
  body('address').optional().trim(),
  body('emergencyContact').optional().trim(),
  body('status').optional().isIn(['active', 'inactive', 'suspended']).withMessage('Valid status is required'),
];

const enrollmentRules = [
  body('classId').isInt().withMessage('Valid Class ID is required'),
  body('sectionId').isInt().withMessage('Valid Section ID is required'),
  body('academicYearId').isInt().withMessage('Valid Academic Year ID is required'),
  body('rollNumber').optional().isInt({ min: 1 }).withMessage('Roll number must be a positive integer'),
];

module.exports = {
  studentRules,
  updateStudentRules,
  enrollmentRules,
};

// Class logins (temporary passwords for a class, for printed login slips)
const bulkCredentialsRules = [
  body('classId').isInt({ min: 1 }).withMessage('Choose a class').toInt(),
  body('sectionId').optional({ values: 'falsy' }).isInt({ min: 1 }).toInt(),
  body('academicYearId').optional({ values: 'falsy' }).isInt({ min: 1 }).toInt(),
  body('includeParents').optional().isBoolean().toBoolean(),
  body('onlyNeverSignedIn').optional().isBoolean().toBoolean(),
  body('dryRun').optional().isBoolean().toBoolean(),
];

module.exports.bulkCredentialsRules = bulkCredentialsRules;

// Student ID cards: a class of the current year, optionally one section
const idCardQueryRules = [
  query('classId').isInt({ min: 1 }).withMessage('Choose a class'),
  query('sectionId').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('Invalid section'),
];

module.exports.idCardQueryRules = idCardQueryRules;
