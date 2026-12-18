import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, CalendarRange, Copy, Save, Ticket } from "lucide-react";
import DataTable from "../../components/common/DataTable";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingBlock,
  NepaliDatePicker,
  PageHeader,
  PageShell,
  TextInput,
  buttonClasses,
  toast,
} from "../../components/ui";
import { examService } from "../../api/examService";
import { formatDate } from "../../utils/format";

/**
 * Exam routine editor (admin): the date and start/end time of every paper of
 * one exam, grouped by class. Allowed at any exam status, because it writes
 * only examDate / startTime / endTime through PUT /exams/:id/schedule; full and
 * pass marks (the ExamSubject snapshot) are never sent.
 *
 * The API sends examDate as an ISO date at UTC midnight and the times as ISO
 * strings on 1970-01-01 UTC, so the parts are taken by slicing, never through
 * the browser's time zone.
 */

const STATUS = {
  DRAFT: { label: "Draft", tone: "warning" },
  PUBLISHED: { label: "Published", tone: "success" },
  LOCKED: { label: "Locked", tone: "neutral" },
};

const dateOf = (v) => (v ? String(v).slice(0, 10) : "");
const timeOf = (v) => (v ? String(v).slice(11, 16) : "");

const byClassOrder = (a, b) =>
  (a.displayOrder ?? 0) - (b.displayOrder ?? 0) ||
  (a.gradeLevel ?? 0) - (b.gradeLevel ?? 0) ||
  String(a.name).localeCompare(String(b.name), undefined, { numeric: true });

const sameRow = (a, b) => a.examDate === b.examDate && a.startTime === b.startTime && a.endTime === b.endTime;

const timeError = (row) => (row.startTime && row.endTime && row.endTime <= row.startTime ? "End must be after start" : "");

