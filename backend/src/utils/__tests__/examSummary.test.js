const { buildSubjectResults, summarizeStudent, assignRanks } = require("../examSummary");
const gradeCalculator = require("../gradeCalculator");
const { DEFAULT_SCALE } = gradeCalculator;

const ranksOf = (rows) => assignRanks(rows).map((r) => [r.id, r.rank]);

describe("assignRanks", () => {
  test("GPA first, then percentage; ties share a rank and the next one skips (1, 2, 2, 4)", () => {
    const rows = [
      { id: "a", gpa: 3.2, percentage: 80 },
      { id: "b", gpa: 3.6, percentage: 85 },
      { id: "c", gpa: 3.2, percentage: 80 },
      { id: "d", gpa: 3.2, percentage: 79.5 },
    ];
    expect(ranksOf(rows)).toEqual([["b", 1], ["a", 2], ["c", 2], ["d", 4]]);
  });

  test("equal GPA is broken by percentage", () => {
    expect(ranksOf([{ id: 1, gpa: 3, percentage: 70 }, { id: 2, gpa: 3, percentage: 71 }])).toEqual([[2, 1], [1, 2]]);
  });

  test("everyone equal: everyone is first, in the caller's order", () => {
    const rows = [1, 2, 3, 4].map((id) => ({ id, gpa: 2.8, percentage: 66.25 }));
    expect(ranksOf(rows)).toEqual([[1, 1], [2, 1], [3, 1], [4, 1]]);
  });

  test("one student is first; no students is an empty list", () => {
    expect(ranksOf([{ id: 7, gpa: 0, percentage: 12 }])).toEqual([[7, 1]]);
    expect(assignRanks([])).toEqual([]);
  });

  test("compared at 2 decimal places, as stored: 88.333 ties 88.33", () => {
    const rows = [
      { id: "x", gpa: 3.6, percentage: 88.333 },
      { id: "y", gpa: 3.6, percentage: 88.33 },
      { id: "z", gpa: 3.6, percentage: 88.32 },
    ];
    expect(ranksOf(rows)).toEqual([["x", 1], ["y", 1], ["z", 3]]);
  });

  test("failed students stay ranked, below the others", () => {
    const rows = [
      { id: "fail", gpa: 0, percentage: 30, isPassed: false },
      { id: "pass", gpa: 2, percentage: 55, isPassed: true },
    ];
    expect(ranksOf(rows)).toEqual([["pass", 1], ["fail", 2]]);
  });

  test("does not mutate or reorder the input; keeps every field", () => {
    const rows = [{ id: 1, gpa: 1, percentage: 40, extra: "k" }, { id: 2, gpa: 2, percentage: 50 }];
    const copy = JSON.parse(JSON.stringify(rows));
    const out = assignRanks(rows);
    expect(rows).toEqual(copy);
    expect(out[1]).toEqual({ id: 1, gpa: 1, percentage: 40, extra: "k", rank: 2 });
    expect(out[0]).not.toBe(rows[1]);
  });
});

describe("summarizeStudent", () => {
  const result = (name, fullMarks, marks, { practical, practicalFull, isAbsent } = {}) => ({
    marksObtained: marks,
    practicalMarks: practical ?? 0,
    isAbsent: Boolean(isAbsent),
    examSubject: {
      hasTheory: true,
      hasPractical: practicalFull > 0,
      fullMarks: fullMarks + (practicalFull || 0),
      theoryFullMarks: fullMarks,
      practicalFullMarks: practicalFull || 0,
      classSubject: { creditHours: "4.0", theoryCreditHours: "0", practicalCreditHours: "0", subject: { id: name.length, name, code: name.slice(0, 3).toUpperCase() } },
    },
  });

  const rows = [
    result("English", 100, 72.5),
    result("Science", 75, 60, { practical: 20, practicalFull: 25 }),
    result("Maths", 100, 91.25),
  ];

  test("gives the same totals and percentage as the old inline code", () => {
    const subjects = buildSubjectResults(rows, DEFAULT_SCALE);
    const old = gradeCalculator.calculateOverallGPA(subjects, { scale: DEFAULT_SCALE });
    const summary = summarizeStudent(subjects, DEFAULT_SCALE);
    expect(summary).toEqual({
      totalObtained: subjects.reduce((s, r) => s + r.totalMarks, 0),
      totalFull: subjects.reduce((s, r) => s + r.totalFullMarks, 0),
      percentage: old.averagePercentage,
      gpa: old.gpa,
      grade: old.grade,
      isPassed: old.isPassed,
      totalSubjects: 3,
      passedSubjects: old.passedSubjects,
      failedSubjects: old.failedSubjects,
    });
    expect(summary.totalObtained).toBeCloseTo(72.5 + 80 + 91.25, 5);
    expect(summary.totalFull).toBe(300);
    expect(summary.isPassed).toBe(true);
  });

  test("an absent subject fails the result and counts zero", () => {
    const subjects = buildSubjectResults([...rows, result("Nepali", 100, null, { isAbsent: true })], DEFAULT_SCALE);
    const summary = summarizeStudent(subjects, DEFAULT_SCALE);
    expect(summary.isPassed).toBe(false);
    expect(summary.failedSubjects).toBe(1);
    expect(summary.totalFull).toBe(400);
    expect(summary.grade).toBe(DEFAULT_SCALE.failGrade);
  });

  test("no subjects: zero, not passed", () => {
    expect(summarizeStudent([], DEFAULT_SCALE)).toMatchObject({ totalObtained: 0, totalFull: 0, gpa: 0, isPassed: false });
  });
});
