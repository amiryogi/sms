// Marks ledger, exam routine, admit cards and student ID cards.
// The ledger reads the seeded exam (read only). The routine and admit cards use an exam this
// run creates ("E2E <run>") and removes afterwards, so seeded data is never changed.
const path = require("node:path");
const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const { test, expect, data, stateFor, printPdf, pdfPageCount, pdfPageSize, pickDate } = require("../helpers/fixtures");
const { call } = require("../helpers/api");

const RUN = Date.now().toString(36).toUpperCase();
const EXAM_NAME = `E2E print ${RUN}`;
const ctx = {};

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Each slip's content after zoom fits its quarter page (same check as fees-print.spec.js). */
const slipsFit = (page) =>
  page.locator(".slip-slot").evaluateAll((slots) =>
    slots.map((s) => {
      const inner = s.firstElementChild;
      const zoom = Number(inner.style.zoom || 1);
      const style = getComputedStyle(s);
      const room = s.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      return { fits: inner.offsetHeight * zoom <= room + 1, zoom };
    }),
  );

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  const d = data();
  ctx.d = d;
  ctx.tokens = d.tokens;
  ctx.scope = d.scope;
  const made = await call("POST", "/exams", d.tokens.admin, { name: EXAM_NAME, examType: "unit_test", academicYearId: d.yearId, classIds: [d.scope.classId] });
  expect(made.status, made.body?.message).toBe(201);
  ctx.examId = made.body.data.id;
  const exam = (await call("GET", `/exams/${ctx.examId}`, d.tokens.admin)).body.data;
  ctx.examSubject = exam.examSubjects[0];
  ctx.paperName = `${ctx.examSubject.classSubject.class.name}, ${ctx.examSubject.classSubject.subject.name}`;
});

test.afterAll(async () => {
  if (!ctx.examId) return;
  const backend = path.join(__dirname, "..", "..", "backend");
  execFileSync(process.execPath, ["scripts/with-test-db.js", "--provider", "mysql", "node", "../e2e/helpers/cleanup-exams.js"], { cwd: backend, stdio: "pipe" });
});

test.describe("marks ledger", () => {
  test.use({ storageState: stateFor("examofficer") });

  test("shows the section like the API, prints A4 landscape and downloads a CSV", async ({ page }, testInfo) => {
    const { examId, classId, sectionId } = ctx.scope;
    const api = await call("GET", `/exams/${examId}/ledger?classId=${classId}&sectionId=${sectionId}`, ctx.tokens.examofficer);
    expect(api.status, api.body?.message).toBe(200);
    const ledger = api.body.data;

    await page.goto(`/exams/ledger?examId=${examId}&classId=${classId}&sectionId=${sectionId}`);
    await expect(page.getByRole("heading", { level: 1, name: "Marks ledger" })).toBeVisible();
    const sheetRows = page.locator(".marks-ledger-sheet tbody tr");
    await expect(page.locator(".marks-ledger-sheet")).toHaveCount(1);
    // Every student is on the printed sheet (footer rows may follow them).
    expect(await sheetRows.count()).toBeGreaterThanOrEqual(ledger.students.length);
    const first = ledger.students.find((s) => s.summary);
    if (first) await expect(page.locator(".marks-ledger-sheet")).toContainText(first.name);

    // Equal results share a rank: no rank is used by two students with different results.
    const byRank = new Map();
    for (const s of ledger.students.filter((x) => x.rank != null)) {
      const key = `${s.summary.gpa}|${Number(s.summary.percentage).toFixed(2)}`;
      if (byRank.has(s.rank)) expect(byRank.get(s.rank), `rank ${s.rank}`).toBe(key);
      byRank.set(s.rank, key);
    }

    const pdf = await printPdf(page);
    fs.writeFileSync(testInfo.outputPath("ledger.pdf"), pdf);
    expect(Math.round(pdfPageSize(pdf).width)).toBe(842);

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download CSV" }).click()]);
    expect(download.suggestedFilename()).toMatch(/^ledger-.*\.csv$/);
    const csv = fs.readFileSync(await download.path(), "utf8");
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain("Rank");
  });

  test("teachers, students and parents are refused", async () => {
    const { examId, classId, sectionId } = ctx.scope;
    for (const role of ["teacher", "student", "parent", "accountant"]) {
      const res = await call("GET", `/exams/${examId}/ledger?classId=${classId}&sectionId=${sectionId}`, ctx.tokens[role]);
      expect(res.status, role).toBe(403);
    }
  });
});

