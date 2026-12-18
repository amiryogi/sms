import React from "react";
import { SchoolHeading, SignatureLine } from "../finance/print/SlipParts";
import { cn } from "../../lib/cn";
import { formatDate, formatDateTime } from "../../utils/format";
import { formatMark, formatFixed } from "./ledgerFormat";

/**
 * The printed class marks ledger: one A4 landscape sheet (more pages repeat the
 * header row) with every student's marks in every subject, then total, %, GPA,
 * grade, result and rank, per-subject highest and average, the class counts
 * and three signature lines.
 *
 * Print only: the page shows a DataTable on screen and this sheet on paper.
 * Everything comes from GET /exams/:id/ledger; the sheet only lays it out.
 * Pass/fail and absence come from the API's flags (isPassed, isAbsent), never
 * from the grade letter. Its root class is in the print pin list in app.css.
 */
const PAGE_RULE =
  "@media print { @page { size: A4 landscape; margin: 8mm; } .marks-ledger-sheet thead { display: table-header-group; } .marks-ledger-sheet tr { break-inside: avoid; } }";

const th = "border border-slate-500 px-0.5 py-0.5 font-semibold";
const td = "border border-slate-400 px-0.5 py-px";

/** The columns a subject takes: TH and PR only when it has a practical. */
const subjectCols = (s) => (s.hasPractical ? ["TH", "PR", "Total", "Gr."] : ["Total", "Gr."]);

const SubjectCells = ({ subject, cell }) => {
  const failed = cell && cell.isPassed === false;
  const mark = (v) => (cell?.isAbsent ? "AB" : formatMark(v, ""));
  return (
    <>
      {subject.hasPractical && (
        <>
          <td className={cn(td, "text-right")}>{cell ? mark(cell.theory) : ""}</td>
          <td className={cn(td, "text-right")}>{cell ? mark(cell.practical) : ""}</td>
        </>
      )}
      <td className={cn(td, "text-right", failed && "font-bold text-risk")}>{cell ? mark(cell.total) : ""}</td>
      <td className={cn(td, "text-center", failed && "font-bold text-risk")}>{cell?.grade || ""}</td>
    </>
  );
};

