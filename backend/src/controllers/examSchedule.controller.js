/**
 * The exam routine (dates and times of each paper) and the admit cards that
 * print it.
 *
 * The routine may change in any exam status: a paper is often postponed after
 * the exam is published. It writes ONLY examDate / startTime / endTime. Full
 * and pass marks are a snapshot taken when the exam was created (CLAUDE.md
 * §4.5) and are never touched here.
 */
const prisma = require("../config/database");
const { ApiError, ApiResponse, asyncHandler } = require("../utils");
const { fullName } = require("../utils/names");
const {
  parseDateOnly,
  toIsoDate,
  parseTimeOfDay,
  formatTimeOfDay,
  toTimeOfDay,
} = require("../utils/calendar/dateValidation");

const toId = (v) => {
  const n = Number.parseInt(v, 10);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const scheduleRow = (es) => ({
  id: es.id,
  classSubjectId: es.classSubjectId,
  examDate: toIsoDate(es.examDate),
  startTime: formatTimeOfDay(es.startTime),
  endTime: formatTimeOfDay(es.endTime),
});

/**
 * A field the request leaves out keeps its value; null or "" clears it.
 * Returns { set: boolean, value }.
 */
const incoming = (sub, key, parse) => {
  if (!(key in sub)) return { set: false };
  const raw = sub[key];
  if (raw === null || raw === undefined || raw === "") return { set: true, value: null };
  return { set: true, value: parse(raw) };
};

/**
 * @desc    Set the dates and times of an exam's papers (any exam status)
 * @route   PUT /api/v1/exams/:id/schedule
 * @access  Private/Admin
 */
const updateSchedule = asyncHandler(async (req, res) => {
  const examId = toId(req.params.id);
  const exam = await prisma.exam.findFirst({
    where: { id: examId, schoolId: req.user.schoolId },
    select: { id: true, startDate: true, endDate: true },
  });
  if (!exam) throw ApiError.notFound("Exam not found");

  const subjects = req.body.subjects;
  const ids = subjects.map((s) => toId(s.examSubjectId));
  if (new Set(ids).size !== ids.length) {
    throw ApiError.badRequest("Each exam subject may appear only once");
  }

  const existing = await prisma.examSubject.findMany({
    where: { id: { in: ids }, examId: exam.id, exam: { schoolId: req.user.schoolId } },
    select: { id: true, classSubjectId: true, examDate: true, startTime: true, endTime: true },
    orderBy: { id: "asc" },
  });
  const byId = new Map(existing.map((es) => [es.id, es]));
  const foreign = ids.filter((id) => !byId.has(id));
  if (foreign.length) {
    throw ApiError.badRequest(`Exam subject ${foreign.join(", ")} does not belong to this exam`);
  }

  // Work out each row's new values and check end > start on the result, so
  // changing only the end time is checked against the start already saved.
  const updates = subjects.map((sub) => {
    const id = toId(sub.examSubjectId);
    const current = byId.get(id);
    const date = incoming(sub, "examDate", (v) => toIsoDate(v));
    const start = incoming(sub, "startTime", (v) => toTimeOfDay(v));
    const end = incoming(sub, "endTime", (v) => toTimeOfDay(v));

    const finalStart = start.set ? start.value : formatTimeOfDay(current.startTime);
    const finalEnd = end.set ? end.value : formatTimeOfDay(current.endTime);
    if (finalStart && finalEnd && finalEnd <= finalStart) {
      throw ApiError.badRequest("End time must be after the start time", [
        { field: `subjects[${subjects.indexOf(sub)}].endTime`, message: "End time must be after the start time" },
      ]);
    }

    const data = {};
    if (date.set) data.examDate = date.value ? parseDateOnly(date.value) : null;
    if (start.set) data.startTime = start.value ? parseTimeOfDay(start.value) : null;
    if (end.set) data.endTime = end.value ? parseTimeOfDay(end.value) : null;
    return { id, data };
  });

  const saved = await prisma.$transaction(
    updates.map(({ id, data }) =>
      prisma.examSubject.update({
        where: { id },
        data,
        select: { id: true, classSubjectId: true, examDate: true, startTime: true, endTime: true },
      }),
    ),
  );

  // A date outside the exam's own range is allowed (a postponed paper) but
  // worth a second look.
  const from = toIsoDate(exam.startDate);
  const to = toIsoDate(exam.endDate);
  const examSubjects = saved.map(scheduleRow).sort((a, b) => a.id - b.id);
  const warnings = [];
  for (const row of examSubjects) {
    if (!row.examDate) continue;
    if ((from && row.examDate < from) || (to && row.examDate > to)) {
      warnings.push({
        examSubjectId: row.id,
        message: `${row.examDate} is outside the exam's dates (${from || "…"} to ${to || "…"})`,
      });
    }
  }

  ApiResponse.success(
    res,
    { examSubjects, warnings },
    warnings.length ? "Routine saved, with warnings" : "Routine saved",
  );
});

/**
 * @desc    Data for printed admit cards: one class (optionally one section)
 * @route   GET /api/v1/exams/:id/admit-cards?classId=&sectionId=
 * @access  Private/Admin
 */
const getAdmitCards = asyncHandler(async (req, res) => {
  const { schoolId } = req.user;
  const examId = toId(req.params.id);
  const classId = toId(req.query.classId);
  const sectionId = req.query.sectionId ? toId(req.query.sectionId) : null;
  if (!classId) throw ApiError.badRequest("Choose a class");

  const exam = await prisma.exam.findFirst({
    where: { id: examId, schoolId },
    select: {
      id: true,
      name: true,
      examType: true,
      startDate: true,
      endDate: true,
      academicYearId: true,
      academicYear: { select: { id: true, name: true } },
    },
  });
  if (!exam) throw ApiError.notFound("Exam not found");

  const [cls, section] = await Promise.all([
    prisma.class.findFirst({ where: { id: classId, schoolId }, select: { id: true, name: true } }),
    sectionId
      ? prisma.section.findFirst({ where: { id: sectionId, schoolId }, select: { id: true, name: true } })
      : Promise.resolve(null),
  ]);
  if (!cls) throw ApiError.notFound("Class not found");
  if (sectionId && !section) throw ApiError.notFound("Section not found");

  const [examSubjects, enrolments] = await Promise.all([
    prisma.examSubject.findMany({
      where: { examId: exam.id, exam: { schoolId }, classSubject: { classId: cls.id } },
      select: {
        id: true,
        examDate: true,
        startTime: true,
        endTime: true,
        hasPractical: true,
        classSubject: { select: { subject: { select: { name: true, code: true } } } },
      },
      orderBy: [
        { examDate: { sort: "asc", nulls: "last" } },
        { startTime: { sort: "asc", nulls: "last" } },
        { id: "asc" },
      ],
    }),
    prisma.studentClass.findMany({
      where: {
        schoolId,
        classId: cls.id,
        academicYearId: exam.academicYearId,
        status: "active",
        ...(section ? { sectionId: section.id } : {}),
      },
      select: {
        rollNumber: true,
        section: { select: { name: true } },
        student: {
          select: {
            id: true,
            admissionNumber: true,
            user: { select: { firstName: true, middleName: true, lastName: true, avatarUrl: true } },
          },
        },
      },
      orderBy: [{ rollNumber: { sort: "asc", nulls: "first" } }, { id: "asc" }],
    }),
  ]);

  ApiResponse.success(res, {
    exam: {
      id: exam.id,
      name: exam.name,
      examType: exam.examType,
      startDate: toIsoDate(exam.startDate),
      endDate: toIsoDate(exam.endDate),
      academicYear: exam.academicYear,
    },
    class: cls,
    section,
    papers: examSubjects.map((es) => ({
      examSubjectId: es.id,
      subjectName: es.classSubject.subject.name,
      subjectCode: es.classSubject.subject.code,
      examDate: toIsoDate(es.examDate),
      startTime: formatTimeOfDay(es.startTime),
      endTime: formatTimeOfDay(es.endTime),
      hasPractical: es.hasPractical,
    })),
    students: enrolments.map((e) => ({
      studentId: e.student.id,
      name: fullName(e.student.user),
      admissionNumber: e.student.admissionNumber,
      rollNumber: e.rollNumber,
      sectionName: e.section.name,
      avatarUrl: e.student.user.avatarUrl || null,
    })),
  });
});

module.exports = { updateSchedule, getAdmitCards };
