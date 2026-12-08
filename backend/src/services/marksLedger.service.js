/**
 * The class marks ledger: every student of one class section, every subject of
 * one exam, with totals, GPA, grade, result and rank. Used on screen, printed
 * (A4 landscape) and downloaded as CSV.
 *
 * Grades and ranks come from the same code as Generate (utils/examSummary.js
 * on the school's default scale), so the ledger and freshly generated report
 * cards agree. The rank is live: it is not stored here.
 */
const prisma = require("../config/database");
const { ApiError } = require("../utils");
const { fullName } = require("../utils/names");
const { toIsoDate } = require("../utils/calendar/dateValidation");
const { buildSubjectResults, summarizeStudent, assignRanks } = require("../utils/examSummary");
const { getDefaultScale } = require("./gradeScale.service");

const VISIBLE_STATUSES = ["PUBLISHED", "LOCKED"];
const canSeeDraftExams = (user) => (user?.roles || []).some((r) => ["ADMIN", "SUPER_ADMIN"].includes(r));

const round2 = (v) => Math.round((Number(v) || 0) * 100) / 100;

/**
 * @param {{ schoolId: number, examId: number, classId: number, sectionId: number, viewer: object }} args
 *   viewer is req.user: a DRAFT exam is found only for admins (404 otherwise).
 */
const buildLedger = async ({ schoolId, examId, classId, sectionId, viewer }) => {
  if (!schoolId) throw ApiError.forbidden("No school");

  const examWhere = { id: examId, schoolId };
  if (!canSeeDraftExams(viewer)) examWhere.status = { in: VISIBLE_STATUSES };

  const exam = await prisma.exam.findFirst({
    where: examWhere,
    select: { id: true, name: true, examType: true, status: true, startDate: true, endDate: true, academicYearId: true },
  });
  if (!exam) throw ApiError.notFound("Exam not found");

  const [cls, section] = await Promise.all([
    prisma.class.findFirst({ where: { id: classId, schoolId }, select: { id: true, name: true } }),
    prisma.section.findFirst({ where: { id: sectionId, schoolId }, select: { id: true, name: true } }),
  ]);
  if (!cls) throw ApiError.notFound("Class not found");
  if (!section) throw ApiError.notFound("Section not found");

  // Columns: this class's papers, in the order the report card lists subjects
  // (by subject name), then id. A paper with no marks yet still gets a column.
  const examSubjects = await prisma.examSubject.findMany({
    where: { examId: exam.id, exam: { schoolId }, classSubject: { classId: cls.id } },
    include: { classSubject: { include: { subject: true } } },
    orderBy: [{ classSubject: { subject: { name: "asc" } } }, { id: "asc" }],
  });

  // Rows: the section's active students in the exam's year, roll order.
  const enrolments = await prisma.studentClass.findMany({
    where: { schoolId, classId: cls.id, sectionId: section.id, academicYearId: exam.academicYearId, status: "active" },
    select: {
      id: true,
      studentId: true,
      rollNumber: true,
      student: {
        select: { admissionNumber: true, user: { select: { firstName: true, middleName: true, lastName: true } } },
      },
    },
    orderBy: [{ rollNumber: { sort: "asc", nulls: "first" } }, { id: "asc" }],
  });

  // Every mark of these students in this exam, in one query. Like Generate
  // and the report card, a student's result counts all of their papers in the
  // exam; only this class's papers get a column.
  const studentIds = enrolments.map((e) => e.studentId);
  const results =
    studentIds.length
      ? await prisma.examResult.findMany({
          where: { schoolId, studentId: { in: studentIds }, examSubject: { examId: exam.id, exam: { schoolId } } },
          include: { examSubject: { include: { classSubject: { include: { subject: true } } } } },
          orderBy: [{ examSubject: { classSubject: { subject: { name: "asc" } } } }, { examSubjectId: "asc" }, { id: "asc" }],
        })
      : [];
  const resultsByStudent = new Map();
  for (const r of results) {
    if (!resultsByStudent.has(r.studentId)) resultsByStudent.set(r.studentId, []);
    resultsByStudent.get(r.studentId).push(r);
  }

  // The scale Generate uses.
  const scale = await getDefaultScale(schoolId);

  const students = enrolments.map((e) => {
    const raw = resultsByStudent.get(e.studentId) || [];
    const base = {
      studentId: e.studentId,
      rollNumber: e.rollNumber,
      name: fullName(e.student.user),
      admissionNumber: e.student.admissionNumber,
      hasMarks: raw.length > 0,
      cells: Object.fromEntries(examSubjects.map((es) => [es.id, null])),
      summary: null,
      rank: null,
    };
    if (!raw.length) return base;

    const subjectResults = buildSubjectResults(raw, scale);
    subjectResults.forEach((sr, i) => {
      const es = raw[i].examSubject;
      if (!(es.id in base.cells)) return; // a paper of another class
      base.cells[es.id] = sr.isAbsent
        ? { theory: null, practical: null, total: null, grade: sr.finalGrade, isAbsent: true, isPassed: false }
        : {
            theory: sr.theoryMarks,
            practical: es.hasPractical ? sr.practicalMarks : null,
            total: sr.totalMarks,
            grade: sr.finalGrade,
            isAbsent: false,
            isPassed: sr.isPassed,
          };
    });
    const s = summarizeStudent(subjectResults, scale);
    base.summary = {
      totalObtained: round2(s.totalObtained),
      totalFull: round2(s.totalFull),
      percentage: s.percentage,
      gpa: s.gpa,
      grade: s.grade,
      isPassed: s.isPassed,
    };
    return base;
  });

  // Rank the students who have marks (as Generate does); others stay null.
  const ranked = assignRanks(
    students.filter((s) => s.hasMarks).map((s) => ({ studentId: s.studentId, gpa: s.summary.gpa, percentage: s.summary.percentage })),
  );
  const rankOf = new Map(ranked.map((r) => [r.studentId, r.rank]));
  for (const s of students) if (s.hasMarks) s.rank = rankOf.get(s.studentId);

  // Footer. Per subject, "appeared" counts students with marks who were not
  // absent; highest, average, passed and failed are over those.
  const appeared = students.filter((s) => s.hasMarks);
  const passed = appeared.filter((s) => s.summary.isPassed).length;
  const subjectStats = {};
  for (const es of examSubjects) {
    const sat = students.map((s) => s.cells[es.id]).filter((c) => c && !c.isAbsent);
    const totals = sat.map((c) => Number(c.total) || 0);
    const passedHere = sat.filter((c) => c.isPassed).length;
    subjectStats[es.id] = {
      highest: totals.length ? round2(Math.max(...totals)) : null,
      average: totals.length ? round2(totals.reduce((a, b) => a + b, 0) / totals.length) : null,
      passed: passedHere,
      failed: sat.length - passedHere,
      appeared: sat.length,
    };
  }

  return {
    exam: {
      id: exam.id,
      name: exam.name,
      examType: exam.examType,
      status: exam.status,
      startDate: toIsoDate(exam.startDate),
      endDate: toIsoDate(exam.endDate),
    },
    class: cls,
    section,
    scale: { name: scale.name, passPercent: scale.passPercent },
    subjects: examSubjects.map((es) => ({
      examSubjectId: es.id,
      subjectId: es.classSubject.subject.id,
      name: es.classSubject.subject.name,
      code: es.classSubject.subject.code,
      hasTheory: es.hasTheory,
      hasPractical: es.hasPractical,
      theoryFullMarks: es.theoryFullMarks,
      practicalFullMarks: es.practicalFullMarks,
      fullMarks: es.fullMarks,
    })),
    students,
    stats: {
      enrolled: students.length,
      appeared: appeared.length,
      passed,
      failed: appeared.length - passed,
      passPercent: appeared.length ? round2((passed / appeared.length) * 100) : 0,
      subjects: subjectStats,
    },
  };
};

