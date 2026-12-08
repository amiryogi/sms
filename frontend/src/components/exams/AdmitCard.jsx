import React from "react";
import { formatDate } from "../../utils/format";
import { resolveAssetUrl } from "../../utils/assets";
import { SchoolHeading, Pair, SignatureLine } from "../finance/print/SlipParts";

/**
 * One student's admit card for an exam, sized for a quarter of A4 (SlipSheet
 * shrinks a long routine to fit). `exam`, `papers` and `student` come from
 * GET /exams/:id/admit-cards; the papers are already in routine order.
 *
 * Dates print in BS. A paper with no date yet prints "Date to be announced".
 */
const timeRange = (start, end) => {
  if (start && end) return `${start}–${end}`;
  return start || "";
};

const AdmitCard = ({ exam, papers, student, classInfo, section, school }) => {
  const classLine = [classInfo?.name, student.sectionName || section?.name].filter(Boolean).join(" ");

  return (
    <article className="admit-card text-[8pt] leading-snug text-slate-900" data-student-id={student.studentId}>
      <SchoolHeading school={school} title="Admit card" compact />

      <div className="mt-1.5 flex justify-between gap-2 text-[7.5pt]">
        <span className="font-semibold">{exam?.name}</span>
        <span className="text-slate-700">{exam?.academicYear?.name}</span>
      </div>

      <div className="mt-1 flex gap-1.5">
        <div className="grid flex-1 grid-cols-2 content-start gap-x-2 gap-y-0.5 rounded border border-slate-300 p-1.5">
          <Pair label="Name" className="col-span-2">{student.name}</Pair>
          <Pair label="Class">{classLine || "—"}</Pair>
          <Pair label="Roll no.">{student.rollNumber ?? "—"}</Pair>
          <Pair label="Adm. no." className="col-span-2">
            <span className="font-mono">{student.admissionNumber}</span>
          </Pair>
        </div>
        {student.avatarUrl && (
          <img
            src={resolveAssetUrl(student.avatarUrl)}
            alt=""
            className="h-[22mm] w-[18mm] shrink-0 rounded-sm border border-slate-300 object-cover"
          />
        )}
      </div>

      {papers.length === 0 ? (
        <p className="mt-3 text-center">The routine for this exam is not set yet.</p>
      ) : (
        <table className="mt-1.5 w-full border-collapse">
          <thead>
            <tr className="border-b border-slate-500 text-left text-[7pt] uppercase">
              <th className="py-0.5 font-semibold">Subject</th>
              <th className="py-0.5 font-semibold">Date</th>
              <th className="py-0.5 text-right font-semibold">Time</th>
            </tr>
          </thead>
          <tbody>
            {papers.map((p) => (
              <tr key={p.examSubjectId} className="border-b border-slate-200 align-top">
                <td className="py-0.5 pr-1">{p.subjectName}</td>
                <td className="py-0.5 pr-1 whitespace-nowrap">
                  {p.examDate ? formatDate(p.examDate, "", { calendar: "bs" }) : <span className="italic">Date to be announced</span>}
                </td>
                <td className="py-0.5 text-right whitespace-nowrap tabular-nums">{p.examDate ? timeRange(p.startTime, p.endTime) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p className="mt-1 text-[7pt]">Bring this card to every paper and show it when asked.</p>

      <div className="mt-6 flex justify-between gap-4 text-[7pt]">
        <SignatureLine label="Class teacher" className="w-24" />
        <SignatureLine label="Principal" className="w-24" />
      </div>
    </article>
  );
};

export default AdmitCard;
