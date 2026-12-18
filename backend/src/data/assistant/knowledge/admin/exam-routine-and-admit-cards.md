---
id: exam-routine-and-admit-cards
title: Setting the exam routine and printing admit cards
roles: [ADMIN, SUPER_ADMIN]
modules: [examinations]
routes: [/admin/exams, /admin/exams/:id/routine, /admin/exams/:id/admit-cards]
guides: []
status: published
aliases: [exam routine, exam schedule, exam timetable, exam dates, paper dates, exam time, postpone exam, admit card, admit cards, entrance card, print admit card, परीक्षा तालिका, परीक्षा रुटिन, रुटिन, प्रवेश पत्र, एडमिट कार्ड, admit card print]
verifiedAgainst: [frontend/src/pages/admin/ExamRoutine.jsx, frontend/src/pages/admin/AdmitCards.jsx, frontend/src/components/exams/AdmitCard.jsx, backend/src/controllers/examSchedule.controller.js]
verifiedOn: 2026-12-08
---
# Exam routine and admit cards

## Purpose
Give each paper of an exam its date and time, so the routine shows on **Calendar → Exam
schedule** for staff, students and parents, and print admit cards that carry each class's routine.

## Who can use it
Administrators.

## Where to find it
**Exams & results** → **Exams**. On each exam's row, the calendar button opens its **routine**
(`/admin/exams/:id/routine`) and the ticket button its **admit cards**
(`/admin/exams/:id/admit-cards`). The **View subjects** dialog has **Routine** and **Admit cards**
buttons too.

## Setting the routine
1. Open the exam's routine. Its papers are listed class by class.
2. For each paper choose the date (in BS or AD) and, if you like, the start and end times.
3. **Same date in every class** copies a paper's date and times to the same subject in the other
   classes.
4. Click **Save routine**.

The routine can be changed in any exam status, even after publishing or locking, for example
when a paper is postponed. Only dates and times change; marks and full marks never do. A date
outside the exam's start and end dates is saved, with a note to check it.

## Printing admit cards
1. Open the exam's admit cards and choose the **Class**, and a **Section** if you want only one.
2. Check the cards. A note says how many papers have no date yet; those print as "Date to be
   announced".
3. Click the print button (for example **Print 32 cards**). Cards print four to an A4 page; cut
   along the dashed lines.

Each card has the school's name and logo, the student's name, class and section, roll and
admission numbers, the photo if one was uploaded, the class's routine, and lines for the class
teacher and principal.

## Common mistakes
- An end time before the start time: the routine will not save until it is fixed.
- A paper missing from a class's admit card: that subject is not part of the exam for that class.
  Add it while the exam is still a draft.
- Students and parents cannot download admit cards; the school prints and hands them out. They
  can see the dates on **Calendar → Exam schedule**.