const LedgerSheet = ({ data, school, printedBy, className }) => {
  const { exam, subjects = [], students = [], stats = {}, scale } = data;
  const subjectStats = stats.subjects || {};

  return (
    <article className={cn("marks-ledger-sheet mx-auto w-full max-w-[277mm] bg-white text-[7.5pt] leading-snug text-slate-900", className)}>
      <style>{PAGE_RULE}</style>
      <SchoolHeading school={school} title="Marks ledger" compact />
      <p className="mt-1.5 text-center text-[8.5pt]">
        <span className="font-semibold">{exam?.name}</span>
        <span>
          {" "}
          · Class {data.class?.name}, section {data.section?.name}
        </span>
        {exam?.startDate && (
          <span className="text-slate-600">
            {" "}
            · {formatDate(exam.startDate)} to {formatDate(exam.endDate)}
          </span>
        )}
      </p>

      <table className="mt-2 w-full border-collapse tabular-nums">
        <thead className="text-[7pt]">
          <tr className="bg-slate-100">
            <th rowSpan={2} className={cn(th, "w-[7mm]")}>Roll</th>
            <th rowSpan={2} className={cn(th, "text-left")}>Name</th>
            {subjects.map((s) => (
              <th key={s.examSubjectId} colSpan={subjectCols(s).length} className={th}>
                {s.name}
                <span className="block text-[6pt] font-normal">
                  FM {formatMark(s.fullMarks)}
                  {s.hasPractical && ` (${formatMark(s.theoryFullMarks)}+${formatMark(s.practicalFullMarks)})`}
                </span>
              </th>
            ))}
            <th rowSpan={2} className={th}>Total</th>
            <th rowSpan={2} className={th}>%</th>
            <th rowSpan={2} className={th}>GPA</th>
            <th rowSpan={2} className={th}>Grade</th>
            <th rowSpan={2} className={th}>Result</th>
            <th rowSpan={2} className={th}>Rank</th>
          </tr>
          <tr className="bg-slate-100">
            {subjects.flatMap((s) =>
              subjectCols(s).map((c) => (
                <th key={`${s.examSubjectId}-${c}`} className={cn(th, "text-[6.5pt] font-medium")}>
                  {c}
                </th>
              )),
            )}
          </tr>
        </thead>
        <tbody>
          {students.map((st) => (
            <tr key={st.studentId}>
              <td className={cn(td, "text-right")}>{st.rollNumber ?? ""}</td>
              <td className={cn(td, "whitespace-nowrap")}>{st.name}</td>
              {subjects.map((s) => (
                <SubjectCells key={s.examSubjectId} subject={s} cell={st.cells?.[s.examSubjectId] || null} />
              ))}
              <td className={cn(td, "text-right font-semibold")}>{st.summary ? formatMark(st.summary.totalObtained) : ""}</td>
              <td className={cn(td, "text-right")}>{st.summary ? formatFixed(st.summary.percentage, 2) : ""}</td>
              <td className={cn(td, "text-right font-semibold")}>{st.summary ? formatFixed(st.summary.gpa, 2) : ""}</td>
              <td className={cn(td, "text-center")}>{st.summary?.grade || ""}</td>
              <td className={cn(td, "text-center", st.summary?.isPassed === false && "font-bold text-risk")}>
                {st.summary ? (st.summary.isPassed ? "Pass" : "Fail") : "No marks"}
              </td>
              <td className={cn(td, "text-right font-semibold")}>{st.rank ?? ""}</td>
            </tr>
          ))}
        </tbody>
        {students.length > 0 && (
          <tfoot className="text-[7pt]">
            {[
              ["Highest", "highest"],
              ["Average", "average"],
            ].map(([label, key]) => (
              <tr key={key} className="bg-slate-50">
                <th colSpan={2} scope="row" className={cn(th, "text-left")}>
                  {label}
                </th>
                {subjects.map((s) => (
                  <React.Fragment key={s.examSubjectId}>
                    {s.hasPractical && <td colSpan={2} className={td} />}
                    <td className={cn(td, "text-right font-semibold")}>{formatMark(subjectStats[s.examSubjectId]?.[key], "")}</td>
                    <td className={td} />
                  </React.Fragment>
                ))}
                <td colSpan={6} className={td} />
              </tr>
            ))}
          </tfoot>
        )}
      </table>

      {/* Counts and signatures stay together at the foot of the last page. */}
      <div className="break-inside-avoid">
        <p className="mt-2 text-[8pt]">
          <span className="font-semibold">Enrolled</span> {stats.enrolled ?? 0}
          <span className="mx-2 text-slate-400">|</span>
          <span className="font-semibold">Appeared</span> {stats.appeared ?? 0}
          <span className="mx-2 text-slate-400">|</span>
          <span className="font-semibold">Passed</span> {stats.passed ?? 0}
          <span className="mx-2 text-slate-400">|</span>
          <span className="font-semibold">Failed</span> {stats.failed ?? 0}
          <span className="mx-2 text-slate-400">|</span>
          <span className="font-semibold">Pass %</span> {formatFixed(stats.passPercent, 2, "0")}
          {scale?.name && (
            <span className="text-slate-600">
              <span className="mx-2 text-slate-400">|</span>
              Grade scale: {scale.name}
            </span>
          )}
        </p>
        <p className="mt-0.5 text-[6.5pt] text-slate-600">
          AB: absent. Marks in bold failed the subject. Equal results share a rank.
        </p>

        <footer className="mt-10 flex items-end justify-between gap-6 text-[8pt]">
          <span className="text-[7pt] text-slate-600">
            Printed {formatDateTime(new Date())}
            {printedBy ? ` by ${printedBy}` : ""}
          </span>
          <div className="flex gap-10">
            <SignatureLine label="Class teacher" className="w-36" />
            <SignatureLine label="Exam coordinator" className="w-36" />
            <SignatureLine label="Principal" className="w-36" />
          </div>
        </footer>
      </div>
    </article>
  );
};

export default LedgerSheet;
