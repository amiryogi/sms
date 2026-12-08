import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Download, Sheet, Users } from "lucide-react";
import DataTable from "../../components/common/DataTable";
import PrintToolbar from "../../components/finance/print/PrintToolbar";
import LedgerSheet from "../../components/exams/LedgerSheet";
import { formatMark, formatFixed } from "../../components/exams/ledgerFormat";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  LoadingBlock,
  PageHeader,
  PageShell,
  SelectInput,
  StatCard,
  StatGroup,
  toast,
} from "../../components/ui";
import { cn } from "../../lib/cn";
import { useAuth } from "../../context/AuthContext";
import { examService } from "../../api/examService";
import { academicService } from "../../api/academicService";
import { formatDate, fullName } from "../../utils/format";

/**
 * Class marks ledger (ADMIN, EXAM_OFFICER): every student's marks in every
 * subject of one exam for one class and section, with total, %, GPA, grade,
 * result and the live rank. The choice lives in ?examId=&classId=&sectionId= so
 * Report cards (and anyone) can link straight to a ledger.
 *
 * Exam officers use it too, so it reads only endpoints they may call:
 * GET /exams (hides DRAFT from non-admins), GET /exams/:id, /classes,
 * /sections and GET /exams/:id/ledger. All figures come from the API; the page
 * renders the isPassed / isAbsent flags and never reads grade letters.
 */

// Sticky columns: the roll is a fixed 3.5rem so the name can sit right after it.
const STICKY_ROLL = "sticky left-0 z-[1] w-14 min-w-14 bg-white";
const STICKY_NAME = "sticky left-14 z-[1] bg-white shadow-[inset_-1px_0_0_var(--color-slate-200)]";

const byClassOrder = (a, b) =>
  (a.displayOrder ?? 0) - (b.displayOrder ?? 0) ||
  (a.gradeLevel ?? 0) - (b.gradeLevel ?? 0) ||
  String(a.name).localeCompare(String(b.name), undefined, { numeric: true });

const SubjectCell = ({ subject, cell }) => {
  if (!cell) return <span className="text-slate-300">—</span>;
  if (cell.isAbsent) {
    return (
      <span className="font-medium text-risk" title="Absent">
        AB
      </span>
    );
  }
  const failed = cell.isPassed === false;
  return (
    <div className="leading-tight">
      <span className={cn("font-medium", failed ? "text-risk" : "text-slate-900")}>{formatMark(cell.total)}</span>
      {cell.grade && <span className={cn("ml-1.5 text-xs", failed ? "text-risk" : "text-slate-500")}>{cell.grade}</span>}
      {subject.hasPractical && (
        <span className="block text-xs text-slate-500">
          {formatMark(cell.theory)} + {formatMark(cell.practical)}
        </span>
      )}
    </div>
  );
};