test.describe("exam routine and admit cards", () => {
  test.use({ storageState: stateFor("admin") });

  test("a date set on the routine page is saved on the exam subject", async ({ page }) => {
    await page.goto(`/admin/exams/${ctx.examId}/routine`);
    await expect(page.getByRole("heading", { level: 1, name: "Exam routine" })).toBeVisible();
    await pickDate(page, escapeRe(`${ctx.paperName}: date`), "2027-03-15");
    await page.getByLabel(`${ctx.paperName}: start time`).fill("10:00");
    await page.getByLabel(`${ctx.paperName}: end time`).fill("13:00");
    await page.getByRole("button", { name: "Save routine" }).first().click();
    await expect(page.getByText("Routine saved")).toBeVisible();

    const exam = (await call("GET", `/exams/${ctx.examId}`, ctx.tokens.admin)).body.data;
    const es = exam.examSubjects.find((x) => x.id === ctx.examSubject.id);
    expect(String(es.examDate).slice(0, 10)).toBe("2027-03-15");
    expect(String(es.startTime).slice(11, 16)).toBe("10:00");
    expect(String(es.endTime).slice(11, 16)).toBe("13:00");
  });

  test("an end time before the start time is refused by the API", async () => {
    const res = await call("PUT", `/exams/${ctx.examId}/schedule`, ctx.tokens.admin, {
      subjects: [{ examSubjectId: ctx.examSubject.id, examDate: "2027-03-15", startTime: "13:00", endTime: "10:00" }],
    });
    expect(res.status).toBe(400);
  });

  test("admit cards print four to a page and fit", async ({ page }, testInfo) => {
    const { classId, sectionId } = ctx.scope;
    const api = (await call("GET", `/exams/${ctx.examId}/admit-cards?classId=${classId}&sectionId=${sectionId}`, ctx.tokens.admin)).body.data;
    expect(api.students.length).toBeGreaterThan(0);

    await page.goto(`/admin/exams/${ctx.examId}/admit-cards`);
    await page.getByLabel("Class").selectOption(String(classId));
    await page.getByLabel("Section").selectOption(String(sectionId));
    await expect(page.locator(".admit-card")).toHaveCount(api.students.length);
    await expect(page.locator(".slip-page")).toHaveCount(Math.ceil(api.students.length / 4));
    await page.evaluate(() => document.fonts.ready);
    for (const s of await slipsFit(page)) expect(s.fits).toBe(true);

    const pdf = await printPdf(page);
    fs.writeFileSync(testInfo.outputPath("admit-cards.pdf"), pdf);
    expect(pdfPageCount(pdf)).toBe(Math.ceil(api.students.length / 4));
  });
});

test.describe("student ID cards", () => {
  test.use({ storageState: stateFor("admin") });

  test("ten bank-card-sized cards to an A4 page", async ({ page }, testInfo) => {
    const { classId, sectionId } = ctx.scope;
    const api = await call("GET", `/students/id-cards?classId=${classId}&sectionId=${sectionId}`, ctx.tokens.admin);
    expect(api.status, api.body?.message).toBe(200);
    const n = api.body.data.students.length;
    expect(n).toBeGreaterThan(0);

    await page.goto("/admin/id-cards");
    await page.getByLabel("Class").selectOption(String(classId));
    await page.getByLabel("Section").selectOption(String(sectionId));
    await expect(page.locator(".id-card")).toHaveCount(n);
    await expect(page.locator(".id-card-page")).toHaveCount(Math.ceil(n / 10));

    // 85.6 x 54 mm at 96 px per inch.
    const mm = 96 / 25.4;
    for (const box of await page.locator(".id-card").evaluateAll((els) => els.map((e) => ({ w: e.offsetWidth, h: e.offsetHeight })))) {
      expect(Math.abs(box.w - 85.6 * mm)).toBeLessThanOrEqual(1);
      expect(Math.abs(box.h - 54 * mm)).toBeLessThanOrEqual(1);
    }

    const pdf = await printPdf(page);
    fs.writeFileSync(testInfo.outputPath("id-cards.pdf"), pdf);
    expect(pdfPageCount(pdf)).toBe(Math.ceil(n / 10));
    const size = pdfPageSize(pdf);
    expect(Math.round(size.width)).toBe(595);
    expect(Math.round(size.height)).toBe(842);
  });

  test("only an admin may read them", async () => {
    const res = await call("GET", `/students/id-cards?classId=${ctx.scope.classId}`, ctx.tokens.teacher);
    expect(res.status).toBe(403);
  });
});
