---
id: exam-officer-role
title: What an exam officer can do
roles: [EXAM_OFFICER]
modules: [examinations, marks, students]
routes: [/teacher/marks, /exams/ledger, /staff/students, /teacher/notices]
guides: [marks.entry]
status: published
aliases: [exam officer, marks ledger, ledger, create exam, publish result, report card, print report card, bulk print, verify marks, student directory, परीक्षा अधिकृत, परीक्षा बनाउने, नतिजा प्रकाशन, रिपोर्ट कार्ड]
verifiedAgainst: [frontend/src/layouts/navigation.js, frontend/src/App.jsx, frontend/src/pages/teacher/MarksEntry.jsx, frontend/src/pages/admin/Teachers.jsx]
verifiedOn: 2026-12-08
---
# What an exam officer can do

## Purpose
Explain the exam officer's role in this system and which exam tasks belong to the administrator.

## Who can use it
Exam officers.

## Where to find it
Left menu → **Exams**: **Marks entry**, **Marks ledger**, **Students** (view only) and **Notices**, plus the
Calendar pages (**Exam schedule** shows exam dates).

## What you can do
1. **Enter and correct marks for any subject** in a published exam, without a teaching
   assignment: **Marks entry** → choose **Exam**, **Class**, **Section**, **Subject** → type
   **Theory** / **Practical** marks or mark **Absent** → **Save marks**.
2. **Check marks** by opening the same exam, class, section and subject on **Marks entry**; the
   saved marks load into the table.
3. **See a whole section's results** on **Marks ledger**: every student's marks in every
   subject with total, %, GPA, grade, result and rank, to print (A4 landscape) or download as CSV.
4. **Look up students** on **Students** (`/staff/students`): search by name, username or
   admission number. It is read-only.
5. **Read notices** and see the **Exam schedule**.

## What needs an administrator
These are administrator tasks; an exam officer cannot do them in this system:
- Creating an exam, choosing its classes and subjects, editing it.
- Publishing, locking or unlocking an exam.
- Generating, publishing or unpublishing report cards, and printing them (individually or with
  **Print all**).
- Changing full marks or pass marks (**Class subjects**) or the grade scale.
Ask the school administrator for these.

## Common mistakes
- Looking for **Exams** or **Report cards** in the menu: they are in the administrator's menu only.

## Troubleshooting
- **"No published exams"** on Marks entry: the administrator has not published the exam.
- **Marks are read-only:** the exam is locked; the administrator can unlock it.
- **No access to fees:** exam officers have no finance pages, by design.

## Related pages
Marks entry (`/teacher/marks`), Students (`/staff/students`), Exam schedule (`/calendar/exams`).