const ExamRoutine = () => {
  const { id } = useParams();
  const [state, setState] = useState({ exam: null, error: "" });
  const [original, setOriginal] = useState({});
  const [rows, setRows] = useState({});
  const [warnings, setWarnings] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    examService
      .getExam(id)
      .then((res) => {
        if (!alive) return;
        const exam = res.data;
        const initial = {};
        (exam.examSubjects || []).forEach((es) => {
          initial[es.id] = { examDate: dateOf(es.examDate), startTime: timeOf(es.startTime), endTime: timeOf(es.endTime) };
        });
        setOriginal(initial);
        setRows(initial);
        setState({ exam, error: "" });
      })
      .catch((err) => alive && setState({ exam: null, error: err.response?.data?.message || "Could not load the exam" }));
    return () => {
      alive = false;
    };
  }, [id]);

  const { exam, error } = state;

  // Classes in display order, each with its papers by subject name.
  const groups = useMemo(() => {
    const byClass = new Map();
    (exam?.examSubjects || []).forEach((es) => {
      const cls = es.classSubject?.class || { id: 0, name: "Unknown class" };
      if (!byClass.has(cls.id)) byClass.set(cls.id, { cls, papers: [] });
      byClass.get(cls.id).papers.push(es);
    });
    return [...byClass.values()]
      .sort((a, b) => byClassOrder(a.cls, b.cls))
      .map((g) => ({
        ...g,
        papers: g.papers.sort(
          (a, b) => String(a.classSubject?.subject?.name || "").localeCompare(String(b.classSubject?.subject?.name || "")) || a.id - b.id,
        ),
      }));
  }, [exam]);

  // examSubjectIds per subjectId, to copy a date to the same subject in other classes.
  const bySubject = useMemo(() => {
    const map = new Map();
    (exam?.examSubjects || []).forEach((es) => {
      const sid = es.classSubject?.subject?.id ?? es.classSubject?.subjectId;
      if (sid == null) return;
      if (!map.has(sid)) map.set(sid, []);
      map.get(sid).push(es.id);
    });
    return map;
  }, [exam]);

  const paperName = useMemo(() => {
    const map = {};
    (exam?.examSubjects || []).forEach((es) => {
      map[es.id] = `${es.classSubject?.class?.name || "Class"}, ${es.classSubject?.subject?.name || "subject"}`;
    });
    return map;
  }, [exam]);

  const changedIds = Object.keys(rows).filter((k) => original[k] && !sameRow(rows[k], original[k]));
  const invalidIds = Object.keys(rows).filter((k) => timeError(rows[k]));

  const setRow = (esId, patch) => setRows((r) => ({ ...r, [esId]: { ...r[esId], ...patch } }));

  const copyToOtherClasses = (es) => {
    const sid = es.classSubject?.subject?.id ?? es.classSubject?.subjectId;
    const others = (bySubject.get(sid) || []).filter((x) => x !== es.id);
    if (!others.length) return;
    const source = rows[es.id];
    setRows((r) => {
      const next = { ...r };
      others.forEach((x) => {
        next[x] = { ...source };
      });
      return next;
    });
    toast.info(`Copied to ${others.length} other ${others.length === 1 ? "class" : "classes"}. Save to keep it.`);
  };

  const save = async () => {
    if (invalidIds.length) {
      toast.error("Some papers end before they start. Fix the times marked in red, then save.");
      return;
    }
    if (!changedIds.length) return;
    setSaving(true);
    try {
      const subjects = changedIds.map((k) => ({
        examSubjectId: Number(k),
        examDate: rows[k].examDate || null,
        startTime: rows[k].startTime || null,
        endTime: rows[k].endTime || null,
      }));
      const res = await examService.updateSchedule(id, subjects);
      setOriginal((o) => {
        const next = { ...o };
        changedIds.forEach((k) => {
          next[k] = { ...rows[k] };
        });
        return next;
      });
      setWarnings(res.data?.warnings || []);
      toast.success("Routine saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save the routine. Check the dates and times, then try again.");
    } finally {
      setSaving(false);
    }
  };

  const backLink = (
    <Link to="/admin/exams" className={buttonClasses({ variant: "ghost", size: "sm", className: "-ml-2" })}>
      <ArrowLeft size={16} aria-hidden="true" />
      Exams
    </Link>
  );

  if (error) {
    return (
      <PageShell>
        {backLink}
        <Card>
          <EmptyState icon={CalendarDays} title="Exam not available" description={error} />
        </Card>
      </PageShell>
    );
  }
  if (!exam) {
    return (
      <PageShell>
        {backLink}
        <LoadingBlock text="Loading the exam…" />
      </PageShell>
    );
  }

  const status = STATUS[exam.status] || STATUS.DRAFT;

  const columns = [
    {
      header: "Subject",
      render: (es) => (
        <div className="leading-tight">
          <span className="font-medium text-slate-900">{es.classSubject?.subject?.name || "—"}</span>
          {es.classSubject?.subject?.code && <span className="block font-mono text-xs text-slate-500">{es.classSubject.subject.code}</span>}
        </div>
      ),
    },
    {
      header: "Date",
      width: "16rem",
      render: (es) => (
        <NepaliDatePicker
          aria-label={`${paperName[es.id]}: date`}
          value={rows[es.id]?.examDate || ""}
          onChange={(ad) => setRow(es.id, { examDate: ad })}
          placeholder="No date"
          className="w-full min-w-52"
        />
      ),
    },
    {
      header: "Starts",
      width: "9rem",
      render: (es) => (
        <TextInput
          type="time"
          aria-label={`${paperName[es.id]}: start time`}
          value={rows[es.id]?.startTime || ""}
          onChange={(e) => setRow(es.id, { startTime: e.target.value })}
        />
      ),
    },
    {
      header: "Ends",
      width: "9rem",
      render: (es) => {
        const message = timeError(rows[es.id] || {});
        return (
          <div>
            <TextInput
              type="time"
              aria-label={`${paperName[es.id]}: end time`}
              value={rows[es.id]?.endTime || ""}
              invalid={Boolean(message)}
              onChange={(e) => setRow(es.id, { endTime: e.target.value })}
            />
            {message && (
              <p className="mt-1 text-xs text-risk" role="alert">
                {message}
              </p>
            )}
          </div>
        );
      },
    },
    {
      header: <span className="sr-only">Actions</span>,
      action: true,
      render: (es) => {
        const sid = es.classSubject?.subject?.id ?? es.classSubject?.subjectId;
        const others = (bySubject.get(sid) || []).length - 1;
        if (others < 1) return null;
        return (
          <Button
            size="sm"
            variant="ghost"
            icon={Copy}
            disabled={!rows[es.id]?.examDate}
            onClick={() => copyToOtherClasses(es)}
          >
            Same date in every class
          </Button>
        );
      },
    },
  ];

  return (
    <PageShell>
      <div className="space-y-2">
        {backLink}
        <PageHeader
          title="Exam routine"
          description={
            <>
              <span className="font-medium text-slate-700">{exam.name}</span>, {formatDate(exam.startDate)} – {formatDate(exam.endDate)}
            </>
          }
          actions={
            <>
              <Link to={`/admin/exams/${id}/admit-cards`} className={buttonClasses({ variant: "secondary" })}>
                <Ticket size={16} aria-hidden="true" />
                Admit cards
              </Link>
              <Button icon={Save} onClick={save} loading={saving} disabled={!changedIds.length}>
                Save routine
              </Button>
            </>
          }
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
        <Badge tone={status.tone} dot>
          {status.label}
        </Badge>
        <span className="max-w-[68ch]">
          Dates and times can be changed at any status, even after marks are entered. Full and pass marks are not touched.
        </span>
        <Link to="/calendar/exams" className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline">
          <CalendarRange size={16} aria-hidden="true" />
          See it on the exam schedule
        </Link>
      </div>

      {warnings.length > 0 && (
        <Alert tone="warning" title="Saved, with dates to check">
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {warnings.map((w, i) => (
              <li key={`${w.examSubjectId}-${i}`}>
                <span className="font-medium">{paperName[w.examSubjectId] || "A paper"}:</span> {w.message}
              </li>
            ))}
          </ul>
        </Alert>
      )}

      {changedIds.length > 0 && (
        <p className="text-sm text-slate-600" role="status">
          {changedIds.length} unsaved {changedIds.length === 1 ? "change" : "changes"}.
        </p>
      )}

      {groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarDays}
            title="No subjects in this exam yet"
            description="Add classes to the exam on the Exams page while it is a draft, then set the date of each paper here."
            action={
              <Link to="/admin/exams" className={buttonClasses({ variant: "secondary" })}>
                Go to exams
              </Link>
            }
          />
        </Card>
      ) : (
        groups.map(({ cls, papers }) => (
          <section key={cls.id} aria-labelledby={`routine-class-${cls.id}`} className="space-y-2">
            <h2 id={`routine-class-${cls.id}`} className="text-base font-semibold text-slate-900">
              {cls.name}
            </h2>
            <DataTable columns={columns} data={papers} rowKey={(es) => es.id} />
          </section>
        ))
      )}

      {groups.length > 0 && (
        <div className="flex justify-end">
          <Button icon={Save} onClick={save} loading={saving} disabled={!changedIds.length}>
            Save routine
          </Button>
        </div>
      )}
    </PageShell>
  );
};

export default ExamRoutine;