const MarksLedger = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const examId = searchParams.get("examId") || "";
  const classId = searchParams.get("classId") || "";
  const sectionId = searchParams.get("sectionId") || "";

  const [exams, setExams] = useState([]);
  const [sections, setSections] = useState([]);
  const [optionsError, setOptionsError] = useState("");
  const [examDetail, setExamDetail] = useState(null);

  const [ledger, setLedger] = useState({ key: "", data: null, error: "" });
  const [downloading, setDownloading] = useState(false);

  const setParam = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setSearchParams(next, { replace: true });
  };

  // Exams (current year) and sections, once.
  useEffect(() => {
    let alive = true;
    Promise.all([examService.getExams(), academicService.getSections()])
      .then(([examsRes, sectionsRes]) => {
        if (!alive) return;
        setExams(examsRes.data || []);
        setSections(sectionsRes.data || []);
      })
      .catch((err) => alive && setOptionsError(err.response?.data?.message || "Could not load exams and sections"));
    return () => {
      alive = false;
    };
  }, []);

  // The chosen exam's classes come from its subjects, so only classes sitting it are offered.
  useEffect(() => {
    if (!examId) return undefined;
    let alive = true;
    examService
      .getExam(examId)
      .then((res) => alive && setExamDetail(res.data || null))
      .catch(() => alive && setExamDetail({ id: Number(examId), missing: true }));
    return () => {
      alive = false;
    };
  }, [examId]);

  const detail = examDetail && String(examDetail.id) === examId ? examDetail : null;

  const classOptions = useMemo(() => {
    const map = new Map();
    (detail?.examSubjects || []).forEach((es) => {
      const c = es.classSubject?.class;
      if (c && !map.has(c.id)) map.set(c.id, c);
    });
    return [...map.values()].sort(byClassOrder);
  }, [detail]);

  // A class that is not in the newly chosen exam is dropped from the URL.
  useEffect(() => {
    if (!detail || !classId || detail.missing) return;
    if (!classOptions.some((c) => String(c.id) === classId)) {
      const next = new URLSearchParams(searchParams);
      next.delete("classId");
      setSearchParams(next, { replace: true });
    }
  }, [detail, classId, classOptions, searchParams, setSearchParams]);

  const ready = Boolean(examId && classId && sectionId);
  const key = ready ? `${examId}:${classId}:${sectionId}` : "";

  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    examService
      .getLedger(examId, { classId, sectionId })
      .then((res) => alive && setLedger({ key, data: res.data, error: "" }))
      .catch((err) => alive && setLedger({ key, data: null, error: err.response?.data?.message || "Could not load the marks ledger" }));
    return () => {
      alive = false;
    };
  }, [key, examId, classId, sectionId]);

  const current = ledger.key === key ? ledger : null;
  const loading = ready && !current;
  const data = current?.data || null;
  const error = current?.error || "";

  // Exams the list did not include (another year, opened from a link) still get an option.
  const examOptions = useMemo(() => {
    const list = [...exams];
    if (detail && !detail.missing && !list.some((e) => String(e.id) === examId)) list.push(detail);
    return list;
  }, [exams, detail, examId]);

  const download = async () => {
    setDownloading(true);
    try {
      const { blob, filename } = await examService.downloadLedger(examId, { classId, sectionId });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Could not download the CSV. Try again.");
    } finally {
      setDownloading(false);
    }
  };

  const subjects = data?.subjects || [];
  const students = data?.students || [];
  const stats = data?.stats || {};

  const columns = [
    {
      header: "Roll",
      numeric: true,
      className: cn("col-roll text-slate-500", STICKY_ROLL),
      headerClassName: cn(STICKY_ROLL, "z-[2] bg-slate-50"),
      render: (r) => r.rollNumber ?? "—",
    },
    {
      header: "Student",
      className: cn("col-name", STICKY_NAME),
      headerClassName: cn(STICKY_NAME, "z-[2] bg-slate-50"),
      render: (r) => (
        <div className="leading-tight whitespace-nowrap">
          <span className="font-medium text-slate-900">{r.name}</span>
          {r.admissionNumber && <span className="block font-mono text-xs text-slate-500">{r.admissionNumber}</span>}
        </div>
      ),
    },
    ...subjects.map((s) => ({
      header: (
        <span className="block leading-tight" title={s.code ? `${s.name} (${s.code})` : s.name}>
          <span className="block whitespace-nowrap text-slate-700">{s.name}</span>
          <span className="block font-normal text-slate-400">
            {s.hasPractical ? `TH + PR, ${formatMark(s.fullMarks)}` : `out of ${formatMark(s.fullMarks)}`}
          </span>
        </span>
      ),
      numeric: true,
      className: "col-marks",
      render: (r) => <SubjectCell subject={s} cell={r.cells?.[s.examSubjectId] || null} />,
    })),
    {
      header: "Total",
      numeric: true,
      render: (r) =>
        r.summary ? (
          <span className="whitespace-nowrap">
            <span className="font-medium text-slate-900">{formatMark(r.summary.totalObtained)}</span>
            <span className="text-slate-400">/{formatMark(r.summary.totalFull)}</span>
          </span>
        ) : (
          <span className="text-slate-300">—</span>
        ),
    },
    { header: "%", numeric: true, render: (r) => (r.summary ? formatFixed(r.summary.percentage, 2) : <span className="text-slate-300">—</span>) },
    {
      header: "GPA",
      numeric: true,
      render: (r) => (r.summary ? <span className="font-semibold text-slate-900">{formatFixed(r.summary.gpa, 2)}</span> : <span className="text-slate-300">—</span>),
    },
    { header: "Grade", render: (r) => r.summary?.grade || <span className="text-slate-300">—</span> },
    {
      header: "Result",
      render: (r) =>
        !r.summary ? <Badge>No marks</Badge> : r.summary.isPassed ? <Badge tone="success">Passed</Badge> : <Badge tone="danger">Failed</Badge>,
    },
    { header: "Rank", numeric: true, render: (r) => (r.rank ? <span className="font-semibold text-slate-900">{r.rank}</span> : <span className="text-slate-300">—</span>) },
  ];

  const examLabel = (e) => `${e.name}${e.status ? ` (${e.status.toLowerCase()})` : ""}`;

  return (
    <PageShell>
      <div className="space-y-6 print:hidden">
        <PageHeader
          title="Marks ledger"
          description="Every student's marks in every subject for one class and section, with totals, GPA, result and rank."
        />

        <Card padding="md">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
            <Field label="Exam" htmlFor="ledger-exam">
              <SelectInput id="ledger-exam" value={examId} onChange={(e) => setParam({ examId: e.target.value })}>
                <option value="">Select exam…</option>
                {examOptions.map((e) => (
                  <option key={e.id} value={String(e.id)}>
                    {examLabel(e)}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field
              label="Class"
              htmlFor="ledger-class"
              hint={detail && !detail.missing && classOptions.length === 0 ? "No class is sitting this exam yet." : undefined}
            >
              <SelectInput id="ledger-class" value={classId} disabled={!detail || detail.missing} onChange={(e) => setParam({ classId: e.target.value })}>
                <option value="">Select class…</option>
                {classOptions.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Section" htmlFor="ledger-section">
              <SelectInput id="ledger-section" value={sectionId} disabled={!classId} onChange={(e) => setParam({ sectionId: e.target.value })}>
                <option value="">Select section…</option>
                {sections.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
          </div>
        </Card>

        {optionsError && <Alert tone="danger">{optionsError}</Alert>}
        {detail?.missing && (
          <Alert tone="danger" title="Exam not found">
            It may have been deleted, or it is still a draft. Choose another exam.
          </Alert>
        )}

        {!ready && !detail?.missing && (
          <Card>
            <EmptyState
              icon={Sheet}
              title="Choose an exam, class and section"
              description="The ledger lists every student of the section with their marks in each subject, ready to print or download."
            />
          </Card>
        )}

        {loading && <LoadingBlock text="Loading the marks ledger…" />}

        {error && (
          <Alert tone="danger" title="Could not load the ledger">
            {error}
          </Alert>
        )}

        {data && (
          <>
            <PrintToolbar ready={students.length > 0} printLabel="Print ledger">
              <Button variant="secondary" icon={Download} onClick={download} loading={downloading} disabled={students.length === 0}>
                Download CSV
              </Button>
            </PrintToolbar>

            <div className="space-y-1 text-sm text-slate-600">
              <p>
                <span className="font-medium text-slate-900">{data.exam?.name}</span>, class {data.class?.name}, section {data.section?.name}
                {data.exam?.startDate && (
                  <>
                    , {formatDate(data.exam.startDate)} – {formatDate(data.exam.endDate)}
                  </>
                )}
              </p>
              <p className="max-w-[68ch] text-slate-500">
                Rank is calculated live from the marks entered so far. Generating report cards saves the same rank.
                Students with equal results share a rank.
              </p>
            </div>

            {students.length > 0 && (
              <StatGroup columns={5}>
                <StatCard label="Enrolled" value={stats.enrolled ?? 0} />
                <StatCard label="Appeared" value={stats.appeared ?? 0} />
                <StatCard label="Passed" value={stats.passed ?? 0} />
                <StatCard label="Failed" value={stats.failed ?? 0} tone={stats.failed > 0 ? "risk" : "ink"} />
                <StatCard label="Pass rate" value={`${formatFixed(stats.passPercent, 1, "0")}%`} />
              </StatGroup>
            )}

            {subjects.length === 0 && students.length > 0 && (
              <Alert tone="warning" title="No subjects for this class in this exam">
                Add the class's subjects to the exam on the Exams page.
              </Alert>
            )}

            <DataTable
              columns={columns}
              data={students}
              rowKey={(r) => r.studentId}
              emptyIcon={Users}
              emptyMessage="No students in this section"
              emptyDescription="Enrol students in this class and section on the Students page, then come back."
            />
          </>
        )}
      </div>

      {/* Printing gives the sheet; the screen shows the table above. */}
      {data && students.length > 0 && <LedgerSheet data={data} school={user?.school} printedBy={fullName(user)} className="hidden print:block" />}
    </PageShell>
  );
};

export default MarksLedger;
