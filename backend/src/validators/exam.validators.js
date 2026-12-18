const { body, query } = require('express-validator');
const { isDateOnly, isTimeOfDay, toTimeOfDay } = require('../utils/calendar/dateValidation');
const { isValidWorkingDays, MAX_WORKING_DAYS } = require('../utils/reportCardAttendance');

const examRules = [
  body('name').trim().notEmpty().withMessage('Exam name is required'),
  body('examType').isIn(['unit_test', 'midterm', 'final', 'board']).withMessage('Invalid exam type'),
  body('academicYearId').isInt().withMessage('Valid Academic Year ID is required'),
  body('startDate').optional().custom(isDateOnly).withMessage('Valid start date required'),
  body('endDate').optional().custom(isDateOnly).withMessage('Valid end date required'),
  body('classIds').optional().isArray().withMessage('Class IDs must be an array'),
];

// Working days for report-card attendance; null clears it.
const workingDaysRules = [
  body('workingDays')
    .custom((v) => v !== undefined && isValidWorkingDays(v))
    .withMessage(`Working days must be a whole number from 1 to ${MAX_WORKING_DAYS}, or empty`),
];

const examSubjectUpdateRules = [
  body('subjects').isArray({ min: 1 }).withMessage('Subjects array is required'),
  body('subjects.*.classSubjectId').isInt().withMessage('Valid class subject ID required'),
  body('subjects.*.fullMarks').optional().isInt({ min: 1 }),
  body('subjects.*.passMarks').optional().isInt({ min: 1 }),
  body('subjects.*.examDate').optional().custom(isDateOnly),
  body('subjects.*.startTime').optional({ values: 'falsy' }).custom(isTimeOfDay).withMessage('Start time must be HH:mm'),
  body('subjects.*.endTime').optional({ values: 'falsy' }).custom(isTimeOfDay).withMessage('End time must be HH:mm'),
];

// PUT /exams/:id/schedule: dates and times only; null clears a value.
const examScheduleRules = [
  body('subjects').isArray({ min: 1 }).withMessage('Subjects array is required'),
  body('subjects.*.examSubjectId').isInt({ min: 1 }).withMessage('Valid exam subject ID required').toInt(),
  body('subjects.*.examDate')
    .optional({ values: 'falsy' })
    .custom(isDateOnly)
    .withMessage('Exam date must be a real date written YYYY-MM-DD, or empty'),
  body('subjects.*.startTime')
    .optional({ values: 'falsy' })
    .custom(isTimeOfDay)
    .withMessage('Start time must be HH:mm (24 hour), or empty'),
  body('subjects.*.endTime')
    .optional({ values: 'falsy' })
    .custom(isTimeOfDay)
    .withMessage('End time must be HH:mm (24 hour), or empty')
    .custom((end, { req, path }) => {
      const index = Number(/\[(\d+)\]/.exec(path)?.[1]);
      const start = toTimeOfDay(req.body.subjects?.[index]?.startTime);
      const finish = toTimeOfDay(end);
      if (start && finish && finish <= start) throw new Error('End time must be after the start time');
      return true;
    }),
];

// GET /exams/:id/ledger: one class section.
const ledgerQueryRules = [
  query('classId').isInt({ min: 1 }).withMessage('Choose a class'),
  query('sectionId').isInt({ min: 1 }).withMessage('Choose a section'),
  query('format').optional().isIn(['json', 'csv']).withMessage('Format must be json or csv'),
];

// GET /exams/:id/admit-cards: a class, optionally one section.
const admitCardQueryRules = [
  query('classId').isInt({ min: 1 }).withMessage('Choose a class'),
  query('sectionId').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('Invalid section'),
];

const resultSaveRules = [
  body('examSubjectId').isInt().withMessage('Valid exam subject ID is required'),
  body('sectionId').isInt().withMessage('Valid section ID is required'),
  body('results').isArray({ min: 1 }).withMessage('Results array is required'),
  body('results.*.studentId').isInt().withMessage('Valid student ID required'),
  body('results.*.marksObtained').optional().isFloat({ min: 0 }).withMessage('Marks obtained must be a non-negative number'),
  body('results.*.practicalMarks').optional().isFloat({ min: 0 }),
  body('results.*.isAbsent').optional().isBoolean().withMessage('isAbsent must be a boolean'),
  body('results.*.remarks').optional().isString(),
];

module.exports = {
  examRules,
  examSubjectUpdateRules,
  examScheduleRules,
  ledgerQueryRules,
  admitCardQueryRules,
  resultSaveRules,
  workingDaysRules,
};