/** ASCII-safe piece of a file name: "Grade 5 / A" -> "grade-5-a". */
const slug = (v) =>
  String(v ?? "")
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "x";

/** The ledger as CSV columns and rows for utils/csv.js toCsv. */
const ledgerCsv = (ledger) => {
  const columns = [
    { key: "roll", label: "Roll" },
    { key: "name", label: "Name" },
    { key: "adm", label: "Adm. no." },
  ];
  for (const sub of ledger.subjects) {
    const label = sub.code || sub.name;
    const k = `s${sub.examSubjectId}`;
    columns.push({ key: `${k}th`, label: `${label} TH` });
    if (sub.hasPractical) columns.push({ key: `${k}pr`, label: `${label} PR` });
    columns.push({ key: `${k}total`, label: `${label} Total` });
    columns.push({ key: `${k}grade`, label: `${label} Grade` });
  }
  columns.push(
    { key: "total", label: "Total" },
    { key: "full", label: "Full marks" },
    { key: "pct", label: "%" },
    { key: "gpa", label: "GPA" },
    { key: "grade", label: "Grade" },
    { key: "result", label: "Result" },
    { key: "rank", label: "Rank" },
  );

  const rows = ledger.students.map((st) => {
    const row = { roll: st.rollNumber, name: st.name, adm: st.admissionNumber };
    for (const sub of ledger.subjects) {
      const k = `s${sub.examSubjectId}`;
      const c = st.cells[sub.examSubjectId];
      if (!c) continue;
      if (c.isAbsent) {
        row[`${k}th`] = "AB";
        if (sub.hasPractical) row[`${k}pr`] = "AB";
        row[`${k}total`] = "AB";
        row[`${k}grade`] = "AB";
      } else {
        row[`${k}th`] = c.theory;
        if (sub.hasPractical) row[`${k}pr`] = c.practical;
        row[`${k}total`] = c.total;
        row[`${k}grade`] = c.grade;
      }
    }
    if (st.summary) {
      row.total = st.summary.totalObtained;
      row.full = st.summary.totalFull;
      row.pct = st.summary.percentage;
      row.gpa = st.summary.gpa;
      row.grade = st.summary.grade;
      row.result = st.summary.isPassed ? "Pass" : "Fail";
      row.rank = st.rank;
    }
    return row;
  });

  const filename = `ledger-${slug(ledger.exam.name)}-${slug(ledger.class.name)}-${slug(ledger.section.name)}.csv`;
  return { columns, rows, filename };
};

module.exports = { buildLedger, ledgerCsv, slug };
