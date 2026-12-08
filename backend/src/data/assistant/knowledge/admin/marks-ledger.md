---
id: marks-ledger
title: The class marks ledger (all students, all subjects, one sheet)
roles: [ADMIN, SUPER_ADMIN, EXAM_OFFICER]
modules: [report-cards, examinations]
routes: [/exams/ledger, /admin/report-cards]
guides: []
status: published
aliases: [marks ledger, ledger, broadsheet, mark sheet of class, tabulation sheet, result sheet, class result, rank list, merit list, export marks, marks csv, लेजर, मार्क लेजर, नतिजा पाना, रयांक, ledger print]
verifiedAgainst: [frontend/src/pages/exams/MarksLedger.jsx, frontend/src/components/exams/LedgerSheet.jsx, backend/src/services/marksLedger.service.js, backend/src/utils/examSummary.js]
verifiedOn: 2026-12-08
---
# The class marks ledger

## Purpose
See one exam's results for a whole section on one sheet: every student's marks in every subject,
their total, percentage, GPA, grade, result and rank. Print it for the result meeting (A4
landscape) or download it as a CSV file that opens in Excel.

## Who can use it
Administrators and exam officers. Teachers enter marks on **Marks entry** and do not see the
ledger.

## Where to find it
Left menu → **Exams & results** → **Marks ledger** (`/exams/ledger`); exam officers: **Exams** →
**Marks ledger**. On **Report cards**, the **Marks ledger** button opens it for the exam, class and
section already chosen.

## Steps
1. Choose the **Exam**, then the **Class** (only classes sitting that exam are listed) and the
   **Section**.
2. The table shows each student's subject marks (theory + practical when the subject has a
   practical), then **Total**, **%**, **GPA**, **Grade**, **Result** and **Rank**. Counts of
   enrolled, appeared, passed and failed students are above it.
3. Click **Download CSV** for a spreadsheet, or **Print ledger** for the A4 landscape sheet with
   each subject's highest and average marks and signature lines.

## How the numbers are worked out
- Exactly as on the report card, on the school's grade scale: a subject is failed when its
  theory or practical percentage is below the pass percentage; **AB** means absent.
- **Rank** is worked out live from GPA, then percentage. Students with the same GPA and
  percentage share a rank (1, 2, 2, 4). **Generate** on **Report cards** saves the same ranks on
  the report cards.
- A student with no marks entered shows **No marks** and gets no rank.

## Common mistakes
- Expecting a draft exam: exam officers see only published and locked exams.
- Marks still being entered: the ledger shows what has been saved so far. Lock the exam when
  marks entry is complete, then print the ledger and generate report cards.
