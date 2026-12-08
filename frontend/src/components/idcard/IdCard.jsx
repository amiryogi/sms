import React from "react";
import { formatDate } from "../../utils/format";
import { resolveAssetUrl } from "../../utils/assets";

/**
 * One student's ID card: single-sided, landscape, the CR80 size
 * (85.6 x 54 mm). Printed ten to a page by IdCardSheet.
 *
 * The top band is in the school's colour; `print-color-adjust: exact` asks the
 * browser to print it, but the print dialog's "Background graphics" must be on
 * too. A field the school has not filled in is left out, never guessed. With no
 * photo the card prints an empty box to glue one onto.
 *
 * `student` is one entry of GET /students/id-cards; `validUntil` is the
 * academic year's end date.
 */
const EXACT = "[print-color-adjust:exact] [-webkit-print-color-adjust:exact]";

const Row = ({ label, children, mono = false }) => (
  <div className="flex gap-1 leading-[1.25]">
    <span className="w-[16mm] shrink-0 whitespace-nowrap text-[6pt] text-slate-600">{label}</span>
    <span className={`min-w-0 truncate text-[7pt] font-semibold ${mono ? "font-mono" : ""}`}>{children}</span>
  </div>
);

const bs = (value) => formatDate(value, "", { calendar: "bs" });

const IdCard = ({ student, school, validUntil }) => {
  const classLine = [student.className, student.sectionName].filter(Boolean).join(" ");
  const dob = bs(student.dateOfBirth);
  const valid = bs(validUntil);

  return (
    <article
      className={`id-card flex h-[54mm] w-[85.6mm] flex-col overflow-hidden bg-white text-slate-900 ${EXACT}`}
      data-student-id={student.studentId}
    >
      <header className={`flex h-[12mm] shrink-0 items-center gap-[2mm] bg-brand-700 px-[2.5mm] text-white ${EXACT}`}>
        {school?.logoUrl && (
          <img src={resolveAssetUrl(school.logoUrl)} alt="" className="size-[9mm] shrink-0 rounded-sm bg-white object-contain p-[0.4mm]" />
        )}
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[8pt] leading-tight font-bold">{school?.name}</p>
          {school?.address && <p className="truncate text-[6pt] leading-tight">{school.address}</p>}
        </div>
        <p className="shrink-0 text-right text-[6pt] leading-tight font-semibold tracking-wide uppercase">
          Student
          <br />
          ID card
        </p>
      </header>

      <div className="flex min-h-0 flex-1 gap-[2.5mm] px-[2.5mm] pt-[2mm]">
        {student.avatarUrl ? (
          <img
            src={resolveAssetUrl(student.avatarUrl)}
            alt=""
            className="h-[24mm] w-[19mm] shrink-0 border border-slate-300 object-cover"
          />
        ) : (
          <div className="flex h-[24mm] w-[19mm] shrink-0 items-center justify-center border border-dashed border-slate-400 text-[6pt] text-slate-500">
            Photo
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="mb-[0.8mm] line-clamp-2 text-[8.5pt] leading-tight font-bold">{student.name}</p>
          {classLine && <Row label="Class">{classLine}</Row>}
          {student.rollNumber != null && student.rollNumber !== "" && <Row label="Roll no.">{student.rollNumber}</Row>}
          {student.admissionNumber && (
            <Row label="Adm. no." mono>
              {student.admissionNumber}
            </Row>
          )}
          {dob && <Row label="Date of birth">{dob}</Row>}
          {student.bloodGroup && <Row label="Blood group">{student.bloodGroup}</Row>}
          {student.emergencyContact && <Row label="Emergency">{student.emergencyContact}</Row>}
        </div>
      </div>

      <footer className="flex shrink-0 items-end justify-between gap-2 px-[2.5mm] pb-[1.8mm] text-[6pt]">
        <span>{valid && <>Valid until <span className="font-semibold">{valid}</span></>}</span>
        <span className="w-[22mm] border-t border-slate-500 pt-[0.3mm] text-center">Principal</span>
      </footer>
    </article>
  );
};

export default IdCard;
