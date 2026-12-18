/**
 * One student's exam result, the same way everywhere: the report-card
 * handlers, Generate (which stores the rank) and the class marks ledger.
 *
 * Pure: no database. Grades come from gradeCalculator on the scale the caller
 * passes (services/gradeScale.service.js), never from a table of its own.
 */
const gradeCalculator = require("./gradeCalculator");

/**
 * Build detailed subject results with Nepal-style grading
 * @param {Array} examResults - Raw exam results from database (with examSubject.classSubject.subject)
 * @param {Object} scale - Normalized grade scale (see services/gradeScale.service.js)
 * @returns {Array} Processed subject results with grades and GPAs
 */
const buildSubjectResults = (examResults, scale) => {
  return examResults.map((result) => {
    const examSubject = result.examSubject;
    const classSubject = examSubject.classSubject;
    const totalCreditHours = parseFloat(classSubject.creditHours) || 4;

    // Calculate subject grade using Nepal rules, on the school's scale
    const gradeResult = gradeCalculator.calculateSubjectGrade(
      {
        theoryMarks: result.marksObtained,
        theoryFullMarks: examSubject.theoryFullMarks || examSubject.fullMarks,
        practicalMarks: result.practicalMarks,
        practicalFullMarks: examSubject.practicalFullMarks || 0,
        hasPractical: examSubject.hasPractical,
        isAbsent: result.isAbsent,
      },
      scale,
    );

    // Credit hour breakdown comes from the ClassSubject database fields
    let theoryCreditHours = parseFloat(classSubject.theoryCreditHours) || 0;
    const internalCreditHours =
      parseFloat(classSubject.practicalCreditHours) || 0;

    // Fallback: if not set in DB, use total credit hours for theory only
    if (theoryCreditHours === 0 && internalCreditHours === 0) {
      theoryCreditHours = totalCreditHours;
    }

    return {
      subjectId: classSubject.subject.id,
      subjectName: classSubject.subject.name,
      subjectCode: classSubject.subject.code,
      creditHours: totalCreditHours,
      theoryCreditHours,
      internalCreditHours,
      hasTheory: examSubject.hasTheory,
      hasPractical: examSubject.hasPractical,
      // Theory details
      theoryMarks: gradeResult.theoryMarks,
      theoryFullMarks: gradeResult.theoryFullMarks,
      theoryPercentage: gradeResult.theoryPercentage,
      theoryGrade: gradeResult.theoryGrade,
      theoryGpa: gradeResult.theoryGpa,
      // Practical/Internal details
      practicalMarks: gradeResult.practicalMarks,
      practicalFullMarks: gradeResult.practicalFullMarks,
      practicalPercentage: gradeResult.practicalPercentage,
      practicalGrade: gradeResult.practicalGrade,
      practicalGpa: gradeResult.practicalGpa,
      // Final/Combined
      totalMarks: gradeResult.totalMarks,
      totalFullMarks: gradeResult.totalFullMarks,
      finalPercentage: gradeResult.finalPercentage,
      finalGrade: gradeResult.finalGrade,
      finalGpa: gradeResult.finalGpa,
      isPassed: gradeResult.isPassed,
      isAbsent: gradeResult.isAbsent,
      remark: gradeResult.remark,
    };
  });
};

/**
 * The overall result from a student's subject results (unweighted GPA, K-10).
 *
 * totalObtained and totalFull are the plain sums, NOT rounded, exactly as the
 * report-card handlers always computed them; round where you print or store.
 *
 * @param {Array} subjectResults - from buildSubjectResults
 * @param {Object} scale - the scale the subject results were graded on
 * @returns {{ totalObtained: number, totalFull: number, percentage: number, gpa: number,
 *   grade: string, isPassed: boolean, totalSubjects: number, passedSubjects: number,
 *   failedSubjects: number }}
 */
const summarizeStudent = (subjectResults, scale) => {
  const overall = gradeCalculator.calculateOverallGPA(subjectResults, { scale });
  return {
    totalObtained: subjectResults.reduce((sum, r) => sum + r.totalMarks, 0),
    totalFull: subjectResults.reduce((sum, r) => sum + r.totalFullMarks, 0),
    percentage: overall.averagePercentage,
    gpa: overall.gpa,
    grade: overall.grade,
    isPassed: overall.isPassed,
    totalSubjects: overall.totalSubjects,
    passedSubjects: overall.passedSubjects,
    failedSubjects: overall.failedSubjects,
  };
};

const at2dp = (v) => Math.round((Number(v) || 0) * 100) / 100;

/**
 * Class ranks: GPA high to low, then percentage high to low. Rows equal on
 * both (compared at 2 decimal places, as stored) share a rank, and the next
 * rank skips: 1, 2, 2, 4 (competition ranking). Within a tie the caller's
 * order is kept (pass rows in roll-number order). Failed students are ranked
 * like everyone else.
 *
 * Does not mutate its input: returns NEW row objects ({ ...row, rank }) in
 * rank order.
 *
 * @param {Array<{ gpa: number, percentage: number }>} rows
 * @returns {Array<object>} the rows, sorted, each with `rank`
 */
const assignRanks = (rows) => {
  const keyed = rows.map((row, index) => ({ row, index, gpa: at2dp(row.gpa), pct: at2dp(row.percentage) }));
  keyed.sort((a, b) => b.gpa - a.gpa || b.pct - a.pct || a.index - b.index);

  let rank = 0;
  return keyed.map((k, i) => {
    const prev = keyed[i - 1];
    if (!prev || prev.gpa !== k.gpa || prev.pct !== k.pct) rank = i + 1;
    return { ...k.row, rank };
  });
};

module.exports = { buildSubjectResults, summarizeStudent, assignRanks };
