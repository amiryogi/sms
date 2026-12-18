import React, { useEffect, useState } from "react";
import { IdCard as IdCardIcon } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { studentService } from "../../api/studentService";
import { academicService } from "../../api/academicService";
import { Alert, Card, EmptyState, Field, LoadingBlock, PageHeader, PageShell, SelectInput, toast } from "../../components/ui";
import PrintToolbar from "../../components/finance/print/PrintToolbar";
import IdCardSheet from "../../components/idcard/IdCardSheet";
import IdCard from "../../components/idcard/IdCard";

/**
 * Student ID cards for a class (and a section, or all of them) in the current
 * academic year, printed ten to an A4 page at bank-card size. The cards are
 * valid until the end of the academic year.
 */
const IdCards = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState({ classId: "", sectionId: "" });
  const [sectionsFor, setSectionsFor] = useState({ classId: "", list: [] });
  const [result, setResult] = useState({ key: "", data: null, error: "" });
  const { classId, sectionId } = form;

  useEffect(() => {
    academicService
      .getClasses()
      .then((res) => setClasses(res.data || []))
      .catch(() => toast.error("Could not load the classes"));
  }, []);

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

  const key = classId ? `${classId}:${sectionId}` : "";
  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    studentService
      .getIdCards({ classId, ...(sectionId ? { sectionId } : {}) })
      .then((res) => !cancelled && setResult({ key, data: res.data, error: "" }))
      .catch((err) => !cancelled && setResult({ key, data: null, error: err.response?.data?.message || "Could not load the ID cards" }));
    return () => {
      cancelled = true;
    };
  }, [key, classId, sectionId]);
  const current = key && result.key === key ? result : null;
  const loading = Boolean(key) && !current;
  const data = current?.data || null;
  const error = current?.error || "";

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v, ...(k === "classId" ? { sectionId: "" } : {}) }));

  const students = data?.students || [];
  const withoutPhoto = students.filter((s) => !s.avatarUrl).length;
  const validUntil = data?.academicYear?.endDate;

  return (
    <PageShell>
      <PrintToolbar
        ready={students.length > 0}
        printLabel={students.length ? `Print ${students.length} card${students.length === 1 ? "" : "s"}` : "Print"}
      >
        <span className="text-sm text-slate-500">Turn on Background graphics in the print dialog so the colour band prints.</span>
      </PrintToolbar>

      <PageHeader
        className="print:hidden"
        title="ID cards"
        description={`Student ID cards for the current academic year${data?.academicYear?.name ? ` (${data.academicYear.name})` : ""}, bank-card size, ten to an A4 page. Cut along the dashed lines.`}
      />

      <Card className="print:hidden">
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field label="Class" htmlFor="idc-class">
            <SelectInput id="idc-class" value={classId} onChange={(e) => set("classId", e.target.value)}>
              <option value="">Choose a class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Section" htmlFor="idc-section">
            <SelectInput id="idc-section" value={sectionId} onChange={(e) => set("sectionId", e.target.value)} disabled={!classId}>
              <option value="">All sections</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </SelectInput>
          </Field>
        </div>
      </Card>

      {error && (
        <Alert tone="danger" className="print:hidden">
          {error}
        </Alert>
      )}

      {withoutPhoto > 0 && (
        <Alert tone="info" className="print:hidden" title={`${withoutPhoto} of ${students.length} student${students.length === 1 ? " has" : "s have"} no photo`}>
          Their cards print an empty box to glue a photo onto. To print a photo, add one when editing the student on the Students page.
        </Alert>
      )}

      {!classId ? (
        <Card className="print:hidden">
          <EmptyState compact icon={IdCardIcon} title="Choose a class" description="The ID cards appear here, ready to print." />
        </Card>
      ) : loading ? (
        <LoadingBlock className="print:hidden" text="Loading the ID cards…" />
      ) : data && students.length === 0 ? (
        <Card className="print:hidden">
          <EmptyState compact icon={IdCardIcon} title="No students" description="No student is enrolled in this class or section this academic year." />
        </Card>
      ) : (
        students.length > 0 && (
          <IdCardSheet>
            {students.map((s) => (
              <IdCard key={s.studentId} student={s} school={user?.school} validUntil={validUntil} />
            ))}
          </IdCardSheet>
        )
      )}
    </PageShell>
  );
};

export default IdCards;
