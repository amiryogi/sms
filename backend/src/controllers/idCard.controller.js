/**
 * Student ID cards: the data for one class (optionally one section) of the
 * current academic year. The card is valid until the year's end date.
 */
const prisma = require("../config/database");
const { ApiError, ApiResponse, asyncHandler } = require("../utils");
const { fullName } = require("../utils/names");
const { toIsoDate } = require("../utils/calendar/dateValidation");

const toId = (v) => {
  const n = Number.parseInt(v, 10);
  return Number.isInteger(n) && n > 0 ? n : null;
};

/**
 * @desc    ID-card data for a class's active students this year
 * @route   GET /api/v1/students/id-cards?classId=&sectionId=
 * @access  Private/Admin
 */
const getIdCards = asyncHandler(async (req, res) => {
  const { schoolId } = req.user;
  const classId = toId(req.query.classId);
  const sectionId = req.query.sectionId ? toId(req.query.sectionId) : null;
  if (!schoolId) throw ApiError.forbidden("No school");
  if (!classId) throw ApiError.badRequest("Choose a class");

  const year = await prisma.academicYear.findFirst({
    where: { schoolId, isCurrent: true },
    select: { id: true, name: true, endDate: true },
    orderBy: { id: "desc" },
  });
  if (!year) throw ApiError.notFound("No current academic year is set. Set one in Academic Years first.");

  const [cls, section] = await Promise.all([
    prisma.class.findFirst({ where: { id: classId, schoolId }, select: { id: true, name: true } }),
    sectionId
      ? prisma.section.findFirst({ where: { id: sectionId, schoolId }, select: { id: true, name: true } })
      : Promise.resolve(null),
  ]);
  if (!cls) throw ApiError.notFound("Class not found");
  if (sectionId && !section) throw ApiError.notFound("Section not found");

  const enrolments = await prisma.studentClass.findMany({
    where: {
      schoolId,
      classId: cls.id,
      academicYearId: year.id,
      status: "active",
      ...(section ? { sectionId: section.id } : {}),
      student: { schoolId },
    },
    select: {
      rollNumber: true,
      section: { select: { name: true } },
      student: {
        select: {
          id: true,
          admissionNumber: true,
          dateOfBirth: true,
          bloodGroup: true,
          emergencyContact: true,
          user: { select: { firstName: true, middleName: true, lastName: true, avatarUrl: true } },
        },
      },
    },
    orderBy: [{ rollNumber: { sort: "asc", nulls: "first" } }, { id: "asc" }],
  });

  ApiResponse.success(res, {
    academicYear: { id: year.id, name: year.name, endDate: toIsoDate(year.endDate) },
    class: cls,
    section,
    students: enrolments.map((e) => ({
      studentId: e.student.id,
      name: fullName(e.student.user),
      admissionNumber: e.student.admissionNumber,
      rollNumber: e.rollNumber,
      className: cls.name,
      sectionName: e.section.name,
      dateOfBirth: toIsoDate(e.student.dateOfBirth),
      bloodGroup: e.student.bloodGroup || null,
      emergencyContact: e.student.emergencyContact || null,
      avatarUrl: e.student.user.avatarUrl || null,
    })),
  });
});

module.exports = { getIdCards };
