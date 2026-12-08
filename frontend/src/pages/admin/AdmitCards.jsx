import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ScrollText } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { examService } from "../../api/examService";
import { academicService } from "../../api/academicService";
import { Alert, Card, EmptyState, Field, LoadingBlock, PageHeader, PageShell, SelectInput } from "../../components/ui";
import PrintToolbar from "../../components/finance/print/PrintToolbar";
import SlipSheet from "../../components/finance/print/SlipSheet";
import AdmitCard from "../../components/exams/AdmitCard";

/**
 * Admit cards for one exam: choose a class (and a section, or all of them)
 * and print one card per student, four to an A4 page. Each card carries the
 * class's routine; papers without a date print "Date to be announced".
 */
const AdmitCards = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [exam, setExam] = useState(null);
  const [examError, setExamError] = useState("");
  const [form, setForm] = useState({ classId: "", sectionId: "" });
  const [sectionsFor, setSectionsFor] = useState({ classId: "", list: [] });
  const [result, setResult] = useState({ key: "", data: null, error: "" });

  useEffect(() => {
    let cancelled = false;
    examService
      .getExam(id)
      .then((res) => !cancelled && setExam(res.data))
      .catch((err) => !cancelled && setExamError(err.response?.data?.message || "Could not load the exam"));
    return () => {
      cancelled = true;
    };
  }, [id]);

  // The exam's classes, once each, in the school's class order.
  const classes = useMemo(() => {
    const byId = new Map();
    (exam?.examSubjects || []).forEach((es) => {
      const c = es.classSubject?.class;
      if (c && !byId.has(c.id)) byId.set(c.id, c);
    });
    return [...byId.values()].sort(
      (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || (a.gradeLevel ?? 0) - (b.gradeLevel ?? 0) || a.id - b.id,
    );
  }, [exam]);

  // An exam with one class only: that class is chosen.
  const classId = form.classId || (classes.length === 1 ? String(classes[0].id) : "");
  const { sectionId } = form;

  // Results are kept with the choice they answer, so a slow reply for an
  // earlier class never shows under a later one.
  const sections = sectionsFor.classId === classId ? sectionsFor.list : [];
  useEffect(() => {
    if (!classId) return undefined;
    let cancelled = false;
    academicService
      .getSections(classId)
      .then((res) => !cancelled && setSectionsFor({ classId, list: res.data || [] }))
      .catch(() => !cancelled && setSectionsFor({ classId, list: [] }));
    return () => {
      cancelled = true;
    };
  }, [classId]);

  const key = classId ? `${id}:${classId}:${sectionId}` : "";
  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    examService
      .getAdmitCards(id, { classId, ...(sectionId ? { sectionId } : {}) })
      .then((res) => !cancelled && setResult({ key, data: res.data, error: "" }))
      .catch((err) => !cancelled && setResult({ key, data: null, error: err.response?.data?.message || "Could not load the admit cards" }));
    return () => {
      cancelled = true;
    };
  }, [id, key, classId, sectionId]);
  const current = key && result.key === key ? result : null;
  const loading = Boolean(key) && !current;
  const data = current?.data || null;
  const error = current?.error || "";

  const set = (k, v) => setForm((f) => ({ ...f, ...(k === "classId" ? { sectionId: "" } : { classId }), [k]: v }));

  const students = data?.students || [];
  const papers = data?.papers || [];
  const undated = papers.filter((p) => !p.examDate).length;

  return (
    <PageShell>
      <PrintToolbar
        ready={students.length > 0}
        printLabel={students.length ? `Print ${students.length} card${students.length === 1 ? "" : "s"}` : "Print"}
      />

      <PageHeader
        className="print:hidden"
        title="Admit cards"
        description={
          exam
            ? `${exam.name} · ${exam.academicYear?.name || ""}. One card per student, four to an A4 page, with the class's exam routine.`
            : "One card per student, four to an A4 page, with the class's exam routine."
        }
        actions={
          <Link to="/admin/exams" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
            <ArrowLeft size={15} aria-hidden="true" />
            All exams
          </Link>
        }
      />

      {examError ? (
        <Alert tone="danger" className="print:hidden">
          {examError}
        </Alert>
      ) : !exam ? (
        <LoadingBlock className="print:hidden" text="Loading the exam…" />
      ) : (
        <>
          <Card className="print:hidden">
            {classes.length === 0 ? (
              <EmptyState compact icon={ScrollText} title="This exam has no classes" description="Add subjects to the exam first; admit cards follow its classes." />
            ) : (
              <div className="grid gap-x-4 sm:grid-cols-2">
                <Field label="Class" htmlFor="ac-class">
                  <SelectInput id="ac-class" value={classId} onChange={(e) => set("classId", e.target.value)}>
                    <option value="">Choose a class</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label="Section" htmlFor="ac-section">
                  <SelectInput id="ac-section" value={sectionId} onChange={(e) => set("sectionId", e.target.value)} disabled={!classId}>
                    <option value="">All sections</option>
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </SelectInput>
                </Field>
              </div>
            )}
          </Card>

          {error && (
            <Alert tone="danger" className="print:hidden">
              {error}
            </Alert>
          )}

          {undated > 0 && (
            <Alert
              tone="warning"
              className="print:hidden"
              title={`${undated} paper${undated === 1 ? " has" : "s have"} no date yet`}
              action={
                <Link to={`/admin/exams/${id}/routine`} className="text-sm font-semibold underline">
                  Set the routine
                </Link>
              }
            >
              The cards print &ldquo;Date to be announced&rdquo; for {undated === 1 ? "it" : "them"}.
            </Alert>
          )}

          {!classId ? (
            classes.length > 0 && (
              <Card className="print:hidden">
                <EmptyState compact icon={ScrollText} title="Choose a class" description="The admit cards appear here, ready to print." />
              </Card>
            )
          ) : loading ? (
            <LoadingBlock className="print:hidden" text="Loading the admit cards…" />
          ) : data && students.length === 0 ? (
            <Card className="print:hidden">
              <EmptyState compact icon={ScrollText} title="No students" description="No student is enrolled in this class or section for the exam's year." />
            </Card>
          ) : (
            students.length > 0 && (
              <SlipSheet>
                {students.map((s) => (
                  <AdmitCard
                    key={s.studentId}
                    exam={data.exam}
                    papers={papers}
                    student={s}
                    classInfo={data.class}
                    section={data.section}
                    school={user?.school}
                  />
                ))}
              </SlipSheet>
            )
          )}
        </>
      )}
    </PageShell>
  );
};

export default AdmitCards;
